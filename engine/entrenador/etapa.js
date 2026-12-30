// La etapa entrenador (v0.26): lo que se arrastra de la etapa de jugador, el arranque como ayudante, el pase a principal y
// el enfoque del entrenador. Estado en partida.entrenador:
//   { nombre, sexo, clubId, profeId, rol: null | 'ayudante' | 'principal', desde: { anio, semana }, semanasEnElRol,
//     practica (franjas), estiloQueForma, especialidad, lecturaTactica, conoceLaCabeza, formacion, prestigio,
//     alumnosFormados, formados: [ids], titulosDeAlumnos, informes, roles: [{ rol, clubId, anio }], contactos, nivelComoJugador,
//     tecnico, cargosDeTecnico, medallasDeSeleccion (v0.34), atributos (v0.162; ver atributosDelEntrenador.js), pasado? }
// Se empieza sin club hasta aceptar la propuesta del club donde jugaba (siempre hay una) u otra, y de ayudante.

import { PRESTIGIO, ROLES } from '../../data/entrenador.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { nivelGeneral } from '../jugador.js';
import { reputacionEn } from '../reputacion.js';
import { distanciaKm } from '../../data/geografia.js';
import { rivalesFijos } from '../carrera/rivales.js';
import { crearFormacion } from './cursos.js';
import { arrancarAtributos } from './atributosDelEntrenador.js';
import { crearMedallasDeSeleccion } from './seleccionTecnica.js';
import { conocerAlPrincipal } from './relacionConElPrincipal.js';
import { entrarComoAyudante, pasarAPrincipal, asignarAlumnosAlAyudante, chicosParaUnAyudante, quitarDelClub, sincronizarProfe } from './profeDelUsuario.js';

/**
 * Lo que se arrastra a la etapa entrenador (Diseño > Pase a entrenador): reputación, contactos y lo aprendido jugando.
 * Un ex defensor forma mejor defensores; quien tuvo nervios o se quemó maneja mejor la cabeza de sus alumnos. La formación y
 * la práctica (clases dadas) son las de la etapa de jugador.
 */
export function crearEntrenador(partida) {
  const { usuario } = partida;
  const promedio = (categoria) => {
    const claves = Object.keys(ATRIBUTOS).filter((k) => ATRIBUTOS[k].categoria === categoria);
    return claves.reduce((s, k) => s + usuario.atributos[k], 0) / claves.length;
  };
  const porEspecialidad = {
    tecnica: promedio('tecnico'), fisico: promedio('fisico'), cabeza: promedio('mental'), tactica: usuario.atributos.lecturaTactica,
  };
  const ajustados = Object.values(usuario.cruces ?? {}).reduce((s, c) => s + c.ajustados, 0);
  const partidos = Math.max(1, usuario.historial.partidosJugados);
  const entrenador = {
    nombre: usuario.nombre, sexo: usuario.sexo,
    clubId: null, profeId: null, rol: null, desde: null, semanasEnElRol: 0,
    practica: usuario.experienciaEntrenador ?? 0, practicaInicial: usuario.experienciaEntrenador ?? 0,
    estiloQueForma: usuario.estilo,
    especialidad: Object.entries(porEspecialidad).sort((a, b) => b[1] - a[1])[0][0],
    lecturaTactica: usuario.atributos.lecturaTactica,
    // 0 a 1: cuánto vivió la presión (partidos ajustados, veces que se quemó).
    conoceLaCabeza: Math.min(1, ajustados / partidos + (usuario.historial.vecesQuemado ?? 0) * 0.2),
    formacion: usuario.formacion ?? crearFormacion(),
    prestigio: reputacionEn(usuario, 'local') * PRESTIGIO.inicial.porReputacionDeJugador + reputacionEn(usuario, 'nacional') * PRESTIGIO.inicial.porReputacionDeJugador * 0.7,
    alumnosFormados: 0, formados: [],
    titulosDeAlumnos: { superSeries: 0, grandSlam: 0, tmt: 0, interescuelas: 0, ligaEquipos: 0, copaClubes: 0 },
    informes: {}, // scouting: por id de chico y de seleccionable (ver engine/entrenador/scouting.js)
    tecnico: null, // la categoría de la Selección que dirige (v0.34; ver engine/entrenador/seleccionTecnica.js)
    cargosDeTecnico: [], medallasDeSeleccion: crearMedallasDeSeleccion(), historialDeAlumnos: {},
    roles: [], // { rol, clubId, anio, semana } cada vez que cambia
    contactos: { clubes: [...(usuario.historial.clubes ?? [])], rivales: rivalesFijos(usuario).map((r) => r.id) },
    nivelComoJugador: nivelGeneral(usuario),
  };
  entrenador.atributos = arrancarAtributos(usuario, entrenador);
  return entrenador;
}

/**
 * Las propuestas con que empieza: siempre la del club donde jugaba (de ayudante); si ese club no tiene chicos para darle, la del más cercano que sí (v0.140.0), y, si tiene
 * reputación, alguna de otro club.
 * @returns {Array<{ clubId, rol: 'ayudante', fija?: boolean, conChicos?: boolean }>}
 */
export function propuestasIniciales(partida) {
  const { mundo, usuario, azar } = partida;
  const propio = partida.carrera.cierre?.clubId ?? usuario.clubId;
  const ofertas = [{ clubId: propio, rol: 'ayudante', fija: true }];
  const cercanos = mundo.clubes.filter((c) => c.id !== propio && !c.cerrado).sort((a, b) => distanciaKm(usuario.zona, a.zona) - distanciaKm(usuario.zona, b.zona));
  const alcanzan = (clubId) => chicosParaUnAyudante(mundo, clubId).length >= ROLES.ayudante.cupo;
  const conChicos = alcanzan(propio) ? null : cercanos.find((c) => alcanzan(c.id));
  if (conChicos) ofertas.push({ clubId: conChicos.id, rol: 'ayudante', conChicos: true });
  const chance = Math.min(0.6, partida.entrenador.prestigio * 0.02);
  if (azar.chance(chance)) {
    const otro = azar.elegir(cercanos.slice(0, 5));
    if (otro !== conChicos) ofertas.push({ clubId: otro.id, rol: 'ayudante' });
  }
  return ofertas;
}

/** Acepta una propuesta de ayudante (la del club propio o de otro) y se suma al club con sus alumnos. */
export function iniciarComoAyudante(partida, clubId) {
  const { mundo, azar, entrenador } = partida;
  const club = mundo.clubes.find((c) => c.id === clubId);
  if (!club) throw new Error(`Club desconocido: ${clubId}`);
  if (entrenador.clubId) quitarDelClub(mundo, azar, entrenador);
  entrarComoAyudante(mundo, azar, entrenador, club);
  entrenador.desde = { anio: mundo.anio, semana: mundo.semana };
  entrenador.semanasEnElRol = 0;
  entrenador.roles.push({ rol: 'ayudante', clubId, anio: mundo.anio, semana: mundo.semana });
  if (!entrenador.contactos.clubes.includes(clubId)) entrenador.contactos.clubes.push(clubId);
  asignarAlumnosAlAyudante(mundo, azar, entrenador);
  conocerAlPrincipal(partida, club);
  partida.ofertasPendientes.entrenador = [];
}

/** Acepta una propuesta de principal de un club: reemplaza a uno de sus profes y se queda con su grupo. */
export function iniciarComoPrincipal(partida, clubId) {
  const { mundo, azar, entrenador } = partida;
  const club = mundo.clubes.find((c) => c.id === clubId);
  if (!club) throw new Error(`Club desconocido: ${clubId}`);
  pasarAPrincipal(mundo, azar, entrenador, club);
  entrenador.desde = { anio: mundo.anio, semana: mundo.semana };
  entrenador.semanasEnElRol = 0;
  entrenador.roles.push({ rol: 'principal', clubId, anio: mundo.anio, semana: mundo.semana });
  if (!entrenador.contactos.clubes.includes(clubId)) entrenador.contactos.clubes.push(clubId);
  partida.ofertasPendientes.entrenador = [];
}

/**
 * Cambia el enfoque: el estilo que forma y la especialidad. Solo el principal elige (el ayudante sigue al del club). Lo
 * cambiado se nota en las sesiones de la semana siguiente.
 */
export function cambiarEnfoque(partida, { estilo, especialidad }) {
  const { mundo, entrenador } = partida;
  if (entrenador.rol !== 'principal') throw new Error('Solo el entrenador principal elige el enfoque');
  if (estilo) entrenador.estiloQueForma = estilo;
  if (especialidad) entrenador.especialidad = especialidad;
  sincronizarProfe(mundo, entrenador);
}

/**
 * Acepta una propuesta pendiente de la etapa entrenador (la de ayudante del arranque, o la de principal de la escalera).
 * @param {string} clubId
 */
export function aceptarPropuesta(partida, clubId) {
  const propuesta = partida.ofertasPendientes.entrenador.find((o) => o.clubId === clubId);
  if (!propuesta) throw new Error(`No hay propuesta de ${clubId}`);
  if (propuesta.rol === 'principal') iniciarComoPrincipal(partida, clubId);
  else iniciarComoAyudante(partida, clubId);
}

/** Rechaza las propuestas de principal (las del arranque no se pueden rechazar todas: si no acepta, sigue sin club). */
export function rechazarPropuestas(partida) {
  partida.ofertasPendientes.entrenador = partida.entrenador.rol ? [] : partida.ofertasPendientes.entrenador;
}
