// Las decisiones de la semana del jugador que se arman de a una (v0.49): una franja de la plantilla, el pedido al profe, la inscripción
// a un torneo, el curso y un préstamo. Cada función valida y devuelve `{ ok, motivo? }`; lo que sale mal sale con el motivo escrito.

import { noIrALaConcentracion as avisarQueNoVa } from '../engine/internacional/mirandela.js';
import { ACTIVIDADES, HOBBIES, DIAS, FRANJAS } from '../data/actividades.js';
import { EJERCICIOS, INTENSIDADES } from '../data/ejercicios.js';
import { CLASES_PARTICULARES } from '../data/carrera.js';
import { pedirleAlProfe } from '../engine/carrera/pedidoAlProfe.js';
import { mirarInscripcion } from '../engine/carrera/inscripciones.js';
import { renovarEnEuropa, volverDeEuropa } from '../engine/carrera/contratoEnEuropa.js';
import { selectivosQueVienen, torneosConLaSeleccion } from '../engine/carrera/seleccionDelJugador.js';
import { puedeFaltarAlEquipo } from '../engine/carrera/faltaAlEquipo.js';
import { puedeJugarLesionado } from '../engine/carrera/lesionYEquipo.js';
import { vistaDeInscripciones } from './vistas/jugador.js';
import { ofertaDePrestamo } from './vistas/economia.js';
import { anotadosAfuera, proximosTorneosDeAfuera } from '../engine/carrera/torneosDeAfuera.js';
import { doblesDelTorneo } from '../engine/nacional/torneoAbierto.js';
import { turnosDelUsuario, textoDeTurnos } from '../engine/club/turnos.js';
import { planDelProfe, plantillaDeArranque, repetirPlanDelProfe } from '../engine/carrera/planDelProfe.js';
import { motivoDeNoPoder } from '../engine/carrera/semanaDelCentro.js';
import { motivoPorLaEdad } from '../engine/carrera/vida.js';
import { elegirEstudio, quitarEstudio } from '../engine/carrera/escuela.js';
import { puedeIrDeCampamento } from '../engine/carrera/campamento.js';
import { HOGAR } from '../data/hogar.js';
import { tieneFamilia } from '../engine/carrera/hogar.js';

const NOMBRES_DE_INTENSIDAD = Object.keys(INTENSIDADES);

/**
 * Los ejercicios que se pueden elegir para una actividad que los pide (el club los elige el profe):
 * `fisico` los de físico, `porCuenta` los que se hacen sin compañero y `clase` cualquiera (hasta el máximo de la clase).
 * @returns {{ minimo: number, maximo: number, opciones: Array<{ clave, nombre }> }|null} null si la actividad no pide ejercicios
 */
export function ejerciciosQuePide(tipo, edad = 99) {
  const lista = (filtro) => Object.entries(EJERCICIOS).filter(([clave, e]) => e.edadMinima <= edad && filtro(clave, e)).map(([clave, e]) => ({ clave, nombre: e.nombre }));
  if (tipo === 'fisico') return { minimo: 1, maximo: 1, opciones: lista((clave) => clave.startsWith('fisico')) };
  if (tipo === 'preparador') return { minimo: 1, maximo: 2, opciones: lista((clave) => clave.startsWith('fisico')) };
  if (tipo === 'porCuenta') return { minimo: 1, maximo: 2, opciones: lista((clave, e) => !e.conCompanero && !clave.startsWith('fisico')) };
  if (tipo === 'clase') return { minimo: 1, maximo: CLASES_PARTICULARES.maximoEjercicios, opciones: lista(() => true) };
  return null;
}

/** Una copia de la plantilla de hoy para ir cambiándola sin tocar la del usuario hasta que pase la semana. */
/** La semana toda libre: la que usa el motor cuando todavía no hay plantilla (una partida recién creada). */
const plantillaLibre = () => Object.fromEntries(DIAS.map((dia) => [dia, Object.fromEntries(FRANJAS.map((franja) => [franja, { tipo: 'libre' }]))]));

const copiaDeLaPlantilla = (partida, decisiones) => decisiones.plantilla ?? (decisiones.plantilla = structuredClone(plantillaDeArranque(partida) ?? plantillaLibre()));

/**
 * Pone una actividad en una franja. Las obligaciones (escuela, facultad, trabajo) las pone la ocupación sola; `estudiar`, solo las semanas que le toca (v0.138.0).
 * Las de físico, preparador, por cuenta y clase piden `ejercicios` (ver `catalogo` de la pantalla `plantilla`); el club los elige el profe.
 * @param {{ dia: string, franja: string, actividad: { tipo: string, hobby?: string, intensidad?: string, ejercicios?: string[] } }} p
 */
export function ponerEnFranja(partida, decisiones, { dia, franja, actividad }) {
  if (!DIAS.includes(dia)) return { ok: false, motivo: `Día desconocido: "${dia}". Los que hay: ${DIAS.join(', ')}` };
  if (!FRANJAS.includes(franja)) return { ok: false, motivo: `Franja desconocida: "${franja}". Las que hay: ${FRANJAS.join(', ')}` };
  const tipo = actividad?.tipo;
  // En Mirandela los turnos los pone el centro: solo se cambian las franjas propias (v0.82).
  const delCentro = planDelProfe(partida, decisiones.plantilla)?.delCentro;
  if (delCentro?.includes(`${dia}:${franja}`)) return { ok: false, motivo: 'Esa franja la arma el cuerpo técnico del centro. Las tuyas son las noches, el sábado a la tarde y el domingo' };
  const noSePuede = delCentro && tipo ? motivoDeNoPoder(partida.usuario, actividad) : null;
  if (noSePuede) return { ok: false, motivo: noSePuede };
  if (tipo === 'estudiar') return elegirEstudio(partida, decisiones, { dia, franja });
  if (tipo === 'campamento') return { ok: false, motivo: 'El campamento ocupa la semana entera: se pide con el mensaje `campamento`' };
  if (tipo === 'hobby') {
    if (!HOBBIES[actividad.hobby]) return { ok: false, motivo: `Hobby desconocido: "${actividad.hobby}". Los que hay: ${Object.keys(HOBBIES).join(', ')}` };
  } else if (!ACTIVIDADES[tipo] || ACTIVIDADES[tipo].tipo === 'obligacion') {
    return { ok: false, motivo: `Esa actividad no se puede poner a mano: "${tipo}"` };
  } else if (tipo === 'clase' && !partida.profesDeClases.includes('propio')) {
    return { ok: false, motivo: 'Primero tenés que pedirle clases a tu profe' };
  }
  if (tipo === 'familia' && !tieneFamilia(partida)) return { ok: false, motivo: HOGAR.textos.sinFamilia };
  const porLaEdad = motivoPorLaEdad(partida.usuario, actividad);
  if (porLaEdad) return { ok: false, motivo: porLaEdad };
  if (actividad.intensidad && !NOMBRES_DE_INTENSIDAD.includes(actividad.intensidad)) return { ok: false, motivo: `Intensidad desconocida: "${actividad.intensidad}". Las que hay: ${NOMBRES_DE_INTENSIDAD.join(', ')}` };
  const pide = ejerciciosQuePide(tipo, partida.usuario.edad);
  let elegidos = null;
  if (pide) {
    elegidos = [...new Set(actividad.ejercicios ?? [])];
    const validos = new Set(pide.opciones.map((o) => o.clave));
    const malos = elegidos.filter((c) => !validos.has(c));
    if (malos.length) return { ok: false, motivo: `Ejercicios que no sirven para esta actividad: ${malos.join(', ')}. Los que hay: ${[...validos].join(', ')}` };
    if (elegidos.length < pide.minimo || elegidos.length > pide.maximo) return { ok: false, motivo: `Elegí entre ${pide.minimo} y ${pide.maximo} ejercicios` };
  }
  const turnos = tipo === 'club' ? turnosDelUsuario(partida.mundo, partida.usuario) : null;
  if (turnos && !turnos.some((t) => t.dia === dia && t.franja === franja)) return { ok: false, motivo: `Tu club no entrena ese día y esa franja. Sus turnos: ${textoDeTurnos(turnos)}` };
  quitarEstudio(decisiones, { dia, franja }); // si ahí había elegido estudiar, ahora hace esto
  const plantilla = copiaDeLaPlantilla(partida, decisiones);
  const intensidad = actividad.intensidad ?? 'normal';
  if (tipo === 'hobby') plantilla[dia][franja] = { tipo, hobby: actividad.hobby };
  else if (tipo === 'club') plantilla[dia][franja] = { tipo, intensidad };
  else if (tipo === 'clase') plantilla[dia][franja] = { tipo, profeId: null, ejercicios: elegidos, ...(actividad.intensidad ? { intensidad } : {}) };
  else if (pide) plantilla[dia][franja] = { tipo, ejercicios: elegidos, intensidad };
  else plantilla[dia][franja] = { tipo };
  return { ok: true };
}

/** Usa para esta semana la plantilla que arma el profe (v0.81): reemplaza lo que había puesto, salvo sus compromisos, y después se puede tocar con `poner`. */
export function usarPlanDelProfe(partida, decisiones) {
  const plan = planDelProfe(partida, decisiones.plantilla);
  if (!plan) return { ok: false, motivo: 'No hay profe que te arme la semana: tu club no tiene' };
  if (plan.delCentro) return { ok: false, motivo: 'En el centro la semana ya la arma el cuerpo técnico' };
  Object.assign(decisiones, { plantilla: plan.plantilla, modoDelPlan: plan.modo });
  return { ok: true };
}

/** Que el profe arme todas las semanas (`activar: true`) o volver a armarlas a mano (`false`): vale desde esta semana, sin lo que se haya cambiado. */
export function repetirElPlan(partida, decisiones, { activar }) {
  if (typeof activar !== 'boolean') return { ok: false, motivo: '"activar" tiene que ser true o false' };
  const r = repetirPlanDelProfe(partida, activar);
  if (r.ok) dejarLaPlantillaComoEstaba(partida, decisiones);
  return r;
}

/** Descarta lo cambiado en la plantilla de esta semana: vuelve a la que ya tenía. */
export function dejarLaPlantillaComoEstaba(partida, decisiones) {
  delete decisiones.plantilla;
  delete decisiones.modoDelPlan;
  delete decisiones.estudio;
  return { ok: true };
}

/** Le pide un ejercicio al profe (o `null` para dejar de pedir). */
export const pedirEjercicio = (partida, decisiones, { ejercicio }) => pedirleAlProfe(partida, decisiones, ejercicio);

/**
 * Se anota a un torneo (o se desanota con `anotado: false`). En la Súper Serie Todo Competidor juega siempre su división: las `categorias` (la de Damas)
 * son aparte y pueden faltar.
 * @param {{ clave: string, anotado?: boolean, categorias?: string[], subirDeDivision?: boolean, dobles?: boolean }} p `dobles` (v0.85.0): también el dobles, en los torneos abiertos que lo
 *   tienen; juega con su pareja elegida (v0.88.0) o, si no tiene, con la que le arma el torneo entre los anotados
 */
export function inscribirse(partida, decisiones, { clave, anotado = true, categorias = [], subirDeDivision = false, dobles = false }) {
  const torneo = vistaDeInscripciones(partida, decisiones).torneos.find((t) => t.clave === clave);
  if (!torneo) return { ok: false, motivo: `No hay un torneo "${clave}" esta semana` };
  const inscripciones = { ...(decisiones.inscripciones ?? {}) };
  const llave = torneo.tipo;
  if (!anotado) {
    if (torneo.inscripto) delete inscripciones[llave];
    decisiones.inscripciones = inscripciones;
    if (!puedeFaltarAlEquipo(partida, decisiones).ok) delete decisiones.faltaAlEquipo; // sin torneo, juega con su equipo
    return { ok: true };
  }
  // La plata se mira al final, con las categorías elegidas: de ellas depende lo que cuesta el Abierto de la República.
  if (torneo.motivo && torneo.alcanza) return { ok: false, motivo: torneo.motivo };
  if (torneo.tipo === 'tmt') {
    const permitidas = new Set(torneo.categorias.map((c) => c.clave));
    const malas = categorias.filter((c) => !permitidas.has(c));
    if (malas.length) return { ok: false, motivo: `Divisiones que no podés jugar acá: ${malas.join(', ')}. Las que hay: ${[...permitidas].join(', ') || 'ninguna (el juez te asigna la división en tu primer torneo)'}` };
    if (categorias.length > 2) return { ok: false, motivo: 'Como máximo 2 divisiones por torneo' };
    inscripciones.tmt = { torneoId: torneo.torneoId };
    if (categorias.length) inscripciones.tmt.divisiones = categorias;
  } else if (torneo.tipo === 'grandSlam' || torneo.tipo === 'interescuelas') {
    inscripciones[llave] = true;
  } else {
    const permitidas = new Set(torneo.categorias.map((c) => c.clave));
    const malas = categorias.filter((c) => !permitidas.has(c));
    if (malas.length) return { ok: false, motivo: `Categorías que no podés jugar acá: ${malas.join(', ')}. Las que hay: ${[...permitidas].join(', ')}` };
    if (!categorias.length && torneo.tipo !== 'superSerieTC') return { ok: false, motivo: 'Elegí al menos una categoría' };
    if (torneo.maximo && categorias.length > torneo.maximo) return { ok: false, motivo: `Como máximo ${torneo.maximo} categorías` };
    if (dobles) {
      const opcion = torneo.dobles && doblesDelTorneo(partida.usuario, partida.mundo.semana, torneo.tipo, categorias);
      if (!opcion?.clave) return { ok: false, motivo: opcion?.motivo ?? 'Este torneo no tiene dobles' };
    }
    inscripciones[llave] = torneo.tipo === 'superSerieTC' ? { division: true, superior: Boolean(subirDeDivision), categorias } : { categorias, ...(dobles ? { dobles: true } : {}), ...(torneo.sede ? { sede: torneo.sede.clave } : {}) };
  }
  const { motivo } = mirarInscripcion(partida, decisiones, torneo.tipo, inscripciones[llave]);
  if (motivo) return { ok: false, motivo };
  decisiones.inscripciones = inscripciones;
  return { ok: true };
}

/**
 * Se anota a un torneo de afuera de esta semana (o se borra con `anotado: false`). Es uno por semana: anotarse a otro reemplaza al anterior. Se paga solo si
 * entra (v0.89.0).
 */
export function anotarseAfuera(partida, decisiones, { id, anotado = true }) {
  const anotar = (torneos) => { decisiones.inscripciones = { ...decisiones.inscripciones, internacional: { ...decisiones.inscripciones?.internacional, torneos } }; return { ok: true }; };
  if (!anotado) return anotar(anotadosAfuera(decisiones).filter((x) => x !== id));
  const torneo = proximosTorneosDeAfuera(partida, decisiones).find((t) => t.torneo.id === id);
  if (!torneo) return { ok: false, motivo: `No hay un torneo "${id}" en las próximas semanas que puedas jugar por tu edad` };
  return torneo.motivo ? { ok: false, motivo: torneo.motivo } : anotar([id]);
}

/** Le pide a su capitán jugar el dobles en las series de equipos de la semana, o deja de pedirlo (`pedir: false`). Decide él el día de la serie (v0.87.0). */
export function pedirElDobles(partida, decisiones, { pedir = true }) {
  if (typeof pedir !== 'boolean') return { ok: false, motivo: '"pedir" tiene que ser true o false' };
  if (!pedir) { delete decisiones.pideElDobles; return { ok: true }; }
  const { disponible, motivo } = vistaDeInscripciones(partida, decisiones).doblesDeEquipo;
  if (!disponible) return { ok: false, motivo };
  decisiones.pideElDobles = true;
  return { ok: true };
}

/** Avisa que falta a la fecha de su equipo para ir al torneo abierto en que está anotado, o se arrepiente (`faltar: false`) (v0.95.0). */
export function faltarAlEquipo(partida, decisiones, { faltar = true }) {
  if (typeof faltar !== 'boolean') return { ok: false, motivo: '"faltar" tiene que ser true o false' };
  if (!faltar) { delete decisiones.faltaAlEquipo; return { ok: true }; }
  const { ok, motivo } = puedeFaltarAlEquipo(partida, decisiones);
  if (!ok) return { ok, motivo };
  decisiones.faltaAlEquipo = true;
  return { ok: true };
}

/** Elige jugar con su equipo aunque esté lesionado, o se arrepiente (`jugar: false`) (v0.148.0). */
export function jugarLesionado(partida, decisiones, { jugar = true }) {
  if (typeof jugar !== 'boolean') return { ok: false, motivo: '"jugar" tiene que ser true o false' };
  if (!jugar) {
    delete decisiones.juegaLesionado;
    if (!vistaDeInscripciones(partida, decisiones).doblesDeEquipo.disponible) delete decisiones.pideElDobles;
    return { ok: true };
  }
  const { ok, motivo } = puedeJugarLesionado(partida);
  if (!ok) return { ok, motivo };
  decisiones.juegaLesionado = true;
  return { ok: true };
}

/**
 * Avisa que no va esta semana a un selectivo o a un torneo con la Selección, o que al final va (`noVa: false`) (v0.133.0). No toca lo demás que decidió.
 * @param {{ clave: string, noVa?: boolean }} p clave: la del selectivo o la del torneo en la pantalla `seleccion`
 */
export function noIrConLaSeleccion(partida, decisiones, { clave, noVa = true }) {
  if (typeof noVa !== 'boolean') return { ok: false, motivo: '"noVa" tiene que ser true o false' };
  const selectivo = selectivosQueVienen(partida, decisiones).find((s) => s.clave === clave);
  const torneo = torneosConLaSeleccion(partida, decisiones).find((t) => t.clave === clave && t.faltan === 0);
  if ((selectivo ?? torneo)?.noVa == null) return { ok: false, motivo: 'Eso no es algo que juegues esta semana con la Selección' };
  const inscripciones = { ...decisiones.inscripciones };
  if (selectivo) {
    const suyos = selectivosQueVienen(partida, decisiones).filter((s) => (s.clave === clave ? noVa : s.noVa)).map((s) => s.categoria);
    inscripciones.selectivo = suyos.length ? { noVa: suyos } : undefined;
  } else {
    const { noViaja, ...resto } = inscripciones[torneo.circuito] ?? {};
    inscripciones[torneo.circuito] = noVa ? { ...resto, noViaja: true } : resto;
  }
  decisiones.inscripciones = Object.fromEntries(Object.entries(inscripciones).filter(([, valor]) => valor === true || Object.keys(valor ?? {}).length));
  return { ok: true };
}

/**
 * Avisa que no va a la concentración de la Selección, o que al final va (`noVa: false`) (v0.161.0). Cambia dónde pasa la semana, así que la que había armado
 * no queda.
 * @returns {{ ok: boolean, motivo?: string, sePerdio?: Array<{ clave, texto, motivo }> }}
 */
export function noIrALaConcentracion(partida, decisiones, { noVa = true }) {
  if (typeof noVa !== 'boolean') return { ok: false, motivo: '"noVa" tiene que ser true o false' };
  const r = avisarQueNoVa(partida.mundo, partida.usuario, noVa);
  if (!r.ok) return r;
  const sePerdio = decisiones.plantilla ? [{ clave: 'plantilla', texto: 'La semana que habías armado', motivo: noVa ? 'Ya no la pasás en Mirandela' : 'Ahora la pasás en Mirandela' }] : [];
  delete decisiones.plantilla;
  return { ...r, sePerdio };
}

/** Se vuelve de Europa esta semana, antes de que termine su contrato, o se arrepiente (`volver: false`) (v0.134.0). */
export function pedirVolverDeEuropa(partida, decisiones, { volver = true }) {
  if (typeof volver !== 'boolean') return { ok: false, motivo: '"volver" tiene que ser true o false' };
  return volverDeEuropa(partida, decisiones, volver);
}

/** Renueva una temporada más con su equipo de Europa, que se lo ofreció, o se arrepiente (`renovar: false`) (v0.135.0). */
export function pedirRenovarEnEuropa(partida, decisiones, { renovar = true }) {
  if (typeof renovar !== 'boolean') return { ok: false, motivo: '"renovar" tiene que ser true o false' };
  return renovarEnEuropa(partida, decisiones, renovar);
}

/** Pide un préstamo antes de jugar la semana (o lo saca con `monto: 0`). */
export function pedirPrestamoDeLaSemana(partida, decisiones, { origen, monto }) {
  if (!monto) { delete decisiones.prestamo; return { ok: true }; }
  if (!['familia', 'banco'].includes(origen)) return { ok: false, motivo: 'El origen del préstamo es "familia" o "banco"' };
  const { maximo, texto, motivo } = ofertaDePrestamo(partida, origen);
  if (motivo) return { ok: false, motivo };
  if (!(monto > 0) || monto > maximo) return { ok: false, motivo: `Lo máximo que te prestan es ${texto}` };
  decisiones.prestamo = { origen, monto: Math.round(monto) };
  return { ok: true };
}

/** Elige un campamento para esta semana (`tipo: null` lo saca). Ocupa la semana entera y no deja jugar torneos individuales. */
export function elegirCampamento(partida, decisiones, { tipo }) {
  if (!tipo) { delete decisiones.campamento; return { ok: true }; }
  const r = puedeIrDeCampamento(partida, tipo);
  if (!r.ok) return r;
  decisiones.campamento = tipo;
  return { ok: true };
}
