// Lo que comparten las vistas del entrenador (v0.46): una vista lee la partida y devuelve datos simples (números, textos y
// listas), sin tocar el DOM ni cambiar nada de la partida. Así se prueba en Node y la pantalla solo dibuja.

import { MESES, AVISOS_DE_ALUMNOS, DIAS_DE_LA_SEMANA } from '../../data/interfaz.js';
import { cantidad, pesos } from '../formato.js';
import { ACTIVIDADES, HOBBIES } from '../../data/actividades.js';
import { ANIO_DEL_CALENDARIO } from '../../data/calendario.js';
import { ZONAS_LESION } from '../../data/lesiones.js';
import { CATEGORIAS, categoriaPropia } from '../../data/categorias.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { TEXTOS_DEL_AJUSTE } from '../../data/planesDelEntrenador.js';
import { explicarPlan } from '../../engine/entrenador/ajusteDelPlan.js';
import { nivelGeneral, viveAfuera } from '../../engine/jugador.js';
import { centroDe } from '../../engine/club/altoRendimiento.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { alumnosDelEntrenador, cupoDeAlumnos } from '../../engine/entrenador/profeDelUsuario.js';

/** "Camila Ríos" → { nombre: 'Camila', apellido: 'Ríos' } (el apellido es la última palabra). */
export function partirNombre(completo) {
  const partes = completo.trim().split(/\s+/);
  const apellido = partes.length > 1 ? partes.pop() : '';
  return { nombre: partes.join(' '), apellido };
}

export const redondear = (n) => Math.round(n);

/** Un atributo como se ve en las barras: el número que se muestra y cuánto le falta para el siguiente (0 a 1; al completarse cambia el número y vuelve a 0). */
export function conProgreso(n) {
  const valor = redondear(n);
  return { valor, progreso: Math.floor((n + 0.5 - valor) * 1000) / 1000 };
}

/**
 * El nombre de lo que hay en una franja.
 * @param {{ tipo: string, hobby?: string }} actividad
 * @param {boolean} [enElCentro] si esa semana entrena en Mirandela: ahí los turnos son del centro y no de un club
 */
export function nombreDeLaActividad({ tipo, hobby }, enElCentro = false) {
  if (tipo === 'hobby') return HOBBIES[hobby]?.nombre ?? 'Hobby';
  const actividad = ACTIVIDADES[tipo];
  return (enElCentro && actividad?.nombreEnElCentro) || (actividad?.nombre ?? tipo);
}

/** Pesos como se ven en las pantallas: "$ 85.000" y, los negativos, "-$ 85.000". */
export const pesosEnPantalla = pesos;

/** El día de la semana de un evento del calendario (su fecha es 'MM-DD'). El juego repite todos los años el calendario real de ese año, así que el día es el de ahí. */
export const diaDelEvento = (evento) => {
  const [mes, dia] = evento.fecha.split('-').map(Number);
  return DIAS_DE_LA_SEMANA[new Date(Date.UTC(ANIO_DEL_CALENDARIO, mes - 1, dia)).getUTCDay()];
};

/** Semana y mes de la partida: { texto: 'Semana 12 · Marzo 2027', corto: 'S12 · MAR 2027' }. */
export function fechaDeLaSemana(mundo) {
  const mes = MESES[Math.min(11, Math.floor(((mundo.semana - 1) * 12) / 52))];
  return { semana: mundo.semana, anio: mundo.anio, texto: `Semana ${mundo.semana} · ${mes} ${mundo.anio}`, corto: `S${mundo.semana} · ${mes.slice(0, 3).toUpperCase()} ${mundo.anio}` };
}

/** Lo que falta para una fecha, dicho en una frase: 'esta semana', 'la semana que viene' o 'en 4 semanas'. */
export const cuandoEs = (semanas) => (semanas <= 0 ? 'esta semana' : semanas === 1 ? 'la semana que viene' : `en ${cantidad(semanas, 'semana')}`);

export const enMayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

export const categoriaDelAlumno = (alumno) => CATEGORIAS[categoriaPropia('menores', alumno.edad)]?.nombre ?? 'Libre';

export function lesionDelAlumno(alumno) {
  const l = alumno.estado.lesion;
  return l ? { zona: ZONAS_LESION[l.zona]?.nombre ?? 'Lesión', gravedad: l.gravedad, semanasRestantes: l.semanasRestantes } : null;
}

export const nombreDelEjercicio = (clave) => EJERCICIOS[clave]?.nombre ?? clave;

/**
 * Lo que necesita un alumno, ordenado de lo más urgente a lo menos: lesión, estrés, un pedido sin responder.
 * @returns {Array<{ tipo: 'lesion'|'estres'|'animo'|'pedido', urgente: boolean, texto: string }>}
 */
export function avisosDelAlumno(alumno, aceptado = false) {
  const avisos = [];
  const lesion = lesionDelAlumno(alumno);
  if (lesion) avisos.push({ tipo: 'lesion', urgente: true, texto: `Lesionado · ${lesion.zona.toLowerCase()} ${lesion.gravedad}` });
  const { estres, animo } = alumno.estado;
  if (estres >= AVISOS_DE_ALUMNOS.estresAlto) avisos.push({ tipo: 'estres', urgente: estres >= AVISOS_DE_ALUMNOS.estresUrgente, texto: 'Estrés alto' });
  else if (animo <= AVISOS_DE_ALUMNOS.animoBajo) avisos.push({ tipo: 'animo', urgente: false, texto: 'Ánimo bajo' });
  if (alumno.pedidoAlProfe && !aceptado) avisos.push({ tipo: 'pedido', urgente: false, texto: 'Pidió un ejercicio' });
  return avisos;
}

/** Los datos de un alumno que se repiten en el plantel, el inicio y la ficha. */
export function resumenDelAlumno(alumno, decisiones = {}) {
  const { nombre, apellido } = partirNombre(alumno.nombre);
  const aceptado = decisiones.aceptarPedidos?.includes(alumno.id) ?? false;
  return {
    id: alumno.id, nombre, apellido, completo: alumno.nombre, sexo: alumno.sexo, edad: alumno.edad, categoria: categoriaDelAlumno(alumno),
    nivel: redondear(nivelGeneral(alumno)), estres: redondear(alumno.estado.estres), animo: redondear(alumno.estado.animo),
    relacion: redondear(alumno.relacionProfe ?? 0), viveEnEuropa: viveAfuera(alumno), avisos: avisosDelAlumno(alumno, aceptado),
  };
}

/** Los alumnos con su resumen, primero los que necesitan algo (más urgentes antes) y después por nivel. */
export function alumnosOrdenados(partida, decisiones = {}) {
  const enElCentro = new Set(centroDe(partida)?.alumnos.map((a) => a.id));
  const resumenes = alumnosDelEntrenador(partida.mundo, partida.entrenador).map((a) => ({ ...resumenDelAlumno(a, decisiones), enAltoRendimiento: enElCentro.has(a.id) }));
  const peso = (r) => (r.avisos.some((a) => a.urgente) ? 2 : r.avisos.length ? 1 : 0);
  return resumenes.sort((a, b) => peso(b) - peso(a) || b.nivel - a.nivel || a.completo.localeCompare(b.completo));
}

const EN_QUE = {
  vacaciones: 'Las vacaciones', pasantia: 'La pasantía', estudio: 'La facultad', trabajo: 'Tu otro trabajo',
  club: 'La gestión del club', seleccion: 'La Selección', curso: 'El curso', presencia: 'Acompañar a tus alumnos', charlas: 'Charlas', psicologo: 'Psicólogo', kinesiologia: 'Kinesiología',
  publicar: 'Redes', videos: 'Videos', scouting: 'Ir a ver chicos', giras: 'Giras', beca: 'Beca', reventa: 'Vender material', organizarTmt: 'Organizar un TMT',
};

/** Las acciones de la semana: cuántas tiene el rol, cuántas gasta lo decidido (y en qué), cuántas quedan y cuántas pidió de más. */
export function accionesDeLaSemana(partida, decisiones = {}) {
  const tiempo = tiempoDeLaSemana(partida, decisiones);
  return { ...tiempo, detalle: tiempo.detalle.map((x) => ({ ...x, texto: EN_QUE[x.clave] })) };
}

export const cupo = (partida) => cupoDeAlumnos(partida.entrenador);

// --- El plan del time-out: lo elegido esta semana gana sobre el plan general y este sobre el guardado en el alumno ---

export const PLAN_A_CRITERIO = 'auto';
/** Las opciones del selector: "A criterio del alumno" y los planes tácticos del motor. */
export const opcionesDePlan = () => [{ clave: PLAN_A_CRITERIO, nombre: 'A criterio del alumno' }, ...Object.entries(PLANES_TACTICOS).map(([clave, p]) => ({ clave, nombre: p.nombre }))];
/** Las mismas para un alumno, con si cada plan le va (`leVa`) y por qué (`texto`), por cómo juega él. */
export const planesParaElAlumno = (alumno) => opcionesDePlan().map((o) => ({ ...o, ...(o.clave === PLAN_A_CRITERIO ? { leVa: 'depende', texto: TEXTOS_DEL_AJUSTE.automatico } : explicarPlan(o.clave, alumno)) }));
export const nombreDelPlan = (clave) => PLANES_TACTICOS[clave]?.nombre ?? 'A criterio del alumno';

/** El plan que va a quedar para el alumno (misma prioridad que usa la semana del entrenador) y si es una decisión sin jugar. */
export function planDelAlumno(alumno, decisiones = {}) {
  const elegido = decisiones.planes?.[alumno.id] ?? decisiones.planGeneral;
  const guardado = alumno.planDelEntrenador;
  return {
    inicial: elegido?.inicial ?? guardado?.inicial ?? PLAN_A_CRITERIO,
    siPierde: elegido?.siPierde ?? guardado?.siPierde ?? PLAN_A_CRITERIO,
    pendiente: Boolean(elegido),
    cumple: guardado?.cumple ?? null,
  };
}
