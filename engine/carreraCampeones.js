// Carrera de Campeones (normativa de FeTeMBA, 4.4): ranking de temporada de cada categoría, según
// hasta dónde llegó cada uno en cada torneo (nivel de resultado). Los primeros de cada categoría por edad
// y de División de Honor clasifican al Campeonato Argentino (ver engine/nacional/). Se reinicia cada temporada.
//
// Categorías (claves de tabla): 'honor' para el Todo Competidor de División de Honor y
// '<categoría>-<sexo>' para las categorías por edad (por ejemplo 'sub15-f'). El Grand Slam suma doble
// a la tabla de Honor (solo las llaves Elite A y B).

import { CARRERA_CAMPEONES } from '../data/ranking.js';

// Para el desempate, un W.O. queda detrás de cualquier resultado jugado y delante de no haber ido.
const NIVEL_WO = 99;

export function crearCarreraCampeones(temporada) {
  return { temporada, tablas: {} };
}

/** Puntos de un resultado según su nivel (1 campeón, 2 final, 3 semifinal, 4 cuartos…; ver data/ranking.js). */
export function puntosDeNivel(nivel, { granSlam = false } = {}) {
  const { puntosPorNivel, multiplicadorGranSlam } = CARRERA_CAMPEONES;
  const base = puntosPorNivel[nivel - 1] ?? 0;
  return base * (granSlam ? multiplicadorGranSlam : 1);
}

/**
 * Suma un torneo a la tabla de su categoría.
 * @param {object} carrera
 * @param {{ claveCarrera: string, granSlam?: boolean, posiciones: Array<{ id, nivel, wo? }> }} torneo
 *   wo: faltó a toda la fecha (suma el punto del W.O.)
 */
export function sumarTorneo(carrera, torneo) {
  const clave = torneo.claveCarrera;
  if (!clave) return;
  const tabla = (carrera.tablas[clave] ??= { torneos: 0, jugadores: {} });
  const indice = tabla.torneos;
  tabla.torneos += 1;
  for (const { id, nivel, wo } of torneo.posiciones) {
    const fila = (tabla.jugadores[id] ??= { puntos: 0, posiciones: {} });
    fila.puntos += wo ? CARRERA_CAMPEONES.puntosPorWO : puntosDeNivel(nivel, { granSlam: torneo.granSlam });
    fila.posiciones[indice] = wo ? NIVEL_WO : nivel;
  }
}

/**
 * Tabla ordenada de una categoría. Desempate (4.4.6): mejor posición en el torneo anterior al último,
 * y así hacia atrás; quien no jugó un torneo queda detrás de quien sí.
 * @returns {Array<{ id, puntos }>}
 */
export function tablaOrdenada(carrera, clave) {
  const tabla = carrera.tablas[clave];
  if (!tabla) return [];
  const filas = Object.entries(tabla.jugadores).map(([id, f]) => ({ id, ...f }));
  return filas
    .sort((a, b) => b.puntos - a.puntos || desempatar(a, b, tabla.torneos))
    .map(({ id, puntos }) => ({ id, puntos }));
}

function desempatar(a, b, torneos) {
  for (let i = torneos - 1; i >= 0; i--) {
    const pa = a.posiciones[i] ?? Infinity;
    const pb = b.posiciones[i] ?? Infinity;
    if (pa !== pb) return pa - pb;
  }
  return 0;
}

/**
 * Orden final de cada categoría al cerrar la temporada: los que sumaron puntos, del primero en adelante
 * (hasta CARRERA_CAMPEONES.guardadosAlCerrar). De acá salen los clasificados al Campeonato Argentino.
 * @returns {object} clave => ids
 */
export function ordenFinal(carrera) {
  const resultado = {};
  for (const clave of Object.keys(carrera.tablas)) {
    resultado[clave] = tablaOrdenada(carrera, clave)
      .filter((f) => f.puntos > 0)
      .slice(0, CARRERA_CAMPEONES.guardadosAlCerrar)
      .map((f) => f.id);
  }
  return resultado;
}
