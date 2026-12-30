// Cómo les fue a los alumnos en los torneos de la semana (v0.156.0): las mismas filas que guarda el usuario de sus torneos, solo de la última semana jugada.
// Queda en `partida.ultimaSemana.torneos` (opcional, se sobreescribe cada semana). Solo lee lo que devolvió el mundo.
// Desde la v0.173.0 además se juntan en `entrenador.historialDeAlumnos`, { [id]: { nombre, filas } }: lo que jugó cada uno mientras fue su alumno,
// sin el detalle partido por partido. El de quien se va queda, los años viejos se podan y se borra con la vida del entrenador.

import { torneosDeLaSemana } from '../carrera/legado.js';
import { HISTORIAL_DE_PARTIDOS } from '../../data/carrera.js';

/** @returns {Object<string, Array>} por id, las filas de cada alumno que jugó algo (ver torneosDeLaSemana) */
export function torneosDeLosAlumnos(semanaDelMundo, alumnos, semana) {
  const filas = alumnos.map((a) => [a.id, torneosDeLaSemana(semanaDelMundo, a.id, semana).map(({ equipo, ...fila }) => fila)]);
  return Object.fromEntries(filas.filter(([, suyas]) => suyas.length));
}

/** Suma al historial las filas de la semana (las de `torneosDeLosAlumnos`) y saca las de hace más de `aniosConDetalle` años. */
export function anotarHistorialDeAlumnos(entrenador, porAlumno, alumnos, anio) {
  const historial = (entrenador.historialDeAlumnos ??= {});
  for (const { id, nombre } of alumnos) {
    if (!porAlumno[id]) continue;
    const suyo = (historial[id] ??= { nombre, filas: [] });
    suyo.filas.push(...porAlumno[id].map(({ partidos, ...fila }) => fila));
  }
  const limite = anio - HISTORIAL_DE_PARTIDOS.aniosConDetalle;
  for (const [id, suyo] of Object.entries(historial)) {
    suyo.filas = suyo.filas.filter((f) => f.anio > limite);
    if (!suyo.filas.length) delete historial[id];
  }
}
