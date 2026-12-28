// Cómo les fue a los alumnos en los torneos de la semana (v0.156.0): las mismas filas que guarda el usuario de sus torneos, solo de la última semana jugada.
// Queda en `partida.ultimaSemana.torneos` (opcional, se sobreescribe cada semana). Solo lee lo que devolvió el mundo.

import { torneosDeLaSemana } from '../carrera/legado.js';

/** @returns {Object<string, Array>} por id, las filas de cada alumno que jugó algo (ver torneosDeLaSemana) */
export function torneosDeLosAlumnos(semanaDelMundo, alumnos, semana) {
  const filas = alumnos.map((a) => [a.id, torneosDeLaSemana(semanaDelMundo, a.id, semana).map(({ equipo, ...fila }) => fila)]);
  return Object.fromEntries(filas.filter(([, suyas]) => suyas.length));
}
