// La partida del usuario (v0.25): se crea con uno de los tres arranques (de chico, de adolescente o de grande), en la
// zona que elige o que se sortea y en el club más cercano. Acá están también las decisiones de la carrera que no son
// de la semana: pedir el pase, aceptar una oferta de club, elegir la ocupación, acordar clases particulares, pasar del
// TMT a FeTeMBA, pedir la recategorización y terminar la etapa de jugador (retirarse, una lesión que termina la carrera
// o aceptar una oferta para entrenar). La semana se juega con jugarSemana (engine/carrera/semanaDelUsuario.js).
//
// Partida: { version, semilla, azar, mundo, usuario, carrera, etapa: 'jugador' | 'entrenador', entrenador,
//   ofertasPendientes: { clubes: [], entrenador: [] }, profesDeClases: [ids], ultimaSemana }
// El azar es el generador vivo; para guardar se usa azar.obtenerEstado() (el guardado con versiones está pendiente).

import { ARRANQUES, CLASES_PARTICULARES, RELACION_PROFE } from '../../data/carrera.js';
import { ZONAS_GEO, distanciaKm } from '../../data/geografia.js';
import { crearAzar } from '../azar.js';
import { crearMundo, clubDe } from '../mundo.js';
import { crearJugador, nivelGeneral } from '../jugador.js';
import { crearFichaTmt, equivalenciaFetemba, juegaFederacion } from '../tmt.js';
import { reputacionEn } from '../reputacion.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { cambiarDeClub, libroDePasesAbierto } from './pases.js';
import { profeDelJugador } from './profe.js';
import { ocupacionInicial, elegirOcupacion as cambiarOcupacion, opcionesDeOcupacion } from './vida.js';
import { puedeRecategorizarse, recategorizar, referenciaDeDivisiones } from './recategorizacion.js';
import { crearCarrera, registrarAnio, resumenDeLegado } from './legado.js';
import { rivalesFijos } from './rivales.js';

export const VERSION_PARTIDA = 1;

/**
 * Crea una partida nueva.
 * @param {object} op
 * @param {number} op.semilla
 * @param {'deChico'|'deAdolescente'|'deGrande'} [op.arranque]
 * @param {string} [op.zona] clave de ZONAS_GEO; si falta, se sortea
 * @param {number} [op.edad] para el arranque de grande (20 o más)
 * @param {string} [op.sexo] 'm' o 'f'; si falta, al azar
 * @param {string} [op.nombre]
 * @param {string} [op.estilo] si falta, al azar
 * @param {object} [op.mundo] opciones de crearMundo (por ejemplo, cantidadJugadores)
 */
export function crearPartida({ semilla, arranque = 'deChico', zona, edad, sexo, nombre, estilo, mundo: opcionesMundo = {} }) {
  const datos = ARRANQUES[arranque];
  if (!datos) throw new Error(`Arranque desconocido: ${arranque}`);
  const azar = crearAzar(semilla);
  const mundo = crearMundo({ azar, ...opcionesMundo });
  zona = zona ?? azar.elegir(Object.keys(ZONAS_GEO));
  if (!ZONAS_GEO[zona]) throw new Error(`Zona desconocida: ${zona}`);
  const club = clubMasCercano(mundo, zona);
  const edadInicial = arranque === 'deGrande' ? Math.max(datos.edad, edad ?? datos.edad) : datos.edad;

  const usuario = crearJugador({
    azar, edad: edadInicial, sexo, nombre, estilo, clubId: club.id, zona,
    techoMedio: azar.entre(...datos.techoMedio), precocidad: Math.round(azar.entre(...datos.precocidad) * 100) / 100,
    nivelBase: datos.nivelBase ? azar.entre(...datos.nivelBase) : undefined, puedeSerFenomeno: false,
  });
  usuario.talento = Math.round(azar.entre(...datos.talento) * 100) / 100;
  usuario.esNpc = false;
  usuario.tmt = crearFichaTmt(datos.perfilTmt);
  usuario.relacionProfe = RELACION_PROFE.inicial;
  usuario.cruces = {}; // partidos contra cada rival (ver engine/carrera/rivales.js)
  usuario.experienciaEntrenador = 0; // franjas de clases dadas
  usuario.vida = { ocupacion: ocupacionInicial(edadInicial), desde: mundo.anio };
  usuario.historial.clubes = [club.id];
  profeDelJugador(club, usuario);

  return {
    version: VERSION_PARTIDA, semilla, azar, mundo, usuario,
    carrera: crearCarrera({ arranque, anio: mundo.anio, edad: edadInicial, clubId: club.id }),
    etapa: 'jugador', entrenador: null,
    ofertasPendientes: { clubes: [], entrenador: [] },
    profesDeClases: [], // profes que aceptaron darle clases particulares (el de su club: 'propio')
    ultimaSemana: null,
  };
}

/** El club más cercano a una zona (a igual distancia, el más grande). */
export function clubMasCercano(mundo, zona) {
  return [...mundo.clubes].sort((a, b) => distanciaKm(zona, a.zona) - distanciaKm(zona, b.zona) || b.mesas - a.mesas)[0];
}

function exigirEtapaJugador(partida) {
  if (partida.etapa !== 'jugador') throw new Error('La etapa de jugador ya terminó');
}

/** El profe del usuario en su club. */
export function profeDelUsuario(partida) {
  return profeDelJugador(clubDe(partida.mundo, partida.usuario), partida.usuario);
}

// ---------------------------------------------------------------------------------------------------
// Clubes

/**
 * Si el usuario puede cambiarse de club esta semana: con el libro de pases abierto o si todavía no compite en la
 * federación (un chico del TMT o del Interescuelas va libre).
 */
export function puedeCambiarDeClub(partida) {
  return !partida.usuario.residencia && (libroDePasesAbierto(partida.mundo.semana) || !juegaFederacion(partida.usuario));
}

/** Pide el pase a otro club (por decisión propia). */
export function pedirPase(partida, clubId) {
  exigirEtapaJugador(partida);
  if (!puedeCambiarDeClub(partida)) throw new Error('El libro de pases está cerrado');
  cambiarDeClub(partida.mundo, partida.usuario, clubId);
  partida.usuario.beca = null;
  partida.profesDeClases = partida.profesDeClases.filter((id) => id !== 'propio');
  partida.ofertasPendientes.clubes = [];
}

/** Acepta una oferta de club (la del libro de pases o la del Interescuelas). */
export function aceptarOfertaClub(partida, clubId) {
  exigirEtapaJugador(partida);
  const oferta = partida.ofertasPendientes.clubes.find((o) => o.clubId === clubId);
  if (!oferta) throw new Error(`No hay oferta de ${clubId}`);
  cambiarDeClub(partida.mundo, partida.usuario, clubId);
  partida.usuario.beca = oferta.beca ? { clubId, desde: partida.mundo.anio } : null;
  partida.profesDeClases = partida.profesDeClases.filter((id) => id !== 'propio');
  partida.ofertasPendientes.clubes = [];
}

export function rechazarOfertasDeClub(partida) {
  partida.ofertasPendientes.clubes = [];
}

// ---------------------------------------------------------------------------------------------------
// Clases particulares

/**
 * Le pide clases particulares a un profe: el de su club acepta si la relación no está rota; el de otro club, según
 * la reputación local del usuario (CLASES_PARTICULARES.chanceProfeDeAfuera). Una vez que acepta, se pueden poner
 * clases con él en la plantilla (hasta CLASES_PARTICULARES.cupoPorProfe por semana).
 * @param {string|null} profeId null = el profe de su club
 * @returns {boolean} si aceptó
 */
export function pedirClases(partida, profeId = null) {
  exigirEtapaJugador(partida);
  const { usuario, mundo, azar } = partida;
  const propio = profeDelUsuario(partida);
  const clave = !profeId || profeId === propio?.id ? 'propio' : profeId;
  if (partida.profesDeClases.includes(clave)) return true;
  if (usuario.edad < CLASES_PARTICULARES.edadMinima) return false;
  let acepta;
  if (clave === 'propio') acepta = (usuario.relacionProfe ?? RELACION_PROFE.inicial) >= 25;
  else {
    if (!buscarProfe(mundo, profeId)) throw new Error(`Profe desconocido: ${profeId}`);
    const c = CLASES_PARTICULARES.chanceProfeDeAfuera;
    acepta = azar.chance(Math.min(0.95, c.base + reputacionEn(usuario, 'local') * c.porReputacionLocal));
  }
  if (acepta) partida.profesDeClases.push(clave);
  return acepta;
}

export function dejarClases(partida, profeId = null) {
  const clave = profeId ?? 'propio';
  partida.profesDeClases = partida.profesDeClases.filter((id) => id !== clave);
}

/** Un profe de cualquier club por id: { profe, club }. */
export function buscarProfe(mundo, profeId) {
  for (const club of mundo.clubes) {
    const profe = club.profes.find((p) => p.id === profeId);
    if (profe) return { profe, club };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------
// Vida, federación y ranking

/** Elige la ocupación (al terminar la escuela o la facultad, o cuando quiera cambiar). */
export function elegirOcupacion(partida, ocupacion) {
  exigirEtapaJugador(partida);
  cambiarOcupacion(partida.usuario, ocupacion, partida.mundo.anio);
}

/** Si hay que elegir ocupación (ver opcionesDeOcupacion). */
export function ocupacionPorElegir(partida) {
  return opcionesDeOcupacion(partida.usuario);
}

/** Del TMT a FeTeMBA: entra con el puntaje de la tabla de equivalencias (necesita rating del TMT). */
export function pasarAFetemba(partida, { sigueEnTmt = false } = {}) {
  exigirEtapaJugador(partida);
  const u = partida.usuario;
  if (juegaFederacion(u)) throw new Error('Ya compite en FeTeMBA');
  if (u.tmt.rating == null) throw new Error('Primero tiene que jugar un torneo TMT');
  const puntos = equivalenciaFetemba(u.tmt.rating);
  u.federacion.puntos = puntos;
  u.federacion.puntosPublicados = puntos;
  u.tmt.perfil = sigueEnTmt ? 'ritmo' : null;
  return puntos;
}

/** Recategorización (con RECATEGORIZACION.aniosInactivo años o más de inactivo). */
export function pedirRecategorizacion(partida) {
  exigirEtapaJugador(partida);
  const { usuario, mundo, azar } = partida;
  if (!puedeRecategorizarse(usuario)) throw new Error('Todavía no lleva los años de inactivo que pide la recategorización');
  return recategorizar(usuario, referenciaDeDivisiones([...mundo.jugadores, usuario]), azar);
}

// ---------------------------------------------------------------------------------------------------
// Fin de la etapa de jugador

/** Retirarse por decisión propia: termina la etapa de jugador. */
export function retirarse(partida) {
  exigirEtapaJugador(partida);
  cerrarEtapaJugador(partida, 'retiro');
}

/** Acepta una oferta para entrenar en un club: termina la etapa de jugador. */
export function aceptarOfertaEntrenador(partida, clubId) {
  exigirEtapaJugador(partida);
  if (!partida.ofertasPendientes.entrenador.some((o) => o.clubId === clubId)) throw new Error(`No hay oferta para entrenar en ${clubId}`);
  cerrarEtapaJugador(partida, 'ofertaEntrenador', { clubId });
}

export function rechazarOfertasDeEntrenador(partida) {
  partida.ofertasPendientes.entrenador = [];
}

/**
 * Cierra la etapa de jugador (retiro, lesión que termina la carrera u oferta para entrenar): foto final, perfil de
 * entrenador con lo que arrastra y la partida pasa a la etapa entrenador.
 * @param {'retiro'|'lesion'|'ofertaEntrenador'} motivo
 */
export function cerrarEtapaJugador(partida, motivo, { clubId = null } = {}) {
  const { usuario, mundo, carrera } = partida;
  registrarAnio(carrera, mundo, usuario, mundo.anio);
  carrera.cierre = { motivo, anio: mundo.anio, semana: mundo.semana, edad: usuario.edad, clubId: usuario.clubId };
  usuario.retirado = true;
  usuario.historial.motivoRetiro = motivo;
  partida.etapa = 'entrenador';
  partida.entrenador = perfilDeEntrenador(partida, clubId ?? usuario.clubId);
  partida.ofertasPendientes = { clubes: [], entrenador: [] };
  partida.legado = resumenDeLegado(partida);
}

/**
 * Lo que se arrastra a la etapa entrenador (Diseño > Pase a entrenador): reputación, contactos y lo aprendido jugando.
 * Un ex defensor forma mejor defensores; quien tuvo nervios o se quemó maneja mejor la cabeza de sus alumnos.
 */
export function perfilDeEntrenador(partida, clubId) {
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
  return {
    clubId,
    estiloQueForma: usuario.estilo,
    especialidad: Object.entries(porEspecialidad).sort((a, b) => b[1] - a[1])[0][0],
    lecturaTactica: usuario.atributos.lecturaTactica,
    // 0 a 1: cuánto vivió la presión (partidos ajustados, veces que se quemó).
    conoceLaCabeza: Math.min(1, ajustados / partidos + (usuario.historial.vecesQuemado ?? 0) * 0.2),
    experienciaDandoClases: usuario.experienciaEntrenador ?? 0,
    reputacion: { ...usuario.reputacion },
    contactos: { clubes: [...(usuario.historial.clubes ?? [])], rivales: rivalesFijos(usuario).map((r) => r.id) },
    nivelComoJugador: nivelGeneral(usuario),
    alumnosFormados: 0,
  };
}
