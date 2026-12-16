// El jugador de prueba (v0.49): juega vidas enteras hablando solo con la API (api/juego.js), sin tocar el motor. Es la
// prueba de que con lo que la interfaz recibe alcanza para jugar de punta a punta: crear la partida, decidir, pasar semanas,
// contestar todo tipo de freno, retirarse y renacer. Decide como un jugador dedicado, parecido al decisor automático.

// Con más errores que esto la prueba se corta (algo está roto y seguir no aporta).
const TOPE_DE_ERRORES = 50;
const EDAD = { pasarAFetemba: 13, retirarseDeJugador: 40, aceptaEntrenar: 33 };

/**
 * @param {object} juego lo que devuelve crearJuego()
 * @param {object} [op]
 * @param {number} [op.vidas] cuántas vidas juega (por defecto 1)
 * @param {number} [op.semanas] tope de semanas jugadas en total (por defecto sin tope)
 * @param {number} [op.semilla]
 * @param {string} [op.partidosEnVivo] el modo de los partidos en vivo (`ninguno` por defecto: así la prueba larga no se frena; ver `ajustes`)
 * @param {function} [op.alTerminarSemana] ({ semana, estado, frenos }) para ir viendo cómo va
 * @returns {{ semanas: number, vidas: number, frenos: object, errores: Array<string>, cortadaPorErrores: boolean, ultimoEstado: object }}
 */
export function jugarConLaApi(juego, { vidas = 1, semanas: tope = Infinity, semilla = 7, alTerminarSemana = null, partidosEnVivo = 'ninguno' } = {}) {
  const cuenta = { semanas: 0, frenos: {}, errores: [] };
  contadorDeRespuestas = 0;
  const mandar = (mensaje) => {
    const r = juego.enviar(mensaje);
    if (!r.ok) cuenta.errores.push(`${mensaje.tipo}: ${r.motivo}`);
    return r;
  };
  mandar({ tipo: 'ajustes', partidosEnVivo });
  let estado = mandar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico', familia: 'media' }).estado;
  let terminadas = 0;
  let guarda = 0;

  while (cuenta.semanas < tope && guarda++ < 10_000_000) {
    if (estado.estado === 'frenoPendiente') {
      const f = estado.freno;
      cuenta.frenos[f.tipo] = (cuenta.frenos[f.tipo] ?? 0) + 1;
      const r = mandar({ tipo: 'responder', freno: f.id, clave: elegir(estado, f) });
      estado = r.estado;
      // Si la opción elegida da error, el freno sigue ahí: se contesta con su valor por defecto para no quedar trabado (el error igual queda anotado).
      if (!r.ok && estado.estado === 'frenoPendiente' && estado.freno.id === f.id) estado = mandar({ tipo: 'responder', freno: f.id, clave: 'porDefecto' }).estado;
    } else if (estado.estado === 'finDeVida') {
      terminadas += 1;
      if (terminadas >= vidas) break;
      const modo = terminadas % 2 === 1 ? 'heredero' : 'nuevo';
      estado = mandar({ tipo: 'accion', id: 'renacer', parametros: { modo, arranque: ['deChico', 'deAdolescente', 'deGrande'][(terminadas - 1) % 3] } }).estado;
    } else if (estado.estado === 'decidiendoSemana') {
      const hecha = accionDeLaCarrera(estado, mandar);
      if (hecha) { estado = hecha; continue; }
      mandar({ tipo: 'decidir', automatico: true });
      const r = mandar({ tipo: 'continuar' });
      estado = r.estado;
      cuenta.semanas += 1;
      alTerminarSemana?.({ semana: cuenta.semanas, estado, frenos: cuenta.frenos });
      if (!r.ok) break;
    } else {
      cuenta.errores.push(`Estado inesperado: ${estado.estado}`);
      break;
    }
    if (cuenta.errores.length > TOPE_DE_ERRORES) break;
  }
  return { semanas: cuenta.semanas, vidas: terminadas, frenos: cuenta.frenos, errores: cuenta.errores, cortadaPorErrores: cuenta.errores.length > TOPE_DE_ERRORES, ultimoEstado: estado };
}

// Un jugador de prueba que juega los partidos en vivo: reparte las respuestas con un paso fijo (sin azar propio) y cada tanto simula el resto.
let contadorDeRespuestas = 0;
function elegirEnVivo(f, claves) {
  contadorDeRespuestas += 1;
  const sinSimular = claves.filter((c) => c !== 'simular');
  if (contadorDeRespuestas % 45 === 0 && claves.includes('simular')) return 'simular';
  return sinSimular[(contadorDeRespuestas * 7) % sinSimular.length];
}

/** Cómo contesta cada freno: lo que haría un jugador dedicado. */
function elegir(estado, f) {
  const claves = f.opciones.map((o) => o.clave);
  if (f.tipo === 'partidoEnVivo') return elegirEnVivo(f, claves);
  if (f.tipo === 'ofertaSponsor' || f.tipo === 'ofertaAuspicio') return claves.find((c) => c.startsWith('aceptar:')) ?? 'rechazar';
  if (f.tipo === 'elegirOcupacion') return claves.includes('dedicacion') && estado.persona.edad < 24 ? 'dedicacion' : f.porDefecto;
  if (f.tipo === 'ofertaEntrenador' && estado.etapa === 'jugador') return estado.persona.edad >= EDAD.aceptaEntrenar ? claves.find((c) => c.startsWith('aceptar:')) : 'rechazar';
  if (f.tipo === 'ofertaEntrenador') {
    const principal = f.opciones.find((o) => o.texto.startsWith('Principal'));
    return principal?.clave ?? f.porDefecto;
  }
  if (f.tipo === 'retiroDisponible') return estado.persona.edad >= 62 ? claves.find((c) => c !== 'seguir') : f.porDefecto;
  if (f.tipo === 'cursoDisponible') return 'anotarme';
  return f.porDefecto;
}

/** Las acciones de la carrera que toma por su cuenta. @returns {object|null} el estado nuevo si hizo una */
function accionDeLaCarrera(estado, mandar) {
  const hay = (id) => estado.acciones.find((a) => a.id === id && a.disponible);
  if (estado.etapa === 'jugador') {
    if (hay('pasarAFetemba') && estado.persona.edad >= EDAD.pasarAFetemba) return mandar({ tipo: 'accion', id: 'pasarAFetemba', parametros: { sigueEnTmt: 'no' } }).estado;
    if (hay('pedirRecategorizacion')) return mandar({ tipo: 'accion', id: 'pedirRecategorizacion' }).estado;
    if (hay('retirarse') && estado.persona.edad >= EDAD.retirarseDeJugador && estado.fecha.semana === 1) return mandar({ tipo: 'accion', id: 'retirarse' }).estado;
  }
  return null;
}
