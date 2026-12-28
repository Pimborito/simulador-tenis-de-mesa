// "Torneos de los alumnos" (v0.156.0): cómo les fue en la última semana jugada, para el balance del entrenador. Sale de `partida.ultimaSemana.torneos`
// (ver engine/entrenador/torneosDeAlumnos.js); no cambia nada de la partida.

import { todosLosJugadores } from '../../engine/mundo.js';
import { torneosEscritos } from './torneosJugados.js';
import { nombreDelTitulo } from './legado.js';

const VACIA = { semana: null, alumnos: [], titulos: [] };

export function vistaDeTorneosDeAlumnos(partida) {
  const u = partida.ultimaSemana?.torneos;
  if (!u) return VACIA;
  const nombres = new Map(todosLosJugadores(partida.mundo).map((j) => [j.id, j.nombre]));
  const alumno = (id) => ({ id, nombre: nombres.get(id) ?? null });
  return {
    semana: { anio: u.anio, semana: u.semana },
    alumnos: Object.entries(u.porAlumno).map(([id, filas]) => ({ ...alumno(id), torneos: torneosEscritos(filas) })).filter((a) => a.torneos.length),
    titulos: u.titulos.map((t) => ({ alumnoId: t.alumnoId, alumno: alumno(t.alumnoId).nombre, clave: t.titulo, texto: nombreDelTitulo(t.titulo) })),
  };
}
