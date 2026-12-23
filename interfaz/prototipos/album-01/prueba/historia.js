// Lo que la API todavía no dice de la carrera (pedido al motor del 23/12/2026): el club, los partidos y los títulos de cada año, y contra quién jugó más, con su club.

import { NOMBRES_DIVISION } from '../../../../data/ranking.js';

const CUANTOS_RIVALES = 7;

export function historia({ mundo, usuario, carrera }) {
  const club = (id) => ({ id, nombre: mundo.clubes.find((c) => c.id === id)?.nombre ?? id });
  const jugadores = new Map(mundo.jugadores.map((j) => [j.id, j]));
  const titulosDe = (a) => Object.entries({ nacionales: a.titulosNacionales, ...a.titulos, abiertos: a.titulosAbiertos, europa: a.titulosEuropa }).filter(([, veces]) => veces > 0).map(([clave, veces]) => ({ clave, veces }));
  return {
    ok: true, club: club(usuario.clubId),
    anios: carrera.anios.map((a) => ({ anio: a.anio, edad: a.edad, club: club(a.clubId), division: NOMBRES_DIVISION[a.division] ?? null, partidos: a.partidos, ganados: a.ganados, medallas: a.medallas, titulos: titulosDe(a) })),
    rivales: Object.entries(usuario.cruces ?? {}).sort(([, a], [, b]) => b.partidos - a.partidos || b.ajustados - a.ajustados).slice(0, CUANTOS_RIVALES).map(([id, { nombre, partidos, ganados, ajustados }]) => {
      const j = jugadores.get(id);
      return { id, nombre, partidos, ganados, ajustados, sigueJugando: Boolean(j && !j.retirado), edad: j?.edad ?? null, club: j?.clubId ? club(j.clubId) : null };
    }),
  };
}
