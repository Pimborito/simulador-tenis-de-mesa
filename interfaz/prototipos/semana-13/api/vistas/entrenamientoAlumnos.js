// "Entrenamiento de los alumnos" (v0.70.0): lo que hizo cada alumno del entrenador en la última semana jugada: sesiones por tipo, ejercicios, cómo vino
// el día, lo que ganó en cada atributo, lo que no pudo hacer y si se lesionó. Sale de lo que `simularSemana` ya calculó para ellos
// (`partida.ultimaSemana.alumnos`, ver engine/entrenador/entrenamientoDeAlumnos.js); no cambia nada de la partida. Un alumno sin datos
// (`datos: false`) es uno que llegó después o que entrenó afuera, en Mirandela.

import { ACTIVIDADES } from '../../data/actividades.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { nombreDelEjercicio } from './comun.js';

const TEXTO_DEL_ESTADO_DEL_DIA = { malo: 'Día malo', normal: 'Día normal', inspirado: 'Día inspirado' };
const TEXTO_DEL_MOTIVO = { lesion: 'Lesionado', sinProfe: 'Sin profe para la clase', edad: 'Todavía no tiene la edad mínima' };

const VACIA = { semana: null, alumnos: [], resumen: { conDatos: 0, lesionados: 0 } };

export function vistaDelEntrenamientoDeAlumnos(partida) {
  const u = partida.ultimaSemana?.alumnos;
  if (!u) return VACIA;
  const alumnos = alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => {
    const d = u.porAlumno[a.id];
    const base = { id: a.id, nombre: a.nombre, datos: Boolean(d) };
    if (!d) return base;
    return {
      ...base,
      sesiones: d.sesiones,
      porTipo: Object.entries(d.porTipo).map(([tipo, veces]) => ({ tipo, tipoTexto: ACTIVIDADES[tipo]?.nombre ?? tipo, veces })),
      ejercicios: d.ejercicios.map((id) => ({ id, nombre: nombreDelEjercicio(id) })),
      estadosDelDia: Object.entries(d.estadosDelDia).map(([estado, veces]) => ({ estado, estadoTexto: TEXTO_DEL_ESTADO_DEL_DIA[estado], veces })),
      ganancias: Object.entries(d.ganancias).sort((x, y) => y[1] - x[1]).map(([atributo, valor]) => ({ atributo, nombre: ATRIBUTOS[atributo]?.nombre ?? atributo, valor })),
      omitidas: Object.entries(d.omitidas).map(([motivo, veces]) => ({ motivo, motivoTexto: TEXTO_DEL_MOTIVO[motivo] ?? motivo, veces })),
      lesion: d.lesion,
    };
  });
  return {
    semana: { anio: u.anio, semana: u.semana },
    alumnos,
    resumen: { conDatos: alumnos.filter((a) => a.datos).length, lesionados: alumnos.filter((a) => a.lesion).length },
  };
}
