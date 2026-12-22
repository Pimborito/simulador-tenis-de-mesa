// Los consejos del principal del club a su ayudante (v0.83): los calcula engine/entrenador/consejosDelPrincipal.js y acá se escriben para la pantalla,
// cada uno con el mensaje de la API que lo hace y si ya está decidido esta semana.

import { CARACTERES_PROFE, ESPECIALIDADES_PROFE } from '../../data/clubes.js';
import { consejosDelPrincipal, seguimientoDelPrincipal } from '../../engine/entrenador/consejosDelPrincipal.js';
import { profeDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { nombreDelEjercicio, redondear } from './comun.js';

// Las acciones que se alternan por alumno: la lista de las decisiones y cómo se escribe el botón.
const POR_ALUMNO = {
  charla: { clave: 'charlas', texto: 'Tener una charla' },
  kinesiologia: { clave: 'kinesiologia', texto: 'Derivar a kinesiología' },
  video: { clave: 'videos', texto: 'Analizar un video' },
  pedido: { clave: 'aceptarPedidos', texto: 'Aceptar el pedido' },
};

/** El mensaje que hace un consejo y si ya está decidido: { accion, hecho }. */
function accionDelConsejo(partida, decisiones, { tipo, alumnoId, ejercicios, clave }) {
  if (tipo === 'presencia') return { accion: { mensaje: 'presencia', clave, texto: 'Ir con ellos' }, hecho: Boolean(decisiones.presencia?.includes(clave)) };
  if (tipo === 'plan') {
    // El plan se manda entero: el de los demás alumnos queda como estaba.
    const actual = decisiones.plan?.porAlumno ?? profeDelEntrenador(partida.mundo, partida.entrenador)?.plan?.porAlumno ?? {};
    return {
      accion: { mensaje: 'decidir', decision: { plan: { grupo: null, porAlumno: { ...actual, [alumnoId]: [...ejercicios] } } }, texto: `Armarle la sesión: ${ejercicios.map(nombreDelEjercicio).join(', ')}` },
      hecho: ejercicios.some((id) => decisiones.plan?.porAlumno?.[alumnoId]?.includes(id)),
    };
  }
  const { clave: lista, texto } = POR_ALUMNO[tipo];
  return { accion: { mensaje: 'alternar', clave: lista, id: alumnoId, texto }, hecho: Boolean(decisiones[lista]?.includes(alumnoId)) };
}

/** Los consejos de la semana como los ve la interfaz. */
export function consejosDelPrincipalPublicos(partida, decisiones = {}) {
  return consejosDelPrincipal(partida).consejos.map(({ tema, alumnoId, titulo, texto, seguridad, que }) => ({ tema, alumnoId, titulo, texto, seguridad, ...accionDelConsejo(partida, decisiones, que) }));
}

/**
 * Pantalla `consejosDelPrincipal` (entrenador): quién es el principal, qué aconseja esta semana y cómo viene el ayudante siguiéndolo. Pedirla no cambia
 * nada. Con `disponible: false`, el `motivo` dice por qué (ya es principal o no tiene club).
 */
export function vistaDeConsejosDelPrincipal(partida, decisiones = {}) {
  const { principal } = consejosDelPrincipal(partida);
  if (!principal) {
    const motivo = partida.entrenador.rol === 'principal' ? 'Ahora el principal sos vos.' : partida.entrenador.rol ? 'El club no tiene un entrenador principal.' : 'Todavía no trabajás en un club.';
    return { disponible: false, motivo, principal: null, consejos: [], seguimiento: { dados: 0, seguidos: 0, ignorados: 0 } };
  }
  const { relacion, dados, seguidos, ignorados } = seguimientoDelPrincipal(partida.entrenador, principal);
  return {
    disponible: true, motivo: null,
    principal: {
      nombre: principal.nombre, relacion: redondear(relacion),
      caracter: { clave: principal.caracter, nombre: CARACTERES_PROFE[principal.caracter]?.nombre ?? principal.caracter },
      especialidad: { clave: principal.especialidad, nombre: ESPECIALIDADES_PROFE[principal.especialidad]?.nombre ?? principal.especialidad },
    },
    consejos: consejosDelPrincipalPublicos(partida, decisiones),
    seguimiento: { dados, seguidos, ignorados },
  };
}
