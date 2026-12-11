// Efectos de un partido sobre los jugadores: experiencia, ánimo, estrés, cansancio y ranking.

import { aplicarExperienciaPartido } from '../progresion.js';
import { actualizarElo } from '../ranking.js';
import { limitar } from '../util.js';
import { FOGUEO } from '../../data/copa.js';

/**
 * Aplica las consecuencias de un partido ya jugado.
 * @param {object} resultado resultado de jugarPartido
 * @param {object} jugadorA mismo orden que en jugarPartido
 * @param {object} jugadorB
 * @param {object} op { importante: boolean, fogueo: id del chico que se foguea (aprende más; ver FOGUEO) }
 */
export function aplicarEfectosPartido(resultado, jugadorA, jugadorB, { importante = false, fogueo = null } = {}) {
  const jugadores = [jugadorA, jugadorB];
  const ganador = jugadores[resultado.ganador];
  const perdedor = jugadores[1 - resultado.ganador];

  for (const j of jugadores) {
    aplicarExperienciaPartido(j, { ajustado: resultado.ajustado, importante, factorExtra: j.id === fogueo ? FOGUEO.factorExperiencia : 1 });
    j.historial.partidosJugados += 1;
    j.estado.cansancio = limitar(j.estado.cansancio + 2 + resultado.sets.length * 1.5);
    j.estado.energia = limitar(j.estado.energia - 2 - resultado.sets.length);
    if (importante) j.estado.estres = limitar(j.estado.estres + 3);
  }

  ganador.historial.partidosGanados += 1;
  ganador.estado.animo = limitar(ganador.estado.animo + (importante ? 6 : 3));
  perdedor.estado.animo = limitar(perdedor.estado.animo - (importante ? 6 : 3));
  perdedor.estado.estres = limitar(perdedor.estado.estres + (importante ? 4 : 1));

  actualizarElo(ganador, perdedor, { importante });
}

/**
 * Consecuencias de un partido de dobles: experiencia, cansancio y ánimo de los cuatro. El ELO no se toca
 * (mide el nivel en singles). El entendimiento de cada pareja lo anota registrarPartidoDeDobles.
 * @param {Array} parejaA mismo orden que en jugarPartidoDobles
 * @param {Array} parejaB
 */
export function aplicarEfectosPartidoDobles(resultado, parejaA, parejaB, { importante = false } = {}) {
  const parejas = [parejaA, parejaB];
  for (const [lado, pareja] of parejas.entries()) {
    const gano = lado === resultado.ganador;
    for (const j of pareja) {
      aplicarExperienciaPartido(j, { ajustado: resultado.ajustado, importante });
      j.historial.partidosJugados += 1;
      if (gano) j.historial.partidosGanados += 1;
      j.estado.cansancio = limitar(j.estado.cansancio + 1 + resultado.sets.length);
      j.estado.energia = limitar(j.estado.energia - 1 - resultado.sets.length * 0.7);
      j.estado.animo = limitar(j.estado.animo + (gano ? 2 : -2) * (importante ? 2 : 1));
    }
  }
}
