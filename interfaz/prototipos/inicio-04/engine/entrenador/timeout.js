// El entrenador en el partido (v0.26): antes de empezar y en el time-out entre sets el entrenador del alumno elige el plan táctico
// (PLANES_TACTICOS). El plan está guardado en el alumno como datos (alumno.planDelEntrenador), así la partida se puede
// guardar; este archivo solo decide cuál se aplica. Que el alumno lo cumpla depende de cómo lo entrenó y de la relación.
//
//   alumno.planDelEntrenador = { inicial: planId | 'auto', siPierde: planId | 'auto', cumple: 0 a 1, lectura: lectura táctica del entrenador }
//   'auto': el entrenador lee al rival (la zona débil, con la chance que le da su lectura táctica) y, si va perdiendo, cambia
//   según el estilo del rival.

import { ALUMNOS, EN_VIVO, PRESENCIA } from '../../data/entrenador.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { limitar } from '../util.js';

const PLANES_DE_ZONA = { reves: 'atacarReves', derecha: 'atacarDerecha' };

/** Qué tanto cumple el alumno el plan: base + relación + lectura táctica del entrenador (ver ALUMNOS.cumplePlan). */
export function cumpleElPlan(relacion, lecturaDelEntrenador, extraDeCursos = 0) {
  const c = ALUMNOS.cumplePlan;
  return limitar(c.base + c.porRelacion * relacion + c.porLectura * lecturaDelEntrenador + extraDeCursos, 0, c.maximo);
}

/** Lo que cumple el alumno esta vez: sin el entrenador en la competencia cumple menos (PRESENCIA.factorAusente). */
export function cumpleEfectivo(datos) {
  return datos.ausente ? datos.cumple * PRESENCIA.factorAusente : datos.cumple;
}

/** El lado más débil del rival (el mismo criterio que usa la IA, ver engine/partido/ia.js). */
function zonaDebil(rival) {
  return rival.atributos.derecha < rival.atributos.reves ? 'derecha' : 'reves';
}

/** El plan con que arranca el alumno (o null si no tiene entrenador o no lo cumple esta vez). */
export function planInicialDelAlumno(alumno, rival, azar) {
  const datos = alumno.planDelEntrenador;
  if (!datos || !azar.chance(cumpleEfectivo(datos))) return null;
  if (datos.inicial !== 'auto') return datos.inicial;
  // Con buena lectura acierta la zona débil del rival; si no, juega el plan de siempre.
  if (azar.chance(limitar(0.3 + datos.lectura / 100, 0, 0.9))) return PLANES_DE_ZONA[zonaDebil(rival)];
  return 'equilibrado';
}

/** El plan del time-out: solo cambia si el alumno va perdiendo (más sets perdidos que ganados). null = sigue igual. */
export function planEnTimeOut(alumno, rival, setsGanados, lado, azar) {
  const datos = alumno.planDelEntrenador;
  if (!datos || datos.ausente || setsGanados[lado] >= setsGanados[1 - lado] || !azar.chance(datos.cumple)) return null;
  if (datos.siPierde !== 'auto') return datos.siPierde;
  return rival.estilo === 'atacante' ? 'seguro' : 'agresivo';
}

/**
 * Time-out pedido en vivo por el entrenador (v0.42): uno por partido, en cualquier punto. Cambia el plan del alumno si lo cumple (la
 * misma chance que el plan previo, ver cumpleElPlan); si no tiene entrenador no hay time-out.
 * @param {number} usados cuántos time-outs ya usó este alumno en el partido
 * @returns {{ plan: string, cumplido: boolean }|null} null si no se puede (sin entrenador, ya usó el suyo o el plan no existe)
 */
export function timeOutEnVivo(alumno, planId, usados, azar) {
  const datos = alumno.planDelEntrenador;
  if (!datos || datos.ausente || usados >= EN_VIVO.timeOutsPorPartido || !PLANES_TACTICOS[planId]) return null;
  return { plan: planId, cumplido: azar.chance(datos.cumple) };
}
