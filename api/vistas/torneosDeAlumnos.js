// "Torneos de los alumnos" (v0.156.0): cómo les fue en la última semana jugada, para el balance del entrenador. Sale de `partida.ultimaSemana.torneos`
// (ver engine/entrenador/torneosDeAlumnos.js); no cambia nada de la partida.
// Desde la v0.173.0 trae además el historial: `historial` (quiénes tienen torneos guardados) y, con `alumnoId`, el `detalle` de un año.

import { todosLosJugadores } from '../../engine/mundo.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { torneosEscritos } from './torneosJugados.js';
import { nombreDelTitulo } from './legado.js';

export function vistaDeTorneosDeAlumnos(partida, pedido = {}) {
  return { ...ultimaSemana(partida), ...historialDeAlumnos(partida, pedido) };
}

const aniosDe = (filas) => [...new Set(filas.map((f) => f.anio))].sort((a, b) => b - a);

function historialDeAlumnos(partida, { alumnoId = null, anio = null }) {
  const guardado = partida.entrenador?.historialDeAlumnos ?? {};
  const deHoy = new Set(alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => a.id));
  const historial = Object.entries(guardado).map(([id, { nombre, filas }]) => ({
    id, nombre, sigueSiendoAlumno: deHoy.has(id), jugados: torneosEscritos(filas).length, anios: aniosDe(filas),
  })).filter((a) => a.jugados);
  const suyo = historial.find((a) => a.id === alumnoId);
  if (!suyo) return { historial, detalle: null };
  const elegido = suyo.anios.includes(Number(anio)) ? Number(anio) : suyo.anios[0];
  const torneos = torneosEscritos(guardado[suyo.id].filas.filter((f) => f.anio === elegido)).reverse();
  return { historial, detalle: { ...suyo, anio: elegido, torneos } };
}

const VACIA = { semana: null, alumnos: [], titulos: [] };

function ultimaSemana(partida) {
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
