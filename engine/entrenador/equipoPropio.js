// El equipo propio del entrenador (v0.99.0; números en data/equipoPropio.js): un asistente que le da más tiempo, un preparador físico que cuida a los alumnos y
// un analista de video. Los contrata el principal, los paga él cada semana y van con él si cambia de club. Si la cuenta queda en rojo, se van.
//
// `entrenador.equipo` (opcional): { [puesto]: { desde: { anio, semana } } }. Sin equipo, todo da igual.

import { efectoDelAtributo } from './atributosDelEntrenador.js';
import { EFECTOS_DE_ATRIBUTOS } from '../../data/atributosDeEntrenador.js';
import { EQUIPO_PROPIO as E, PUESTOS_DEL_EQUIPO } from '../../data/equipoPropio.js';
import { ROLES } from '../../data/entrenador.js';
import { ACTIVIDADES } from '../../data/actividades.js';
import { accionesQueSacaElEstres } from './nivelDeVida.js';
import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';
import { precio } from '../economia/cuenta.js';
import { nivelGeneral, viveAfuera } from '../jugador.js';

export const tieneEnSuEquipo = (entrenador, puesto) => Boolean(entrenador.equipo?.[puesto]);
export const quienesSonSuEquipo = (entrenador) => PUESTOS_DEL_EQUIPO.filter((puesto) => tieneEnSuEquipo(entrenador, puesto));

/** Si ese puesto está trabajando: lo tiene y es principal (sin un club donde ser principal, cobran igual pero no hay a quién ayudar). */
export const trabaja = (entrenador, puesto) => entrenador.rol === 'principal' && tieneEnSuEquipo(entrenador, puesto);

export const sueldoDe = (cuenta, puesto) => precio(cuenta, E[puesto].sueldoSemanal);

/** Las acciones que tiene por semana: las de su rol, más las que le libera el asistente y menos las que pierde con el estrés alto (0 si no tiene club). */
export function accionesDelEntrenador({ entrenador, usuario }) {
  if (!entrenador.rol) return 0;
  return ROLES[entrenador.rol].accionesPorSemana + (trabaja(entrenador, 'asistente') ? E.asistente.acciones : 0) - accionesQueSacaElEstres(usuario);
}

/** Cuánto se multiplica lo que rinde un video suyo. */
export const factorDeSusVideos = (entrenador) => (trabaja(entrenador, 'analista') ? E.analista.videos : 1);

/** A quiénes más les llega un video con el analista: los que peor leen el juego para su nivel, de los que pueden mejorar y todavía no tuvieron uno. */
export function losDeMasDelVideo(entrenador, alumnos, conVideo) {
  if (!trabaja(entrenador, 'analista')) return [];
  const loQueLeFalta = (a) => nivelGeneral(a) - a.atributos.lecturaTactica;
  const leSirve = (a) => a.edad >= ACTIVIDADES.analisisVideo.edadMinima && a.techos.lecturaTactica > a.atributos.lecturaTactica;
  return alumnos.filter((a) => leSirve(a) && !conVideo.has(a.id)).sort((a, b) => loQueLeFalta(b) - loQueLeFalta(a)).slice(0, E.analista.alumnosDeMas);
}

/** Lo que suma el analista a la chance de que un alumno cumpla el plan. */
export const planQueSumaElAnalista = (entrenador) => (trabaja(entrenador, 'analista') ? E.analista.cumplePlan : 0);

/** El preparador, y él si es kinesiólogo (v0.117), cuidan a los alumnos que entrenan acá: baja el riesgo de lesión y suma recuperación (engine/lesiones.js y engine/carga.js). */
export function cuidarALosAlumnos(entrenador, alumnos) {
  const conPreparador = trabaja(entrenador, 'preparador');
  const esKinesiologo = efectoDelTitulo(entrenador.formacion, 'riesgoDeSusAlumnos') < 1;
  for (const a of alumnos) {
    if (viveAfuera(a)) continue;
    a.estado.planificado = { efecto: efectoDelAtributo(entrenador, 'planificacion'), semanas: EFECTOS_DE_ATRIBUTOS.semanasDePlanificacion }; // su Planificación (v0.163)
    if (conPreparador) a.estado.preparado = E.preparador.semanasDeCuidado;
    if (esKinesiologo) a.estado.conProfeKinesiologo = E.preparador.semanasDeCuidado;
  }
}

/** Por qué no puede contratar a alguien hoy (null si puede). */
export function motivoDeNoContratar({ entrenador, economia }, puesto) {
  if (entrenador.rol !== 'principal') return 'El equipo propio es del entrenador principal';
  if (tieneEnSuEquipo(entrenador, puesto)) return 'Ya está en tu equipo';
  if (economia.saldo < sueldoDe(economia, puesto) * E.semanasParaContratar) return `Hay que tener guardadas ${E.semanasParaContratar} semanas de su sueldo`;
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function contratarEnSuEquipo(partida, puesto) {
  if (!PUESTOS_DEL_EQUIPO.includes(puesto)) return { ok: false, motivo: `No hay un puesto "${puesto}". Los que hay: ${PUESTOS_DEL_EQUIPO.join(', ')}` };
  const motivo = motivoDeNoContratar(partida, puesto);
  if (motivo) return { ok: false, motivo };
  const { entrenador, mundo } = partida;
  entrenador.equipo = { ...entrenador.equipo, [puesto]: { desde: { anio: mundo.anio, semana: mundo.semana } } };
  return { ok: true };
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function despedirDeSuEquipo({ entrenador }, puesto) {
  if (!tieneEnSuEquipo(entrenador, puesto)) return { ok: false, motivo: 'No está en tu equipo' };
  delete entrenador.equipo[puesto];
  return { ok: true };
}

/**
 * La semana de sueldos: si la cuenta está en rojo se van todos; si no, cobran.
 * @returns {{ sueldos: number, frenos: Array }}
 */
export function pagarASuEquipo({ entrenador, economia }) {
  const quienes = quienesSonSuEquipo(entrenador);
  if (!quienes.length) return { sueldos: 0, frenos: [] };
  if (economia.saldo < 0) {
    entrenador.equipo = {};
    return { sueldos: 0, frenos: [{ tipo: 'equipoSeVa', quienes }] };
  }
  return { sueldos: quienes.reduce((s, puesto) => s + sueldoDe(economia, puesto), 0), frenos: [] };
}
