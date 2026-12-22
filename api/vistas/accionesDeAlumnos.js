// Cómo se hace, con un mensaje de la API, cada cosa que se aconseja o se propone sobre un alumno (los consejos del principal, v0.83, y la propuesta de la
// semana, v0.84).

import { profeDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { nombreDelEjercicio } from './comun.js';

// Las acciones que se alternan por alumno: la lista de las decisiones y cómo se escribe el botón.
const POR_ALUMNO = {
  charla: { clave: 'charlas', texto: 'Tener una charla' },
  psicologo: { clave: 'psicologo', texto: 'Derivar al psicólogo' },
  kinesiologia: { clave: 'kinesiologia', texto: 'Derivar a kinesiología' },
  video: { clave: 'videos', texto: 'Analizar un video' },
  pedido: { clave: 'aceptarPedidos', texto: 'Aceptar el pedido' },
};

/**
 * El mensaje que hace algo con un alumno o una competencia y si ya está decidido esta semana: { accion, hecho }.
 * @param {{ tipo, alumnoId?, ejercicios?: string[]|null, clave? }} que lo que dice engine/entrenador/miradaDeAlumnos.js; con `ejercicios: null`, el
 *   alumno vuelve a las sesiones del grupo
 */
export function accionParaHacerlo(partida, decisiones, { tipo, alumnoId, ejercicios, clave }) {
  if (tipo === 'presencia') return { accion: { mensaje: 'presencia', clave, texto: 'Ir con ellos' }, hecho: Boolean(decisiones.presencia?.includes(clave)) };
  if (tipo === 'plan') {
    // El plan se manda entero: el del grupo y el de los demás alumnos quedan como estaban.
    const { grupo = null, porAlumno = {} } = decisiones.plan ?? profeDelEntrenador(partida.mundo, partida.entrenador)?.plan ?? {};
    const { [alumnoId]: suyo, ...losDemas } = porAlumno;
    const plan = { grupo, porAlumno: ejercicios ? { ...losDemas, [alumnoId]: [...ejercicios] } : losDemas };
    return {
      accion: { mensaje: 'decidir', decision: { plan }, texto: ejercicios ? `Armarle la sesión: ${ejercicios.map(nombreDelEjercicio).join(', ')}` : 'Que vuelva a las sesiones del grupo' },
      hecho: ejercicios ? ejercicios.some((id) => decisiones.plan?.porAlumno?.[alumnoId]?.includes(id)) : Boolean(decisiones.plan) && !suyo,
    };
  }
  const { clave: lista, texto } = POR_ALUMNO[tipo];
  return { accion: { mensaje: 'alternar', clave: lista, id: alumnoId, texto }, hecho: Boolean(decisiones[lista]?.includes(alumnoId)) };
}
