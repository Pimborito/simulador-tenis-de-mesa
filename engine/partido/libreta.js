// La libreta de cada jugador en un partido: lo que fue mostrando (observaciones) y cómo le fue con cada cosa (balance).
// Es estado del partido: vive en `ctx`, no se guarda con la partida (la repetición determinista de los partidos en vivo la rehace sola)
// y se arma sin gastar azar, así que anotar no cambia ningún resultado.
//   ctx.observaciones = { saques, recepciones, terceras, peloteos, golpes, cuenta }: cuántas veces eligió cada `golpe:zona` (y, para leer
//   rápido, `golpes[tipo][golpe]` suma las zonas y `cuenta[tipo]` suma todo). `lados` (v0.141.0): cuántas veces, con el otro en una punta, se la
//   mandó a la otra (`abre`) o a la misma (`repite`), con olvido.
//   ctx.balance = { total: { g, p }, golpes: { fase: { golpe: { g, p } } }, zonas: { zona: { g, p } } }: puntos ganados (g) y perdidos
//   (p) en los que pegó ese golpe o mandó la pelota a esa zona. Con `memoria` < 1 lo viejo pesa cada vez menos: en vez de recorrer todo
//   para achicarlo en cada punto, cada punto nuevo suma `unidad` (que crece 1/memoria por punto) y se lee dividiendo por `unidad`.

export const crearObservaciones = () => ({
  saques: {}, recepciones: {}, terceras: {}, peloteos: {},
  golpes: { saques: {}, recepciones: {}, terceras: {}, peloteos: {} },
  cuenta: { saques: 0, recepciones: 0, terceras: 0, peloteos: 0 },
  lados: { abre: 0, repite: 0 },
});
export const crearBalance = () => ({ unidad: 1, total: { g: 0, p: 0 }, golpes: { saque: {}, recepcion: {}, tercera: {}, peloteo: {} }, zonas: {} });

/** Lo que vale un puntaje de la libreta ahora (con el olvido ya aplicado). */
export const ponderado = (balance, celda) => (celda ? { g: celda.g / balance.unidad, p: celda.p / balance.unidad } : { g: 0, p: 0 });

/** Anota que `ctx` eligió este golpe en esta zona (lo que el rival puede ir descubriendo). */
export function registrarObservacion(ctx, tipo, golpe, zona) {
  const obs = ctx.observaciones[tipo];
  const clave = `${golpe}:${zona}`;
  obs[clave] = (obs[clave] ?? 0) + 1;
  const golpes = ctx.observaciones.golpes[tipo];
  golpes[golpe] = (golpes[golpe] ?? 0) + 1;
  ctx.observaciones.cuenta[tipo] += 1;
}

/** Anota si al que está en una punta (`ultimoLado`: desde dónde pegó) `ctx` lo abrió o le repitió el lado. Al medio, o con el otro en el medio, no cuenta. */
export function registrarLado(ctx, ultimoLado, lateral, memoria) {
  if (!ultimoLado || !lateral) return;
  const { lados } = ctx.observaciones;
  lados.abre *= memoria; lados.repite *= memoria;
  lados[Math.sign(ultimoLado) === Math.sign(lateral) ? 'repite' : 'abre'] += 1;
}

const sumar = (tabla, clave, ganado, peso) => {
  const celda = (tabla[clave] ??= { g: 0, p: 0 });
  if (ganado) celda.g += peso; else celda.p += peso;
};

/**
 * Al terminar un punto, anota en el balance de cada jugador que pegó cómo le fue: ganó el punto o lo perdió.
 * @param {Array} secuencia jugadores en el orden en que pegan (cada uno con su `ctx`)
 * @param {{ ganador: 'sacador'|'restador', golpes: Array }} resultado
 * @param {number} memoria 1 = recuerda todo; menos de 1 = olvida de a poco lo anterior
 */
export function registrarBalance(secuencia, resultado, memoria = 1) {
  // El total cuenta una vez por punto a cada jugador de la secuencia (en los lugares pares están los que sacan), haya pegado o no.
  secuencia.forEach(({ ctx }, i) => {
    const b = ctx.balance;
    if (memoria < 1) b.unidad /= memoria;
    sumar({ t: b.total }, 't', (i % 2 === 0) === (resultado.ganador === 'sacador'), b.unidad);
  });
  for (const g of resultado.golpes) {
    const b = secuencia[g.pegador].ctx.balance;
    const ganado = (g.quien === 0) === (resultado.ganador === 'sacador');
    sumar(b.golpes[g.fase], g.golpe, ganado, b.unidad);
    if (g.zona) sumar(b.zonas, g.zona, ganado, b.unidad);
  }
}
