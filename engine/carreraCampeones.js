// Carrera de Campeones (normativa de FeTeMBA, 4.4): ranking de temporada de cada categoría,
// por posición final en cada torneo. Los 4 mejores de cada categoría por edad y de División de Honor
// clasifican al Nacional. Se reinicia cada temporada.
//
// Categorías (claves de tabla): 'honor' para el Todo Competidor de División de Honor y
// '<categoría>-<sexo>' para las categorías por edad (por ejemplo 'sub15-f').

import { CARRERA_CAMPEONES } from '../data/ranking.js';

export function crearCarreraCampeones(temporada) {
  return { temporada, tablas: {} };
}

/** Puntos de una posición final (orden: 1 campeón, 2 finalista, 3 semifinalistas, 5 cuartos…). */
export function puntosDePosicion(orden, { clave, granSlam = false }) {
  const { puntosPorPosicion, multiplicadorGranSlam, honorPeorPosicionQueSuma } = CARRERA_CAMPEONES;
  if (clave === 'honor' && orden > honorPeorPosicionQueSuma) return 0;
  const base = puntosPorPosicion[orden - 1] ?? 0;
  return base * (granSlam ? multiplicadorGranSlam : 1);
}

/**
 * Suma un torneo a la tabla de su categoría.
 * @param {object} carrera
 * @param {{ claveCarrera: string, posiciones: Array<{ id, orden }> }} torneo
 * @param {{ granSlam?: boolean }} [op]
 */
export function sumarTorneo(carrera, torneo, { granSlam = false } = {}) {
  const clave = torneo.claveCarrera;
  if (!clave) return;
  const tabla = (carrera.tablas[clave] ??= { torneos: 0, jugadores: {} });
  const indice = tabla.torneos;
  tabla.torneos += 1;
  for (const { id, orden } of torneo.posiciones) {
    const fila = (tabla.jugadores[id] ??= { puntos: 0, posiciones: {} });
    fila.puntos += puntosDePosicion(orden, { clave, granSlam });
    fila.posiciones[indice] = orden;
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

/** Clasificados al Nacional: los 4 mejores con puntos de cada categoría. */
export function clasificadosAlNacional(carrera) {
  const resultado = {};
  for (const clave of Object.keys(carrera.tablas)) {
    resultado[clave] = tablaOrdenada(carrera, clave)
      .filter((f) => f.puntos > 0)
      .slice(0, CARRERA_CAMPEONES.clasificanAlNacional)
      .map((f) => f.id);
  }
  return resultado;
}
