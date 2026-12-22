// Europa en la semana del mundo (v0.23): junta el mercado de pases, las concentraciones, el entrenamiento en Mirandela,
// las ligas de Portugal y Francia y los viajes de vuelta de los que viven allá. La usa avanzarSemanaMundo
// (engine/mundo.js) en tres momentos: antes de entrenar, después de los torneos de afuera y después de lo de acá.

import { VIAJES_EUROPA } from '../../data/internacional/europa.js';
import { simularSemana } from '../semana.js';
import { semanaDelJugador } from '../cuidado.js';
import { jugadoresArgentinos } from './seleccion.js';
import { jugarSemanaMercado } from './mercadoEuropa.js';
import { jugarSemanaLigasEuropa, limpiarPlanteles } from './ligasEuropa.js';
import {
  prepararConcentracion, quienesEstanEnMirandela, sparringDeMirandela, plantillaDeMirandela, aplicarVidaAfuera,
  marcarConcentrados, PROFE_MIRANDELA,
} from './mirandela.js';
import { sumarCansancio } from '../carga.js';

/**
 * Antes de entrenar: el mercado (vencimientos, ventanas y lo que decidió el usuario) y la concentración de la semana.
 * @param {object} [op.inscripcion] inscripcionesUsuario.europa: { mercado, concentracion, jornada }
 * @returns {{ mercado, concentracion, enMirandela: Set<string> }}
 */
export function prepararSemanaEuropa(mundo, azar, { jugadorUsuario = null, inscripcion = {} } = {}) {
  limpiarPlanteles(mundo, jugadorUsuario, azar);
  const mercado = jugarSemanaMercado(mundo, azar, { jugadorUsuario, inscripcion: inscripcion.mercado ?? null });
  const concentracion = prepararConcentracion(mundo, azar, { jugadorUsuario, inscripcion: inscripcion.concentracion ?? null });
  return { mercado, concentracion, enMirandela: quienesEstanEnMirandela(mundo, jugadorUsuario) };
}

/**
 * La semana de entrenamiento en Mirandela de los argentinos del mundo que están allá (el del usuario entrena con su
 * plantilla; ver contextoDeEntrenamientoDelUsuario): semana tipo del centro, el profe del centro y sparring de nivel. A
 * los de los padrones, que no entrenan semana a semana, se les cuenta para el año resumido.
 * @returns {Set<string>} los que entrenaron allá
 */
export function entrenarEnMirandela(mundo, azar, enMirandela, { jugadorUsuario = null, lesionadosRecientes, chanceLesionTrasInscripcion }) {
  const presentes = jugadoresArgentinos(mundo, jugadorUsuario).filter((j) => enMirandela.has(j.id));
  const sparring = { m: sparringDeMirandela(presentes, 'm'), f: sparringDeMirandela(presentes, 'f') };
  const concentrados = new Set(mundo.internacional.europa.concentracion?.ids ?? []);
  for (const j of presentes) {
    aplicarVidaAfuera(j);
    if (j === jugadorUsuario) continue;
    const plantilla = plantillaDeMirandela({ edad: j.edad, estilo: j.estilo, hobby: j.hobbyFavorito, concentracion: concentrados.has(j.id), azar });
    const resumen = simularSemana(j, semanaDelJugador(j, plantilla), { azar, club: null, profe: PROFE_MIRANDELA, nivelSparring: sparring[j.sexo] });
    if (resumen.lesion && azar.chance(chanceLesionTrasInscripcion)) lesionadosRecientes.add(j.id);
    if (j.afiliada) j.semanasEnEuropaDelAnio = (j.semanasEnEuropaDelAnio ?? 0) + 1;
  }
  return new Set(presentes.map((j) => j.id));
}

/**
 * Después de los torneos de afuera: las jornadas de las ligas y los concentrados que quedan de viaje con la Selección.
 * @returns {{ ligas: Array, concentrados: Array<string> }}
 */
export function jugarSemanaEuropa(mundo, azar, { jugadorUsuario = null, inscripcion = {}, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null } = {}) {
  const ligas = jugarSemanaLigasEuropa(mundo, azar, { jugadorUsuario, inscripcionUsuario: inscripcion.jornada ?? null, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
  const concentrados = marcarConcentrados(mundo, jugadorUsuario);
  return { ligas, concentrados };
}

/**
 * Después de lo de acá: los que viven en Europa y vinieron a jugar algo (el Campeonato Argentino o un selectivo)
 * vuelven a Europa cansados; al del usuario, el pasaje le queda en sus viajes.
 * @param {Set<string>} vinieron ids de los que jugaron algo acá esta semana
 */
export function volverAEuropa(mundo, vinieron, { jugadorUsuario = null, evento } = {}) {
  const volvieron = [];
  for (const j of jugadoresArgentinos(mundo, jugadorUsuario)) {
    if (!j.residencia || !vinieron.has(j.id)) continue;
    sumarCansancio(j, VIAJES_EUROPA.cansancioIda);
    if (j === jugadorUsuario) {
      j.historial.viajes.push({ anio: mundo.anio, semana: mundo.semana, evento, destino: 'Argentina', costo: VIAJES_EUROPA.costoVuelta, pagaLaFederacion: false });
    }
    volvieron.push(j.id);
  }
  return volvieron;
}
