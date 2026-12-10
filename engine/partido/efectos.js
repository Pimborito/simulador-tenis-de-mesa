// Efectos de un partido sobre los jugadores: experiencia, ánimo, estrés, cansancio y ranking.

import { aplicarExperienciaPartido } from '../progresion.js';
import { actualizarElo } from '../ranking.js';
import { limitar } from '../util.js';

/**
 * Aplica las consecuencias de un partido ya jugado.
 * @param {object} resultado resultado de jugarPartido
 * @param {object} jugadorA mismo orden que en jugarPartido
 * @param {object} jugadorB
 * @param {object} op { importante: boolean }
 */
export function aplicarEfectosPartido(resultado, jugadorA, jugadorB, { importante = false } = {}) {
  const jugadores = [jugadorA, jugadorB];
  const ganador = jugadores[resultado.ganador];
  const perdedor = jugadores[1 - resultado.ganador];

  for (const j of jugadores) {
    aplicarExperienciaPartido(j, { ajustado: resultado.ajustado, importante });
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
