// La libreta de cada jugador en un partido: lo que fue mostrando (observaciones) y cómo le fue con cada cosa (balance).
// Es estado del partido: vive en `ctx`, no se guarda con la partida (la repetición determinista de los partidos en vivo la rehace sola)
// y se arma sin gastar azar, así que anotar no cambia ningún resultado.
//   ctx.observaciones = { saques, recepciones, terceras, peloteos }: cuántas veces eligió cada `golpe:zona`.
//   ctx.balance = { total: { g, p }, golpes: { 'fase:golpe': { g, p } }, zonas: { zona: { g, p } } }: puntos ganados (g) y perdidos
//   (p) en los que pegó ese golpe o mandó la pelota a esa zona. Con `memoria` < 1 lo viejo pesa cada vez menos.

export const crearObservaciones = () => ({ saques: {}, recepciones: {}, terceras: {}, peloteos: {} });
export const crearBalance = () => ({ total: { g: 0, p: 0 }, golpes: {}, zonas: {} });

/** Anota que `ctx` eligió este golpe en esta zona (lo que el rival puede ir descubriendo). */
export function registrarObservacion(ctx, tipo, golpe, zona) {
  const obs = ctx.observaciones[tipo];
  const clave = `${golpe}:${zona}`;
  obs[clave] = (obs[clave] ?? 0) + 1;
}

const sumar = (tabla, clave, ganado) => {
  const celda = (tabla[clave] ??= { g: 0, p: 0 });
  if (ganado) celda.g += 1; else celda.p += 1;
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
    if (memoria < 1) olvidar(ctx.balance, memoria);
    if ((i % 2 === 0) === (resultado.ganador === 'sacador')) ctx.balance.total.g += 1; else ctx.balance.total.p += 1;
  });
  for (const g of resultado.golpes) {
    const ctx = secuencia[g.pegador].ctx;
    const ganado = (g.quien === 0) === (resultado.ganador === 'sacador');
    sumar(ctx.balance.golpes, `${g.fase}:${g.golpe}`, ganado);
    if (g.zona) sumar(ctx.balance.zonas, g.zona, ganado);
  }
}

function olvidar(balance, memoria) {
  const bajar = (celda) => { celda.g *= memoria; celda.p *= memoria; };
  bajar(balance.total);
  for (const celda of Object.values(balance.golpes)) bajar(celda);
  for (const celda of Object.values(balance.zonas)) bajar(celda);
}
