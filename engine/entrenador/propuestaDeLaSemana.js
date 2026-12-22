// La propuesta de la semana del entrenador principal (v0.84; números y textos en data/propuestaDeLaSemana.js): qué haría con cada alumno y a qué
// competencias iría, según su propio ojo (miradaDeAlumnos.js) y lo que le entra en el tiempo y la plata de la semana. Con pocos cursos, poca práctica o un
// alumno nuevo se equivoca más. Es una función pura del estado (no gasta azar ni guarda nada): quien la usa decide si la toma y la cambia a gusto.

import { PROPUESTA_DE_LA_SEMANA as P, TEXTOS_DE_LA_PROPUESTA, MOTIVOS_AFUERA } from '../../data/propuestaDeLaSemana.js';
import { ACTIVIDADES } from '../../data/actividades.js';
import { ACCIONES, PRESENCIA, ROLES } from '../../data/entrenador.js';
import { CONSEJOS } from '../../data/consejos.js';
import { ENTRENADOR } from '../../data/economia.js';
import { RELACION_PROFE } from '../../data/carrera.js';
import { miradaDelProfe, seguridadDe, variante } from '../carrera/consejos.js';
import { crearPresupuesto, precio } from '../economia/cuenta.js';
import { interpolar } from '../util.js';
import { alumnosDelEntrenador, profeDelEntrenador } from './profeDelUsuario.js';
import { costoDeViaje, seCombinan } from './presencia.js';
import { llenarOraciones } from '../textos.js';
import { loQueVeDelAlumno, competenciasParaAcompanar, variablesDelAlumno } from './miradaDeAlumnos.js';

// Cada cosa que gasta tiempo: la lista de decisiones donde va, las acciones que cuesta y lo que se paga.
const POR_ALUMNO = {
  charla: { lista: 'charlas', acciones: ACCIONES.charla.costo },
  psicologo: { lista: 'psicologo', acciones: ACCIONES.psicologo.costo, precio: ENTRENADOR.psicologoDeAlumno },
  kinesiologia: { lista: 'kinesiologia', acciones: ACCIONES.kinesiologia.costo, precio: ENTRENADOR.kinesiologiaDeAlumno },
  video: { lista: 'videos', acciones: ACCIONES.video.costo },
  pedido: { lista: 'aceptarPedidos', acciones: 0 },
};

/** Las decisiones que arma la propuesta (el resto de la semana no lo toca). */
export const DECISIONES_DE_LA_PROPUESTA = ['charlas', 'psicologo', 'videos', 'kinesiologia', 'aceptarPedidos', 'presencia', 'plan'];

const cuantas = (x) => (Array.isArray(x) ? x.length : Object.keys(x ?? {}).length);

/** Las acciones que ya comprometió en lo que la propuesta no arma: scouting, redes, negocios, la Selección, la gestión del club y el curso (todas). */
function accionesComprometidas(partida, d) {
  if (d.curso || d.capacitacion) return Infinity;
  const { tecnico = {}, club = {} } = d;
  let total = cuantas(d.scouting) * ACCIONES.scouting.costo + (d.publicar ?? 0) * ACCIONES.publicar.costo
    + (d.reventa ? ENTRENADOR.reventa.acciones : 0) + (d.organizarTmt ? ENTRENADOR.tmtPropio.acciones : 0)
    + (cuantas(tecnico.convocatoria) + cuantas(tecnico.alineacion) + cuantas(tecnico.anotar)) * ACCIONES.convocar.costo + cuantas(tecnico.mirar) * ACCIONES.mirarSeleccionable.costo;
  if (!partida.club) return total;
  total += club.publicar ?? 0;
  if (partida.club.administrador) return total;
  for (const lista of ['contratar', 'despedir', 'venderMejoras', 'renovarMejoras', 'mejorar']) total += cuantas(club[lista]);
  for (const una of ['cuotaFactor', 'turnos', 'venderMesas', 'mesas', 'mesasDeTorneo', 'renovarMesas']) if (club[una]) total += 1;
  return total;
}

/** Cuánto ruido tiene su ojo con un alumno: los cursos que hizo y las semanas que lo entrena. */
const factorDeSuOjo = (entrenador, alumno) => P.ruidoPorCurso[entrenador.formacion.nivel] * interpolar(P.ruidoPorSemanasConElAlumno, alumno.alumnoDe?.semanas ?? 0);

const certezaDe = (seguridad) => P.certezas.find((c) => seguridad <= c.hasta);

/** Qué tan bien lee a su grupo en general: { seguridad, certeza, texto }. */
function comoEsSuOjo(mundo, entrenador, profe, alumnos) {
  const total = alumnos.reduce((s, a) => s + seguridadDe(miradaDelProfe({ mundo, profe, jugador: a, relacion: a.relacionProfe ?? RELACION_PROFE.inicial, factor: factorDeSuOjo(entrenador, a) }).ruidoMaximo('general')), 0);
  const seguridad = alumnos.length ? total / alumnos.length : 0;
  const certeza = certezaDe(seguridad).clave;
  return { seguridad, certeza, texto: P.ojo[certeza] };
}

/** Lo que haría sin mirar el tiempo ni la plata, de más a menos urgente. */
function candidatos({ mundo, entrenador, club }, profe, alumnos) {
  const U = CONSEJOS.umbrales;
  const planes = profe.plan?.porAlumno ?? {};
  const todos = alumnos.flatMap((a) => loQueVeDelAlumno(a, { mundo, profe, relacion: a.relacionProfe ?? RELACION_PROFE.inicial, factor: factorDeSuOjo(entrenador, a), plan: planes[a.id] ?? [] })
    // El kinesiólogo del club propio ya atiende a los lesionados; a quien ve muy estresado lo deriva.
    .filter((c) => !(c.que.tipo === 'kinesiologia' && club?.kinesiologo))
    .map((c) => (c.tema === 'estres' && c.visto >= U.estresMuyAlto && a.edad >= U.edadPsicologo ? { ...c, tema: 'estresMucho', que: { ...c.que, tipo: 'psicologo' } } : c)));
  for (const torneo of competenciasParaAcompanar(mundo, alumnos)) {
    todos.push({ tema: 'acompanar', alumnoId: null, que: { tipo: 'presencia', clave: torneo.clave }, torneo, ruido: 0, visto: -torneo.viajes, vars: { torneo: torneo.nombre }, base: `${profe.id}|${mundo.anio}|${mundo.semana}|${torneo.clave}` });
  }
  return todos.sort((a, b) => P.prioridad[b.tema] - P.prioridad[a.tema] || b.visto - a.visto);
}

/** Con quién miraría un video si le sobra tiempo: los de menos relación con él que no tienen ya uno. */
function videosDeMas(mundo, profe, alumnos, conVideo) {
  return alumnos.filter((a) => a.edad >= ACTIVIDADES.analisisVideo.edadMinima && !conVideo.includes(a.id))
    .sort((a, b) => (a.relacionProfe ?? RELACION_PROFE.inicial) - (b.relacionProfe ?? RELACION_PROFE.inicial))
    .slice(0, P.videosDeMas)
    .map((a) => ({ tema: 'videoDeMas', alumnoId: a.id, que: { tipo: 'video', alumnoId: a.id }, ruido: 0, vars: variablesDelAlumno(a), base: `${profe.id}|${a.id}|${mundo.anio}|${mundo.semana}` }));
}

/** Una cosa de la propuesta como se lee: { tema, alumnoId, titulo, texto, seguridad, certeza, acciones, costo, que }. */
function redactar({ tema, alumnoId, que, ruido, vars, base }, { acciones, costo }) {
  const t = TEXTOS_DE_LA_PROPUESTA[tema];
  const seguridad = ruido ? seguridadDe(ruido) : 1;
  return { tema, alumnoId, titulo: llenarOraciones(t.titulo, vars), texto: llenarOraciones(variante(t.textos, `${base}|${tema}`), vars), seguridad: Math.round(seguridad * 100) / 100, certeza: certezaDe(seguridad), acciones, costo, que };
}

/**
 * La semana que propone su propio ojo, o null si no es principal de un club.
 * @param {object} [decisiones] lo ya decidido esta semana: lo que la propuesta no arma (scouting, negocios, club, Selección, curso) le reserva tiempo
 * @returns {{ ojo, tiempo: { total, comprometidas, usadas }, gasto: number, cosas: Array, quedoAfuera: Array, decisiones: object }|null} `quedoAfuera`: lo
 *   que haría y no entra, con su `motivo`; `decisiones`: las de DECISIONES_DE_LA_PROPUESTA, listas para la semana
 */
export function propuestaDeLaSemana(partida, decisiones = {}) {
  const { mundo, entrenador, economia, etapa } = partida;
  const profe = etapa === 'entrenador' && entrenador.rol === 'principal' ? profeDelEntrenador(mundo, entrenador) : null;
  if (!profe) return null;
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const total = ROLES.principal.accionesPorSemana;
  const comprometidas = Math.min(total, accionesComprometidas(partida, decisiones));
  const caja = crearPresupuesto(economia);
  const actual = decisiones.plan ?? profe.plan;
  const armadas = { charlas: [], psicologo: [], videos: [], kinesiologia: [], aceptarPedidos: [], presencia: [], plan: { grupo: actual?.grupo ?? null, porAlumno: { ...actual?.porAlumno } } };
  const cosas = [];
  const quedoAfuera = [];
  const torneos = [];
  const porAlumno = {};
  let usadas = 0;
  let gasto = 0;

  /** Por qué no entra (null si entra, y ya queda pagada). */
  const noEntra = ({ alumnoId, torneo }, { acciones, costo }) => {
    const lejos = torneo && torneos.find((otro) => !seCombinan(torneo, otro));
    if (lejos) return llenarOraciones(MOTIVOS_AFUERA.otraProvincia, { otra: lejos.nombre });
    if (acciones && alumnoId && (porAlumno[alumnoId] ?? 0) >= P.maximoPorAlumno) return MOTIVOS_AFUERA.yaTiene;
    if (comprometidas + usadas + acciones > total) return MOTIVOS_AFUERA.sinTiempo;
    return caja.pedir(costo) ? null : MOTIVOS_AFUERA.sinPlata;
  };
  const loQueCuesta = ({ que, torneo }) => {
    if (torneo) return { acciones: PRESENCIA.acciones, costo: costoDeViaje(economia, torneo) };
    const datos = POR_ALUMNO[que.tipo];
    return { acciones: datos?.acciones ?? 0, costo: datos?.precio ? precio(economia, datos.precio) : 0 };
  };
  const intentar = (candidato) => {
    const { que, alumnoId, torneo } = candidato;
    const cuesta = loQueCuesta(candidato);
    const motivo = noEntra(candidato, cuesta);
    if (motivo) { quedoAfuera.push({ ...redactar(candidato, cuesta), motivo }); return motivo; }
    usadas += cuesta.acciones;
    gasto += cuesta.costo;
    if (alumnoId && cuesta.acciones) porAlumno[alumnoId] = (porAlumno[alumnoId] ?? 0) + 1;
    if (torneo) { torneos.push(torneo); armadas.presencia.push(torneo.clave); }
    else if (que.tipo !== 'plan') armadas[POR_ALUMNO[que.tipo].lista].push(alumnoId);
    else if (que.ejercicios) armadas.plan.porAlumno[alumnoId] = [...que.ejercicios];
    else delete armadas.plan.porAlumno[alumnoId];
    cosas.push(redactar(candidato, cuesta));
    return null;
  };
  for (const candidato of candidatos(partida, profe, alumnos)) {
    // Si no le alcanza para el psicólogo, al menos una charla.
    if (intentar(candidato) === MOTIVOS_AFUERA.sinPlata && candidato.que.tipo === 'psicologo') intentar({ ...candidato, tema: 'estres', que: { ...candidato.que, tipo: 'charla' } });
  }
  for (const candidato of videosDeMas(mundo, profe, alumnos, armadas.videos)) {
    const cuesta = loQueCuesta(candidato);
    if (comprometidas + usadas + cuesta.acciones <= total) intentar(candidato);
  }
  return { ojo: comoEsSuOjo(mundo, entrenador, profe, alumnos), tiempo: { total, comprometidas, usadas }, gasto, cosas, quedoAfuera, decisiones: armadas };
}
