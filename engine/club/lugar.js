// Cuántos socios tiene cada club, cuántos le entran por sus mesas y cuánto atrae según el lugar que le queda (v0.110.0; valores en SOCIOS y LUGAR de data/club.js).

import { LUGAR, SOCIOS } from '../../data/club.js';
import { interpolar } from '../util.js';

/** Los jugadores de un club (sin los retirados). */
export function sociosDelClub(mundo, clubId) {
  return mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado);
}

/** Cuántos socios entran en el club. */
export function cupoDeSocios(club) {
  return club.mesas * SOCIOS.porMesa;
}

/**
 * La cuenta de los socios de todos los clubes, para repartir a muchos sin contar de nuevo cada vez.
 * @returns {{ atrae: (club) => number, entra: (clubId) => void, sale: (clubId) => void }} atrae: por cuánto se multiplica la chance de que alguien elija ese
 *   club (1 con lugar de sobra, casi nada lleno); el propio del usuario tiene sus reglas (`club.entrada`, engine/club/socios.js); entra y sale: para llevar la cuenta al día
 */
export function contarElLugar(mundo) {
  const socios = new Map();
  const mover = (clubId, n) => socios.set(clubId, (socios.get(clubId) ?? 0) + n);
  for (const j of mundo.jugadores) if (!j.retirado) mover(j.clubId, 1);
  return {
    atrae: (club) => (club.propio ? 1 : interpolar(LUGAR.atraePorOcupacion, (socios.get(club.id) ?? 0) / cupoDeSocios(club))),
    entra: (clubId) => mover(clubId, 1),
    sale: (clubId) => mover(clubId, -1),
  };
}
