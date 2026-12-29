// Las decisiones de la semana del entrenador que se alternan con un toque (v0.49; vienen de ui/motor/sesion.js de v0.46-0.48).
// La interfaz no arma el objeto de decisiones: manda "alternar la charla con Fulano" y la API lo hace solo si se puede (que queden
// acciones, que el alumno tenga la edad, que alcance la plata).

import { motivoDeNoPasantia, temasDeLaPasantia, costoDeLaPasantia } from '../engine/entrenador/pasantia.js';
import { opcionesDePlan, planDelAlumno } from './vistas/comun.js';
import { vistaDeLaFicha } from './vistas/ficha.js';
import { vistaDePresencia } from './vistas/presencia.js';
import { porQueNoVacaciones } from './vistas/nivelDeVida.js';
import { vistaDeBecas } from './vistas/becas.js';
import { vistaDelPlantel } from './vistas/plantel.js';
import { propuestaDeLaSemana, DECISIONES_DE_LA_PROPUESTA } from '../engine/entrenador/propuestaDeLaSemana.js';
import { alumnosDelEntrenador, profeDelEntrenador } from '../engine/entrenador/profeDelUsuario.js';
import { ponerSesion } from '../engine/entrenador/sesionDelAlumno.js';

/** Las decisiones con las que arranca cada semana del entrenador. `presencia` siempre va explícita: sin elegir, no va a ninguna. */
export const decisionesVacias = () => ({ charlas: [], psicologo: [], videos: [], kinesiologia: [], aceptarPedidos: [], presencia: [], planes: {}, planGeneral: null, giras: [], beca: null });

export const DECISIONES_POR_ALUMNO = ['charlas', 'psicologo', 'videos', 'kinesiologia', 'aceptarPedidos'];
const CUANDO_DEL_PLAN = ['inicial', 'siPierde'];

/** Si las decisiones todavía no tienen la forma del entrenador (por ejemplo, vienen del decisor automático), las completa. */
function normalizar(decisiones) {
  for (const [clave, vacio] of Object.entries(decisionesVacias())) {
    if (decisiones[clave] === undefined || (Array.isArray(vacio) && !Array.isArray(decisiones[clave]))) decisiones[clave] = vacio;
  }
  return decisiones;
}

/**
 * Alterna una decisión de un alumno: la deshace si ya está y la hace solo si se puede.
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function alternar(partida, decisiones, { clave, id }) {
  if (!DECISIONES_POR_ALUMNO.includes(clave)) return { ok: false, motivo: `Decisión desconocida: "${clave}". Las que hay: ${DECISIONES_POR_ALUMNO.join(', ')}` };
  normalizar(decisiones);
  if (!alumnosDelEntrenador(partida.mundo, partida.entrenador).some((a) => a.id === id)) return { ok: false, motivo: `No es alumno tuyo: ${id}` };
  const lista = decisiones[clave];
  const i = lista.indexOf(id);
  if (i >= 0) { lista.splice(i, 1); return { ok: true }; }
  if (clave === 'aceptarPedidos') { lista.push(id); return { ok: true }; }
  const hacer = vistaDeLaFicha(partida, id, decisiones)?.haceres.find((h) => h.clave === clave);
  if (!hacer?.disponible) return { ok: false, motivo: 'No se puede hacer esto con este alumno ahora (sin acciones, sin edad o sin plata)' };
  lista.push(id);
  return { ok: true };
}

/** Acepta todos los pedidos de los alumnos (o, si ya estaban todos aceptados, los deja sin aceptar). */
export function aceptarTodos(partida, decisiones) {
  normalizar(decisiones);
  const { alumnos, todosAceptados } = vistaDelPlantel(partida, decisiones);
  const conPedido = alumnos.filter((a) => a.avisos.some((x) => x.tipo === 'pedido') || decisiones.aceptarPedidos.includes(a.id)).map((a) => a.id);
  decisiones.aceptarPedidos = todosAceptados ? decisiones.aceptarPedidos.filter((id) => !conPedido.includes(id)) : [...new Set([...decisiones.aceptarPedidos, ...conPedido])];
  return { ok: true };
}

/**
 * Elige el plan del time-out de un alumno (id) o de todos (id null). Cambia una de las dos partes ("inicial" o "siPierde") y la otra
 * queda como estaba. Elegir para todos deja sin efecto lo elegido por alumno esta semana.
 */
export function elegirPlan(partida, decisiones, { id = null, cuando, plan }) {
  if (!CUANDO_DEL_PLAN.includes(cuando)) return { ok: false, motivo: `Parte del plan desconocida: "${cuando}" (usá inicial o siPierde)` };
  if (!opcionesDePlan().some((o) => o.clave === plan)) return { ok: false, motivo: `Plan desconocido: "${plan}". Los que hay: ${opcionesDePlan().map((o) => o.clave).join(', ')}` };
  normalizar(decisiones);
  if (id === null) {
    decisiones.planGeneral = { inicial: 'auto', siPierde: 'auto', ...decisiones.planGeneral, [cuando]: plan };
    decisiones.planes = {};
    return { ok: true };
  }
  const alumno = alumnosDelEntrenador(partida.mundo, partida.entrenador).find((a) => a.id === id);
  if (!alumno) return { ok: false, motivo: `No es alumno tuyo: ${id}` };
  const { inicial, siPierde } = planDelAlumno(alumno, decisiones);
  decisiones.planes[id] = { inicial, siPierde, [cuando]: plan };
  return { ok: true };
}

/** La sesión que le arma a un alumno esta semana (v0.156.0); con `ejercicios: null` vuelve con el grupo. */
export function elegirSesion(partida, decisiones, { id, ejercicios = null }) {
  normalizar(decisiones);
  const alumno = alumnosDelEntrenador(partida.mundo, partida.entrenador).find((a) => a.id === id);
  if (!alumno) return { ok: false, motivo: `No es alumno tuyo: ${id}` };
  return ponerSesion(profeDelEntrenador(partida.mundo, partida.entrenador), alumno, decisiones, ejercicios);
}

/**
 * Va o deja de ir a una competencia; solo va si se puede (que combine con las otras, que queden acciones y que alcance la plata).
 * Con `importantes: true` en vez de `clave` suma a todas las importantes que se puedan (las que no entran se saltean).
 * @returns {{ ok: boolean, motivo?: string, sumadas?: Array<string> }}
 */
export function alternarPresencia(partida, decisiones, { clave, importantes = false }) {
  normalizar(decisiones);
  const lista = decisiones.presencia;
  if (importantes) {
    const sumadas = [];
    for (const c of vistaDePresencia(partida, decisiones).competencias.filter((x) => x.importante)) {
      if (lista.includes(c.clave)) continue;
      if (alternarPresencia(partida, decisiones, { clave: c.clave }).ok) sumadas.push(c.clave);
    }
    return { ok: true, sumadas };
  }
  const i = lista.indexOf(clave);
  if (i >= 0) { lista.splice(i, 1); return { ok: true }; }
  const c = vistaDePresencia(partida, decisiones).competencias.find((x) => x.clave === clave);
  if (!c) return { ok: false, motivo: `No hay una competencia "${clave}" esta semana` };
  if (c.motivoDeNo) return { ok: false, motivo: c.motivoDeNo };
  lista.push(clave);
  return { ok: true };
}

/**
 * Le paga (o, con `pagada: false`, deja de pagarle) a un alumno el viaje a un torneo de afuera de esta semana (v0.98.0).
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function pagarGira(partida, decisiones, { alumnoId, torneoId, pagada = true }) {
  normalizar(decisiones);
  if (!pagada) { decisiones.giras = decisiones.giras.filter((g) => g.alumnoId !== alumnoId || g.torneoId !== torneoId); return { ok: true }; }
  const datos = alumnoId ? vistaDeBecas(partida, decisiones, { alumnoId }) : null;
  if (!datos) return { ok: false, motivo: `No es alumno tuyo: ${alumnoId}` };
  const torneo = datos.torneos.find((t) => t.id === torneoId);
  if (!torneo) return { ok: false, motivo: `No hay un torneo de afuera "${torneoId}" para ese alumno en las próximas semanas` };
  if (torneo.elegida) return { ok: true };
  if (!torneo.puedePagarla) return { ok: false, motivo: torneo.motivo };
  decisiones.giras = [...decisiones.giras, { alumnoId, torneoId }];
  return { ok: true };
}

/** Le paga a un alumno la temporada en Mirandela (v0.98.0); con `alumnoId: null` la saca de la semana. */
export function pagarBeca(partida, decisiones, { alumnoId = null }) {
  normalizar(decisiones);
  if (alumnoId === null) { decisiones.beca = null; return { ok: true }; }
  const alumno = vistaDeBecas(partida, { ...decisiones, beca: null }).alumnos.find((a) => a.id === alumnoId);
  if (!alumno) return { ok: false, motivo: `No es alumno tuyo: ${alumnoId}` };
  if (!alumno.beca.puede) return { ok: false, motivo: alumno.beca.motivo };
  decisiones.beca = alumnoId;
  return { ok: true };
}

/** Se toma la semana de vacaciones (v0.100.0) o, con `ir: false`, se arrepiente. No gasta de a poco: ocupa la semana entera. */
export function irDeVacaciones(partida, decisiones, { ir = true }) {
  if (!ir) { delete decisiones.vacaciones; return { ok: true }; }
  const motivo = porQueNoVacaciones(partida, decisiones);
  if (motivo) return { ok: false, motivo };
  decisiones.vacaciones = true;
  return { ok: true };
}

/** Se va de pasantía (v0.164.0) a estudiar uno o dos atributos o, con `ir: false`, se arrepiente. */
export function irDePasantia(partida, decisiones, { temas, ir = true }) {
  if (!ir) { delete decisiones.pasantia; return { ok: true }; }
  const elegidos = temasDeLaPasantia(temas);
  if (!elegidos.length) return { ok: false, motivo: 'Elegí uno o dos atributos para estudiar' };
  const motivo = motivoDeNoPasantia(partida) ?? (partida.economia.saldo < costoDeLaPasantia(partida) ? 'No te alcanza la plata' : null);
  if (motivo) return { ok: false, motivo };
  delete decisiones.vacaciones;
  decisiones.pasantia = elegidos;
  return { ok: true };
}

/**
 * Usa para esta semana la propuesta del propio ojo del principal (v0.84): reemplaza las charlas, las derivaciones, los videos, los pedidos, la presencia
 * y las sesiones; el resto de lo decidido queda. Después se puede tocar cada cosa.
 */
export function usarPropuesta(partida, decisiones) {
  normalizar(decisiones);
  const propuesta = propuestaDeLaSemana(partida, decisiones);
  if (!propuesta) return { ok: false, motivo: 'La propuesta es para el entrenador principal de un club' };
  Object.assign(decisiones, propuesta.decisiones);
  return { ok: true };
}

/** Deja sin decidir todo lo que arma la propuesta: las sesiones vuelven a ser las que ya tenía cada alumno. */
export function descartarPropuesta(partida, decisiones) {
  for (const clave of DECISIONES_DE_LA_PROPUESTA) delete decisiones[clave];
  normalizar(decisiones);
  return { ok: true };
}

export { normalizar as completarDecisiones };
