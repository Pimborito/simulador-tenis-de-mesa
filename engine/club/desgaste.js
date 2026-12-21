// El desgaste del local del club propio (v0.73): las mesas y cada mejora pierden condición con las semanas, más cuanto más lleno está
// el local (DESGASTE de data/club.js). La condición vive en `club.condicion` ({ mesas, mejoras: { id: condición } }, de 0 a 1; lo que
// falta vale 1) y local.js la usa para escalar los efectos, el atractivo y lo que recupera una venta. Renovar está en inversiones.js.

import { DESGASTE, MEJORAS, SOCIOS } from '../../data/club.js';
import { limitar } from '../util.js';
import { mejorasDelClub, condicionDeMesas, condicionDeMejora } from './local.js';
import { sociosDelClub } from './socios.js';

/** Deja el registro de condición del club listo para escribir. */
export function condicionDelClub(club) {
  club.condicion ??= { mesas: 1, mejoras: {} };
  club.condicion.mejoras ??= {};
  return club.condicion;
}

/** Cuánto gasta el uso: con el local vacío el desgaste es `usoMinimo` y con todas las mesas con sus socios, el triple. */
export function factorDeUso(club, socios) {
  return DESGASTE.usoMinimo + limitar(socios / (club.mesas * SOCIOS.porMesa), 0, 1) * (3 - DESGASTE.usoMinimo);
}

/** Baja la condición de las mesas (`cuanto` en puntos de condición, nunca bajo el piso). */
export function gastarMesas(club, cuanto) {
  const c = condicionDelClub(club);
  c.mesas = Math.max(DESGASTE.piso, condicionDeMesas(club) - cuanto);
}

/**
 * Una semana de desgaste del local del club propio: las mesas y todas las mejoras bajan su condición según el uso.
 * @returns {{ mesas: number, mejoras: object }} la condición que quedó
 */
export function desgastarLocal(partida) {
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  const uso = factorDeUso(club, sociosDelClub(partida.mundo, club.id).length);
  gastarMesas(club, DESGASTE.porSemana.mesas * uso);
  const c = condicionDelClub(club);
  for (const id of mejorasDelClub(club)) c.mejoras[id] = Math.max(DESGASTE.piso, condicionDeMejora(club, id) - DESGASTE.porSemana.mejoras * uso);
  return { mesas: c.mesas, mejoras: { ...c.mejoras } };
}

/** Las mejoras gastadas que valen la pena renovar (por debajo de `umbral`), de la más gastada a la menos. */
export function mejorasGastadas(club, umbral) {
  return mejorasDelClub(club).filter((id) => MEJORAS[id] && condicionDeMejora(club, id) < umbral).sort((a, b) => condicionDeMejora(club, a) - condicionDeMejora(club, b));
}
