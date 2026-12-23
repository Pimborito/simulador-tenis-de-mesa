// Los socios del club propio (v0.29): los jugadores del mundo que tienen al club como suyo. El cupo sale de las mesas. En
// cada apertura del libro de pases algunos jugadores de otros clubes se pasan al club (más cuanto más atractivo: nivel,
// prestigio del dueño, mejoras, visibilidad en redes, el nombre que le hizo su escuelita y cuota baja, y cuanto más cerca) y, si la cuota es alta, algunos socios se van. Los chicos
// nuevos del mundo ya llegan en proporción a las mesas (engine/mundo.js). Valores en data/club.js (SOCIOS).

import { SOCIOS } from '../../data/club.js';
import { distanciaKm } from '../../data/geografia.js';
import { nivelGeneral } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { cambiarDeClub } from '../carrera/pases.js';
import { limitar } from '../util.js';
import { atractivoDelLocal } from './local.js';
import { nombreEnElBarrio } from '../entrenador/nombreEnElBarrio.js';
import { ESCUELITA } from '../../data/escuelita.js';

/** Los jugadores de un club (sin los retirados). */
export function sociosDelClub(mundo, clubId) {
  return mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado);
}

/** Cuántos socios entran en el club. */
export function cupoDeSocios(club) {
  return club.mesas * SOCIOS.porMesa;
}

/** Qué tan atractivo es el club para un jugador (1 es neutro). */
export function atractivoDelClub(partida, club, jugador) {
  const a = SOCIOS.atractivo;
  const nivel = club.nivel + atractivoDelLocal(club);
  const cuota = Math.exp(-a.porCuotaBaja * (partida.club.cuotaFactor - 1));
  const cerca = 1 / (1 + distanciaKm(jugador.zona, club.zona) / SOCIOS.captacion.escalaKm);
  return Math.exp(a.porNivelDelClub * (nivel - 50)) * Math.exp(a.porPrestigio * partida.entrenador.prestigio) * Math.exp(a.porVisibilidad * (partida.club.redes?.visibilidad ?? 0)) * Math.exp(ESCUELITA.cerca.socios * nombreEnElBarrio(partida.entrenador, jugador.zona)) * cuota * cerca * 2;
}

/**
 * Apertura del libro: los de otros clubes que se pasan y los socios que se van por la cuota.
 * @returns {{ llegaron: Array<string>, seFueron: Array<string> }} ids
 */
export function moverSocios(partida) {
  const { mundo, azar, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const llegaron = [];
  const seFueron = [];

  const b = SOCIOS.bajaPorCuota;
  if (propio.cuotaFactor > b.desdeFactor) {
    const chance = limitar((propio.cuotaFactor - b.desdeFactor) * b.chancePorPunto * 0.1, 0, 0.3);
    for (const j of sociosDelClub(mundo, club.id)) {
      if (!j.esNpc || !azar.chance(chance)) continue;
      const destino = clubMasCercano(mundo, club, j);
      if (!destino) continue;
      cambiarDeClub(mundo, j, destino.id);
      seFueron.push(j.id);
    }
  }

  const libres = cupoDeSocios(club) - sociosDelClub(mundo, club.id).length;
  if (libres > 0) {
    const c = SOCIOS.captacion;
    const candidatos = azar.mezclar(mundo.jugadores.filter((j) => j.esNpc && !j.retirado && !j.residencia && j.clubId !== club.id
      && j.edad >= 8 && juegaFederacion(j) && nivelGeneral(j) <= club.nivel + 25));
    const maximo = Math.min(libres, c.maximoPorLibro);
    for (const j of candidatos) {
      if (llegaron.length >= maximo) break;
      if (!azar.chance(limitar(c.base * atractivoDelClub(partida, club, j), 0, 0.25))) continue;
      cambiarDeClub(mundo, j, club.id);
      llegaron.push(j.id);
    }
  }
  return { llegaron, seFueron };
}

/**
 * Si el club quedó con más socios que cupo (v0.71: vendió mesas), se van los más lejanos que juegan por su cuenta: los alumnos
 * del dueño y él mismo no se tocan.
 * @returns {Array<string>} ids de los que se fueron
 */
export function ajustarSociosAlCupo(partida) {
  const { mundo, club: propio, entrenador } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const socios = sociosDelClub(mundo, club.id);
  const sobran = socios.length - cupoDeSocios(club);
  if (sobran <= 0) return [];
  const seFueron = [];
  const candidatos = socios.filter((j) => j.esNpc && j.profeId !== entrenador.profeId)
    .sort((a, b) => distanciaKm(b.zona, club.zona) - distanciaKm(a.zona, club.zona) || (a.id < b.id ? -1 : 1));
  for (const j of candidatos) {
    if (seFueron.length >= sobran) break;
    const destino = clubMasCercano(mundo, club, j);
    if (!destino) continue;
    cambiarDeClub(mundo, j, destino.id);
    seFueron.push(j.id);
  }
  return seFueron;
}

/** Cuántos socios se irían si el club quedara con `mesas` mesas (sin tocar nada). */
export function sociosQueSobranCon(partida, mesas) {
  const { mundo, club: propio, entrenador } = partida;
  const socios = sociosDelClub(mundo, propio.clubId);
  const sobran = socios.length - mesas * SOCIOS.porMesa;
  return Math.max(0, Math.min(sobran, socios.filter((j) => j.esNpc && j.profeId !== entrenador.profeId).length));
}

/** El club abierto más cercano que no es el propio. */
export function clubMasCercano(mundo, club, jugador) {
  return [...mundo.clubes].filter((c) => c.id !== club.id && !c.cerrado && c.mesas > 0)
    .sort((a, b) => distanciaKm(jugador.zona, a.zona) - distanciaKm(jugador.zona, b.zona))[0] ?? null;
}
