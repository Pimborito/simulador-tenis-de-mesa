// Efectos de un partido sobre los jugadores: experiencia, ánimo, estrés, carga (cansancio) y ranking.

import { aplicarExperienciaPartido } from '../progresion.js';
import { actualizarElo, eloDeNivel } from '../ranking.js';
import { sumarCarga } from '../carga.js';
import { estresDelPartido } from '../estado.js';
import { CARGA_PARTIDO, PARTIDO_RESUMIDO } from '../../data/carga.js';
import { limitar } from '../util.js';
import { FOGUEO } from '../../data/copa.js';
import { registrarCruce } from '../carrera/rivales.js';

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
    sumarCarga(j, CARGA_PARTIDO.singles.base + resultado.sets.length * CARGA_PARTIDO.singles.porSet);
    j.estado.energia = limitar(j.estado.energia - 2 - resultado.sets.length);
  }

  ganador.historial.partidosGanados += 1;
  ganador.estado.animo = limitar(ganador.estado.animo + (importante ? 6 : 3));
  perdedor.estado.animo = limitar(perdedor.estado.animo - (importante ? 6 : 3));
  estresDelPartido(ganador, { gano: true, importante });
  estresDelPartido(perdedor, { gano: false, importante });

  actualizarElo(ganador, perdedor, { importante });
  registrarCruce(jugadorA, jugadorB, resultado);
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
      sumarCarga(j, CARGA_PARTIDO.dobles.base + resultado.sets.length * CARGA_PARTIDO.dobles.porSet);
      j.estado.energia = limitar(j.estado.energia - 1 - resultado.sets.length * 0.7);
      j.estado.animo = limitar(j.estado.animo + (gano ? 2 : -2) * (importante ? 2 : 1));
    }
  }
}

/**
 * Consecuencias de un partido de un torneo resumido de afuera (ver engine/internacional/mundoExterior.js): a los
 * jugadores completos (argentinos y selecciones de América), lo mismo que un partido jugado con PARTIDO_RESUMIDO.sets
 * sets; el ELO se mueve contra el del rival (el de su nivel, si es liviano). Los livianos no cambian.
 * @param {{ jugador, nivel }} ganador participantes del cuadro
 * @param {{ jugador, nivel }} perdedor
 */
export function aplicarEfectosPartidoResumido(ganador, perdedor, { importante = true } = {}) {
  const completo = (p) => Boolean(p.jugador?.atributos) && !p.jugador.liviano;
  const ajustado = Math.abs(ganador.nivel - perdedor.nivel) <= PARTIDO_RESUMIDO.ajustadoHasta;
  for (const [p, gano] of [[ganador, true], [perdedor, false]]) {
    if (!completo(p)) continue;
    const j = p.jugador;
    aplicarExperienciaPartido(j, { ajustado, importante });
    j.historial.partidosJugados += 1;
    if (gano) j.historial.partidosGanados += 1;
    sumarCarga(j, CARGA_PARTIDO.singles.base + PARTIDO_RESUMIDO.sets * CARGA_PARTIDO.singles.porSet);
    j.estado.energia = limitar(j.estado.energia - 2 - PARTIDO_RESUMIDO.sets);
    j.estado.animo = limitar(j.estado.animo + (gano ? 1 : -1) * (importante ? 6 : 3));
    estresDelPartido(j, { gano, importante });
  }
  if (!completo(ganador) && !completo(perdedor)) return;
  // El ELO del liviano es una copia: solo cambia el del completo.
  const elo = (p) => (completo(p) ? p.jugador : { elo: p.jugador?.elo ?? eloDeNivel(p.nivel) });
  actualizarElo(elo(ganador), elo(perdedor), { importante });
}
