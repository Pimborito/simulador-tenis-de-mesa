// Recategorización de inactivos (aprobada por el usuario el 10/12/2026): quien lleva RECATEGORIZACION.aniosInactivo años
// o más sin jugar el Todo Competidor puede pedir que lo ubiquen según su nivel de hoy. La división nueva sale del nivel
// con un error (como el juez del TMT) y el puntaje queda en el medio de esa división. Los del mundo la piden cuando su
// puntaje los deja muy arriba de lo que juegan hoy; el usuario, cuando quiere (pedirRecategorizacion en partida.js).

import { RECATEGORIZACION } from '../../data/carrera.js';
import { DIVISIONES } from '../../data/ranking.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { nivelGeneral } from '../jugador.js';

// Fechas del Todo Competidor por año: con estas se cuentan los años de inactividad (fechasSinJugar).
const FECHAS_TC_POR_ANIO = EVENTOS_CALENDARIO.filter((e) => e.tipo === 'superSerieTC').length;

/** Años que lleva inactivo un jugador (por las fechas del Todo Competidor que no jugó). */
export function aniosInactivo(jugador) {
  const f = jugador.federacion;
  if (!f?.inactivo) return 0;
  return f.fechasSinJugar / FECHAS_TC_POR_ANIO;
}

export function puedeRecategorizarse(jugador) {
  return aniosInactivo(jugador) >= RECATEGORIZACION.aniosInactivo;
}

/**
 * Referencia de cada división con los rankeados de hoy: nivel mediano y puntajes (mínimo y máximo).
 * @returns {Array<{ division, nivel, minimo, maximo }>} de Honor para abajo (solo las que tienen rankeados)
 */
export function referenciaDeDivisiones(jugadores) {
  const porDivision = new Map();
  for (const j of jugadores) {
    if (j.retirado || j.federacion.inactivo || j.federacion.posicion == null) continue;
    const lista = porDivision.get(j.federacion.division) ?? [];
    lista.push(j);
    porDivision.set(j.federacion.division, lista);
  }
  return DIVISIONES.filter((d) => porDivision.has(d)).map((division) => {
    const lista = porDivision.get(division);
    const niveles = lista.map(nivelGeneral).sort((a, b) => a - b);
    const puntos = lista.map((j) => j.federacion.puntosPublicados);
    return { division, nivel: niveles[Math.floor(niveles.length / 2)], minimo: Math.min(...puntos), maximo: Math.max(...puntos) };
  });
}

/** El puntaje con el que se entra a una división: el del medio. */
const puntosDeEntrada = ({ minimo, maximo }) => Math.round((minimo + maximo) / 2);

/** La división que le toca a un nivel: la de nivel mediano más cercano. */
function divisionParaNivel(referencia, nivel) {
  return referencia.reduce((mejor, r) => (Math.abs(r.nivel - nivel) < Math.abs(mejor.nivel - nivel) ? r : mejor));
}

/**
 * Recategoriza a un jugador: puntaje en el medio de la división que le toca por su nivel (con el error del juez).
 * @returns {{ antes, despues, division }|null} null si no hay referencia
 */
export function recategorizar(jugador, referencia, azar) {
  if (!referencia.length) return null;
  const estimado = nivelGeneral(jugador) + azar.normal(0, RECATEGORIZACION.desvioNivel);
  const r = divisionParaNivel(referencia, estimado);
  const f = jugador.federacion;
  const antes = f.puntos;
  f.puntos = puntosDeEntrada(r);
  f.puntosPublicados = f.puntos;
  f.division = r.division;
  f.fechasSinJugar = 0; // vuelve a contar los años de inactividad: no se puede pedir de nuevo enseguida
  jugador.historial.recategorizaciones = [...(jugador.historial.recategorizaciones ?? []), { antes, despues: f.puntos, division: r.division }];
  return { antes, despues: f.puntos, division: r.division };
}

/**
 * Dónde quedaría si la pidiera hoy, sin sortear nada: cada división posible con su chance, por el error del juez alrededor de su nivel.
 * @returns {Array<{ division, puntos, chance }>} de la más probable a la menos, sin las de menos de RECATEGORIZACION.chanceQueSeMuestra; vacío si no hay referencia
 */
export function dondeQuedaria(jugador, referencia) {
  if (!referencia.length) return [];
  const nivel = nivelGeneral(jugador);
  const peso = new Map();
  let total = 0;
  for (let paso = -80; paso <= 80; paso++) { // de -4 a 4 desvíos
    const z = paso / 20;
    const r = divisionParaNivel(referencia, nivel + z * RECATEGORIZACION.desvioNivel);
    const densidad = Math.exp((-z * z) / 2);
    peso.set(r, (peso.get(r) ?? 0) + densidad);
    total += densidad;
  }
  return [...peso].map(([r, p]) => ({ division: r.division, puntos: puntosDeEntrada(r), chance: p / total }))
    .filter((x) => x.chance >= RECATEGORIZACION.chanceQueSeMuestra).sort((a, b) => b.chance - a.chance);
}

/**
 * Al cerrar el año, los del mundo inactivos hace mucho cuya división por puntaje quedó lejos de su nivel la piden
 * (RECATEGORIZACION.chanceMundoPorAnio). Se llama con el ranking recién publicado.
 * @returns {number} cuántos se recategorizaron
 */
export function recategorizacionesDelMundo(jugadores, azar) {
  const referencia = referenciaDeDivisiones(jugadores);
  if (!referencia.length) return 0;
  let cuantos = 0;
  for (const j of jugadores) {
    if (!j.esNpc || j.retirado || !puedeRecategorizarse(j)) continue;
    const porNivel = DIVISIONES.indexOf(divisionParaNivel(referencia, nivelGeneral(j)).division);
    const porPuntaje = DIVISIONES.indexOf(j.federacion.division);
    if (porNivel - porPuntaje < RECATEGORIZACION.divisionesDeDiferencia || !azar.chance(RECATEGORIZACION.chanceMundoPorAnio)) continue;
    if (recategorizar(j, referencia, azar)) cuantos += 1;
  }
  return cuantos;
}
