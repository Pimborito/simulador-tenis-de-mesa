// Los socios del club propio (v0.29): los jugadores del mundo que tienen al club como suyo. El cupo sale de las mesas. En
// cada apertura del libro de pases algunos jugadores de otros clubes se pasan al club (más cuanto más atractivo: nivel,
// prestigio del dueño, mejoras, visibilidad en redes, el nombre que le hizo su escuelita y cuota baja, y cuanto más cerca) y, si la cuota es alta, algunos socios se van. Los
// que llegan solos (los chicos nuevos, en proporción a las mesas, y los pases del mundo) miran `club.entrada` (v0.103.0): nadie con el club lleno y menos con la cuota cara. Valores en data/club.js (SOCIOS).

import { SOCIOS } from '../../data/club.js';
import { distanciaKm } from '../../data/geografia.js';
import { nivelGeneral } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { cambiarDeClub } from '../carrera/pases.js';
import { limitar } from '../util.js';
import { atractivoDelLocal } from './local.js';
import { atractivoDeLaCuota, chanceDeIrsePorLaCuota } from './cuota.js';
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
  const cerca = 1 / (1 + distanciaKm(jugador.zona, club.zona) / SOCIOS.captacion.escalaKm);
  return Math.exp(a.porNivelDelClub * (nivel - 50)) * Math.exp(a.porPrestigio * partida.entrenador.prestigio) * Math.exp(a.porVisibilidad * (partida.club.redes?.visibilidad ?? 0)) * Math.exp(ESCUELITA.cerca.socios * nombreEnElBarrio(partida.entrenador, jugador.zona)) * atractivoDeLaCuota(partida) * cerca * 2;
}

/**
 * Apertura del libro: los de otros clubes que se pasan y los socios que se van por la cuota (engine/club/cuota.js).
 * @returns {{ llegaron: Array<string>, seFueron: Array<string> }} ids
 */
export function moverSocios(partida) {
  const { mundo, azar, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const llegaron = [];
  const chance = chanceDeIrsePorLaCuota(partida);
  const seFueron = chance > 0 ? repartirSocios(mundo, club, sociosDelClub(mundo, club.id).filter((j) => j.esNpc && azar.chance(chance))) : [];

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
  const candidatos = socios.filter((j) => j.esNpc && j.profeId !== entrenador.profeId)
    .sort((a, b) => distanciaKm(b.zona, club.zona) - distanciaKm(a.zona, club.zona) || (a.id < b.id ? -1 : 1));
  return repartirSocios(mundo, club, candidatos.slice(0, sobran));
}

/** Cuántos socios se irían si el club quedara con `mesas` mesas (sin tocar nada). */
export function sociosQueSobranCon(partida, mesas) {
  const { mundo, club: propio, entrenador } = partida;
  const socios = sociosDelClub(mundo, propio.clubId);
  const sobran = socios.length - mesas * SOCIOS.porMesa;
  return Math.max(0, Math.min(sobran, socios.filter((j) => j.esNpc && j.profeId !== entrenador.profeId).length));
}

/**
 * Reparte a los que dejan un club: cada uno va al más cercano que tenga lugar y, si están todos llenos, al menos lleno (v0.103.0).
 * @returns {Array<string>} ids de los que se fueron
 */
export function repartirSocios(mundo, club, jugadores) {
  const otros = mundo.clubes.filter((c) => c.id !== club.id && !c.cerrado && c.mesas > 0);
  if (!otros.length) return [];
  const socios = new Map(otros.map((c) => [c.id, sociosDelClub(mundo, c.id).length]));
  const ocupacion = (c) => socios.get(c.id) / cupoDeSocios(c);
  for (const j of jugadores) {
    const conLugar = otros.filter((c) => ocupacion(c) < 1);
    const destino = conLugar.length
      ? conLugar.reduce((mejor, c) => (distanciaKm(j.zona, c.zona) < distanciaKm(j.zona, mejor.zona) ? c : mejor))
      : otros.reduce((mejor, c) => (ocupacion(c) < ocupacion(mejor) ? c : mejor));
    cambiarDeClub(mundo, j, destino.id);
    socios.set(destino.id, socios.get(destino.id) + 1);
  }
  return jugadores.map((j) => j.id);
}

/** Antes de que avance el mundo: cuánto pesa el club propio para los que llegan solos (0 lleno, 1 lo normal, menos con la cuota cara). */
export function prepararEntrada(partida) {
  if (!partida.club) return;
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  club.entrada = sociosDelClub(partida.mundo, club.id).length >= cupoDeSocios(club) ? 0 : Math.min(1, atractivoDeLaCuota(partida));
}
