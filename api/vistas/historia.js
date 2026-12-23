// La historia de la carrera de jugador para el álbum (v0.101.0): cada año cerrado con su club, su división, sus partidos y sus títulos, y los rivales con los que
// más jugó. Solo lee. La carrera la arma engine/carrera/legado.js y los cruces, engine/carrera/rivales.js.

import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { nombreDeSuClub, titulosDelAnio } from '../../engine/carrera/legado.js';
import { losQueMasJugo } from '../../engine/carrera/rivales.js';
import { todosLosJugadores } from '../../engine/mundo.js';
import { titulosEscritos } from './legado.js';

export function vistaDeLaHistoria(partida) {
  const { mundo, usuario, carrera } = partida;
  const club = (id) => (id ? { id, nombre: nombreDeSuClub(partida, id) } : null);
  const rivales = losQueMasJugo(usuario);
  const jugadores = new Map((rivales.length ? todosLosJugadores(mundo) : []).map((j) => [j.id, j]));
  return {
    club: club(usuario.clubId ?? carrera.cierre?.clubId ?? null),
    anios: carrera.anios.map((a) => ({
      anio: a.anio, edad: a.edad, club: club(a.clubId), enEuropa: Boolean(a.residencia), division: NOMBRES_DIVISION[a.division] ?? null, partidos: a.partidos, ganados: a.ganados, medallas: a.medallas,
      titulos: titulosEscritos(titulosDelAnio(a)),
    })),
    rivales: rivales.map(({ id, nombre, partidos, ganados, ajustados }) => {
      const j = jugadores.get(id);
      return { id, nombre, partidos, ganados, ajustados, sigueJugando: Boolean(j && !j.retirado), edad: j?.edad ?? null, club: club(j?.clubId) };
    }),
  };
}
