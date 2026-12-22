// Parejas de dobles: lo que la pareja suma por cómo se combina (manos opuestas) y por lo que jugó junta
// (entendimiento). Cada jugador guarda en `parejas` cuántos partidos de dobles jugó con cada compañero.

import { DOBLES } from '../data/dobles.js';

/** Partidos de dobles que jugaron juntos dos jugadores. */
export function partidosJuntos(jugador, companero) {
  return jugador.parejas[companero.id] ?? 0;
}

/** Entendimiento de la pareja (en niveles): crece con los partidos juntos hasta el tope. */
export function entendimiento(jugador, companero) {
  const parte = Math.min(1, partidosJuntos(jugador, companero) / DOBLES.partidosParaEntendimientoMaximo);
  return DOBLES.entendimientoMaximo * parte;
}

/** Ventaja total de la pareja en el peloteo (en niveles): manos opuestas más entendimiento. */
export function ventajaDePareja(jugador, companero) {
  const manos = jugador.mano !== companero.mano ? DOBLES.ventajaManosOpuestas : 0;
  return manos + entendimiento(jugador, companero);
}

/** El id del compañero que eligió el usuario para los torneos abiertos (ver engine/carrera/parejaDeDobles.js), o null: los jugadores del mundo no tienen. */
export const companeroElegido = (jugador) => jugador?.dobles?.pareja?.companeroId ?? null;

/** Anota un partido de dobles jugado juntos (lo llama la competencia al cerrar el partido). */
export function registrarPartidoDeDobles([a, b]) {
  a.parejas[b.id] = partidosJuntos(a, b) + 1;
  b.parejas[a.id] = partidosJuntos(b, a) + 1;
}
