// La ficha de un alumno (v0.46): cómo está, lo que pidió, sus atributos, el plan del time-out, la lesión y lo que se puede
// hacer esta semana (cada cosa gasta una acción; el psicólogo y la kinesiología cuestan plata).

import { delClub } from './clubes.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ENTRENADOR } from '../../data/economia.js';
import { KINESIOLOGIA } from '../../data/lesiones.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { GRUPOS_DE_ATRIBUTOS, LECTURA_DEL_PLAN, EDAD_MINIMA_DE_VIDEO, MOTIVOS_DE_NO_HACER } from '../../data/interfaz.js';
import { precio } from '../../engine/economia/cuenta.js';
import { alumnosDelEntrenador, profeDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { sesionDe } from '../../engine/entrenador/sesionDelAlumno.js';
import { comoSeVeUnJugador } from './jugadorVisto.js';
import { resumenDelAlumno, lesionDelAlumno, nombreDelEjercicio, accionesDeLaSemana, redondear, pesosEnPantalla, nombreDelPlan, planesParaElAlumno, planDelAlumno } from './comun.js';

const lecturaDelPlan = (cumple) => LECTURA_DEL_PLAN.find(([hasta]) => cumple < hasta)[1];

/** @returns {object|null} null si el alumno ya no es del entrenador (se fue, se retiró). */
export function vistaDeLaFicha(partida, id, decisiones = {}) {
  const alumno = alumnosDelEntrenador(partida.mundo, partida.entrenador).find((a) => a.id === id);
  if (!alumno) return null;
  const resumen = resumenDelAlumno(alumno, decisiones);
  const acciones = accionesDeLaSemana(partida, decisiones);
  const hecho = (clave) => decisiones[clave]?.includes(id) ?? false;
  const hacer = (clave, texto, costo, edadMinima = 0) => {
    const motivo = hecho(clave) ? null : alumno.edad < edadMinima ? MOTIVOS_DE_NO_HACER.edad(edadMinima) : acciones.quedan > 0 ? null : MOTIVOS_DE_NO_HACER.sinAcciones;
    return { clave, texto, hecho: hecho(clave), disponible: !motivo, motivo, costo };
  };
  const sesion = sesionDe(profeDelEntrenador(partida.mundo, partida.entrenador), alumno, decisiones);
  const ejercicio = (clave) => ({ clave, nombre: nombreDelEjercicio(clave) });
  const lesion = lesionDelAlumno(alumno);
  const plan = planDelAlumno(alumno, decisiones);
  const pedido = alumno.pedidoAlProfe;
  const precioPsicologo = precio(partida.economia, ENTRENADOR.psicologoDeAlumno);
  const precioKine = precio(partida.economia, ENTRENADOR.kinesiologiaDeAlumno);
  return {
    ...resumen,
    esAlumna: alumno.sexo === 'f',
    ...comoSeVeUnJugador(partida, alumno),
    ...delClub(partida, alumno.clubId, '—'),
    // La evolución: cada atributo con cuánto cambió desde que llegó (la diferencia de los valores que se ven).
    semanas: alumno.alumnoDe?.semanas ?? 0, reclutado: Boolean(alumno.alumnoDe?.reclutado),
    grupos: GRUPOS_DE_ATRIBUTOS.map(([categoria, nombre]) => ({
      nombre,
      atributos: Object.entries(ATRIBUTOS).filter(([, a]) => a.categoria === categoria).map(([clave, a]) => {
        const valor = redondear(alumno.atributos[clave]);
        const alLlegar = alumno.alumnoDe?.atributosAlLlegar?.[clave];
        return { clave, nombre: a.nombre, valor, cambio: alLlegar === undefined ? 0 : valor - redondear(alLlegar) };
      }),
    })),
    pedido: pedido ? { ejercicio: nombreDelEjercicio(pedido.ejercicio), aceptado: decisiones.aceptarPedidos?.includes(id) ?? false } : null,
    // El plan que queda al jugar la semana (lo elegido o lo que ya tenía); las claves sirven para marcar el selector.
    plan: { inicial: nombreDelPlan(plan.inicial), siPierde: nombreDelPlan(plan.siPierde), inicialClave: plan.inicial, siPierdeClave: plan.siPierde, pendiente: plan.pendiente, lectura: plan.cumple === null ? '—' : lecturaDelPlan(plan.cumple), opciones: planesParaElAlumno(alumno) },
    lesion: lesion ? { texto: `${lesion.zona} ${lesion.gravedad}, quedan unas ${lesion.semanasRestantes} semanas`, ...lesion } : null,
    volviendo: Boolean(alumno.estado.volviendo),
    acciones: acciones,
    haceres: [
      hacer('charlas', 'Charla de ánimo', null),
      hacer('psicologo', 'Mandar al psicólogo', pesosEnPantalla(precioPsicologo)),
      hacer('videos', 'Pasarle un video', null, EDAD_MINIMA_DE_VIDEO),
      hacer('kinesiologia', 'Derivar a kinesiología', pesosEnPantalla(precioKine), KINESIOLOGIA.edadMinima),
    ],
    sesion: {
      maximo: sesion.maximo, ejercicios: sesion.ejercicios.map(ejercicio),
      opciones: sesion.opciones.map((clave) => ({ ...ejercicio(clave), trabaja: Object.keys(EJERCICIOS[clave].atributos).map((a) => ATRIBUTOS[a].nombre) })),
    },
  };
}
