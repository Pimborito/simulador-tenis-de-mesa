// W.O. de una fecha: quién falta (y por qué), el partido ganado por W.O. y el W.O. en el último partido
// de zona de quien ya no puede pasar. Las chances y las reglas están en data/wo.js.

import { CHANCES_WO, MOTIVOS_WO } from '../data/wo.js';
import { distanciaKm } from '../data/geografia.js';
import { estaDeViaje, viajaConLaSeleccion, estaEnElPais } from './jugador.js';
import { juegaTorneo } from './cuidado.js';

/**
 * Si un jugador del mundo está en condiciones de anotarse: los lesionados no se anotan, salvo los que
 * se lesionaron en la semana del torneo (ya estaban anotados de antes); quien está de viaje (Selección o WTT) o vive
 * afuera, tampoco. Con cansancio o estrés se saltea los torneos menos importantes (ver juegaTorneo).
 * @param {Set<string>} lesionadosRecientes ids de los que se lesionaron esta semana
 * @param {string} tipo tipo de torneo (ver IMPORTANCIA_TORNEO en data/estres.js)
 */
export function puedeAnotarse(j, lesionadosRecientes, tipo) {
  if (j.retirado || estaDeViaje(j) || !estaEnElPais(j)) return false;
  if (j.estado.lesion) return lesionadosRecientes.has(j.id);
  return juegaTorneo(j, tipo);
}

/**
 * Ausencias de una fecha entre los anotados.
 * El jugador del usuario solo falta si trae su ausencia (ausenciaUsuario: la que eligió o, con su equipo, por estar
 * lesionado; ver engine/carrera/lesionYEquipo.js) o si está de viaje. Quien está de viaje (Selección o torneo internacional) falta con justificación.
 * @param {Array} anotados jugadores
 * @param {object} azar
 * @param {object} [op]
 * @param {object} [op.jugadorUsuario]
 * @param {{ motivo: string, certificado: boolean }|null} [op.ausenciaUsuario]
 * @returns {Map<string, { motivo, certificado, partidos: number }>} partidos: cuántos pierde por W.O.
 *   (Infinity = todos; 1 = solo el primero, si llegó tarde)
 */
export function ausenciasDeLaFecha(anotados, azar, { jugadorUsuario = null, ausenciaUsuario = null } = {}) {
  const ausencias = new Map();
  for (const j of anotados) {
    if (j === jugadorUsuario && !estaDeViaje(j) && estaEnElPais(j)) {
      if (ausenciaUsuario) ausencias.set(j.id, { ...ausenciaUsuario, partidos: Infinity });
      continue;
    }
    const motivo = motivoDeAusencia(j, azar);
    if (!motivo) continue;
    const { certificable, justificado } = MOTIVOS_WO[motivo];
    const certificado = certificable && (justificado || azar.chance(CHANCES_WO.certificado));
    ausencias.set(j.id, { motivo, certificado, partidos: motivo === 'tarde' ? 1 : Infinity });
  }
  return ausencias;
}

function motivoDeAusencia(j, azar) {
  if (estaDeViaje(j)) return viajaConLaSeleccion(j) ? 'seleccion' : 'torneoInternacional';
  if (!estaEnElPais(j)) return 'viveAfuera';
  const lesion = j.estado.lesion;
  if (lesion) return azar.chance(CHANCES_WO.juegaLesionado[lesion.gravedad]) ? null : 'lesion';
  if (azar.chance(CHANCES_WO.enfermedad)) return 'enfermedad';
  const km = j.zona ? distanciaKm(j.zona, 'caba') : 0;
  if (azar.chance(CHANCES_WO.tardeBase + km * CHANCES_WO.tardePorKm)) return 'tarde';
  return null;
}

/** Si un jugador del mundo da W.O. en su último partido de zona, cuando ya no puede pasar. */
export function daWOSinChances(j, azar) {
  return j.esNpc && azar.chance(CHANCES_WO.sinChancesBase * ((6 - (j.dedicacion ?? 3)) / 3));
}

/**
 * Resultado de un partido ganado por W.O., con la misma forma que el de jugarPartido.
 * @param {number} ganador 0 o 1 (lado que se presentó)
 */
export function resultadoPorWO(jugadorA, jugadorB, ganador, mejorDe, { motivo, certificado }) {
  const setsParaGanar = Math.ceil(mejorDe / 2);
  const set = ganador === 0 ? [11, 0] : [0, 11];
  const lados = [jugadorA, jugadorB];
  return {
    ganador,
    ganadorId: lados[ganador].id,
    perdedorId: lados[1 - ganador].id,
    sets: Array.from({ length: setsParaGanar }, () => [...set]),
    wo: { motivo, certificado },
  };
}
