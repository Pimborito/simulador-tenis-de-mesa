// La sesión que el entrenador le arma a un alumno (v0.156.0): cuál tiene, qué se le puede poner a su edad y cambiarla sin tocar la de los demás.
// Queda en la decisión `plan` de la semana ({ grupo, porAlumno }), la misma que arma la propuesta; sin decidir vale la que ya tiene el profe.

import { SESION_DEL_PROFE } from '../../data/carrera.js';
import { ejerciciosDelClub } from '../carrera/profe.js';

const planActual = (profe, decisiones) => decisiones.plan ?? profe?.plan;

/** @returns {{ maximo: number, ejercicios: Array<string>, opciones: Array<string> }} ejercicios: vacío si hace la del grupo */
export function sesionDe(profe, alumno, decisiones = {}) {
  return { maximo: SESION_DEL_PROFE.ejercicios, ejercicios: [...(planActual(profe, decisiones)?.porAlumno?.[alumno.id] ?? [])], opciones: ejerciciosDelClub(alumno.edad) };
}

/**
 * Le pone una sesión a un alumno, o con `ejercicios` en null (o vacía) lo devuelve a la del grupo.
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function ponerSesion(profe, alumno, decisiones, ejercicios) {
  const { maximo, opciones } = sesionDe(profe, alumno, decisiones);
  if (ejercicios !== null && !Array.isArray(ejercicios)) return { ok: false, motivo: 'La sesión va como una lista de ejercicios, o null para que vuelva con el grupo' };
  const elegidos = ejercicios ?? [];
  if (elegidos.length > maximo) return { ok: false, motivo: `La sesión tiene ${maximo} ejercicios como mucho` };
  if (new Set(elegidos).size < elegidos.length) return { ok: false, motivo: 'No se puede repetir un ejercicio en la sesión' };
  if (elegidos.some((id) => !opciones.includes(id))) return { ok: false, motivo: 'Hay un ejercicio que no se le puede poner a su edad' };
  const actual = planActual(profe, decisiones);
  const porAlumno = { ...actual?.porAlumno };
  if (elegidos.length) porAlumno[alumno.id] = [...elegidos]; else delete porAlumno[alumno.id];
  decisiones.plan = { grupo: actual?.grupo ?? null, porAlumno };
  return { ok: true };
}
