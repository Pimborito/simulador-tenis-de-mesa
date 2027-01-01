// La partida del usuario (v0.25): se crea con uno de los arranques (de chico, de adolescente, de grande o, ya de entrenador, de ayudante), en la
// zona que elige o que se sortea y en el club más cercano. Acá están también las decisiones de la carrera que no son
// de la semana: pedir el pase, aceptar una oferta de club, elegir la ocupación, acordar clases particulares, pasar del
// TMT a FeTeMBA, pedir la recategorización y terminar la etapa de jugador (retirarse, una lesión que termina la carrera
// o aceptar una oferta para entrenar). La semana se juega con jugarSemana (engine/carrera/semanaDelUsuario.js).
//
// Partida: { version, semilla, azar, mundo, usuario, carrera, etapa: 'jugador' | 'entrenador', entrenador,
//   ofertasPendientes: { clubes: [], entrenador: [], seleccion: null (v0.34: { categoria }) }, club (null o el club propio, v0.29), vidas (las que ya terminaron, v0.31),
//   redes (v0.41: sponsors y community manager de la persona; ver engine/redes/), profesDeClases: [ids], ultimaSemana, legado }
// etapa: 'jugador' | 'entrenador' | 'retirado' (la vida terminó: se renace con engine/carrera/renacer.js)
// En la etapa entrenador la semana se juega con jugarSemanaEntrenador (engine/entrenador/semanaDelEntrenador.js).
// El azar es el generador vivo (también reparte los ids); para guardar se usa azar.obtenerEstado() (ver guardado/).

import { ARRANQUES, CLASES_PARTICULARES, DE_AYUDANTE, PASE_A_ENTRENADOR, RELACION_PROFE } from '../../data/carrera.js';
import { ZONAS_GEO, distanciaKm } from '../../data/geografia.js';
import { crearAzar } from '../azar.js';
import { crearMundo, clubDe } from '../mundo.js';
import { crearJugador } from '../jugador.js';
import { crearFichaTmt, equivalenciaFetemba, juegaFederacion } from '../tmt.js';
import { reputacionEn } from '../reputacion.js';
import { cambiarDeClub, libroDePasesAbierto } from './pases.js';
import { profeDelJugador } from './profe.js';
import { crearVida, dejarElTrabajo } from './estudioYTrabajo.js';
import { puedeRecategorizarse, recategorizar, referenciaDeDivisiones } from './recategorizacion.js';
import { crearCarrera, registrarAnio, resumenDeLegado } from './legado.js';
import { crearEstadoDeEventos } from '../eventos.js';
import { crearEstadoDeMetas } from '../metas.js';
import { crearRedes } from '../redes/redes.js';
import { margenDeDeuda } from '../economia/cuenta.js';
import { crearAspecto, motivoDeNoAspecto } from './aspecto.js';
import { cuentaParaEmpezar, dondeEmpieza, edadParaEmpezar, trabajoAlEmpezar } from './dondeEmpieza.js';
import { empezarDeAyudante, motivoDeNoPasado } from './arranqueDeAyudante.js';
import { sortearFamilia } from '../economia/familia.js';
import { crearFormacion } from '../entrenador/cursos.js';
import { crearEntrenador, propuestasIniciales, iniciarComoAyudante } from '../entrenador/etapa.js';
import { crearHogar } from './hogar.js';

export const VERSION_PARTIDA = 38; // v0.179.0: `usuario.bienes.ampliada` es cuántos lugares sumó (antes, sí o no); v0.178.0: `usuario.bienes.ampliada` y `.arreglo` (opcionales), el lugar y los arreglos de la casa; // v0.177.0: `partida.hogar`, la pareja y los hijos; // v0.176.0 (35): v0.176.0: `club.obras` (opcional), las obras en marcha del local propio; // v0.173.0: `entrenador.historialDeAlumnos`, los torneos de sus alumnos; v0.172.0: sin pasantías; v0.166.0: `entrenador.tipo` y sus topes (`sobreElTope`, opcional); v0.162.0: `entrenador.atributos` (sus 9 atributos); // v0.150.0: la Liga y la Copa guardan las etapas cerradas, el play-off y la última edición terminada; // v0.142.0: `usuario.aspecto.barba`; // v0.132.0: `usuario.bienes` (la casa y el auto, que antes estaban en `entrenador.vida`) y `usuario.equipoPersonal`; // v0.116.0: `usuario.familia` (la clave de su familia, que da un beneficio y una contra); // v0.113.0: `mundo.internacional.resultadosArgentinos` (lo que sacó Argentina en cada torneo continental); // v0.111.0: `usuario.aspecto` (cómo es el personaje); // v0.107.0: `club.identidad` (escudo y camiseta) en los clubes que no son del catálogo; // v0.97.0: los clubes del catálogo tienen nombre inventado y ningún club lleva `direccion`; // v0.73.0: `club.condicion` (la condición de las mesas y de cada mejora del local); v0.71.0: `club.mejoras` de cada club pasa de un número a la lista de ids de las mejoras con nombre (`MEJORAS` de data/club.js) y aparece `club.mesasDeTorneo`; // v0.66.0: `carrera.torneos[].partidos` también guarda los dobles y el mixto (`modalidad`, `companeroId` y `rivalIds` en vez de `rivalId`; opcional); // v0.65.0: `economia.historial`, la foto de cada una de las últimas 104 semanas de la cuenta; // v0.64.2: `carrera.torneos[].partidos`, los singles del usuario en cada torneo (opcional, los viejos no lo tienen);// v0.64.0: `usuario.cruces[rival].recuerdo` (la memoria del rival entre partidos, opcional);// v0.60.2: eventos.ultimaSemana y redes.ultimoViral cuentan 52 semanas por año (antes 53); v0.60.1: el archivo puede traer `sesionGuardada` (las decisiones de la semana y el partido en vivo a medias; se saca al cargar y no vive en la partida); v0.57: carrera.torneos (la lista de torneos que jugó el usuario); v0.31: partida.vidas y la etapa 'retirado'; v0.32: partida.eventos, partida.metas y partida.logros; v0.34: el cargo de técnico de la Selección; v0.35: sus listas de viaje al circuito y las medallas olímpicas; v0.38: las marcas de los eventos de vida; v0.39: estado.kine de los jugadores y club.kinesiologo; v0.40: los planteles de las ligas de Europa usan la lista del resto del mundo (`liga` en cada jugador); v0.41: partida.redes, usuario.alcance y club.redes (redes sociales y sponsors); v0.47: alumnoDe.atributosAlLlegar de cada alumno del usuario

/**
 * Crea una partida nueva.
 * @param {object} op
 * @param {number} op.semilla
 * @param {'deChico'|'deAdolescente'|'deGrande'|'deAyudante'} [op.arranque]
 * @param {'comedor'|'club'|'granTorneo'} [op.pasado] solo de ayudante: hasta dónde llegó jugando
 * @param {'formador'|'estratega'|'conductor'} [op.tipoDeEntrenador] solo de ayudante; si falta, se pregunta con el freno `tipoDeEntrenador`
 * @param {string} [op.zona] clave de ZONAS_GEO o de ZONAS_DE_CABA; si falta, se sortea
 * @param {string} [op.clubId] uno de los clubes de esa zona; si falta, el que le toca
 * @param {number} [op.edad] para el arranque de grande (20 o más) y el de ayudante (de 24 a 50)
 * @param {string} [op.sexo] 'm' o 'f'; si falta, al azar
 * @param {string} [op.nombre]
 * @param {string} [op.estilo] si falta, al azar
 * @param {'apretada'|'media'|'pudiente'} [op.familia] la situación de la familia  (ver data/economia.js); si falta, se sortea: es lo normal, la familia no se elige
 * @param {object} [op.mundo] opciones de crearMundo (por ejemplo, cantidadJugadores)
 */
export function crearPartida({ semilla, arranque = 'deChico', zona, clubId, edad, sexo, nombre, estilo, familia, aspecto, pasado, tipoDeEntrenador, mundo: opcionesMundo = {} }) {
  if (!ARRANQUES[arranque]) throw new Error(`Arranque desconocido: ${arranque}`);
  const mal = motivoDeNoAspecto(aspecto) ?? motivoDeNoPasado(arranque, pasado, tipoDeEntrenador);
  if (mal) throw new Error(mal);
  const azar = crearAzar(semilla);
  const mundo = crearMundo({ azar, ...opcionesMundo });
  const { usuario } = crearUsuario({ azar, mundo, arranque, zona, clubId, edad, sexo, nombre, estilo });
  usuario.aspecto = crearAspecto(usuario, { semilla, elegido: aspecto });
  usuario.familia = familia ?? sortearFamilia(azar);

  const partida = {
    version: VERSION_PARTIDA, semilla, azar, mundo, usuario,
    carrera: crearCarrera({ arranque, anio: mundo.anio, edad: usuario.edad, clubId: usuario.clubId }),
    etapa: 'jugador', entrenador: null,
    economia: cuentaParaEmpezar(arranque, { familia: usuario.familia, anio: mundo.anio, pasado }),
    ofertasPendientes: { clubes: [], entrenador: [], seleccion: null },
    club: null, // el club propio del entrenador (v0.29; ver engine/club/)
    eventos: crearEstadoDeEventos(), // los eventos de vida de la vida actual (v0.32; ver engine/eventos.js)
    hogar: crearHogar(), // la pareja y los hijos (v0.177.0; ver engine/carrera/hogar.js)
    metas: crearEstadoDeMetas(), // las metas cumplidas de la vida actual (v0.32; ver engine/metas.js)
    redes: crearRedes(), // los sponsors y el community manager de la vida actual (v0.41; ver engine/redes/)
    logros: [], // los logros de todas las vidas (se juntan entre vidas)
    vidas: [], // las vidas que ya terminaron, con su legado (v0.31; ver engine/carrera/retiro.js y renacer.js)
    profesDeClases: [], // profes que aceptaron darle clases particulares (el de su club: 'propio')
    ultimaSemana: null,
  };
  if (arranque === DE_AYUDANTE.arranque) empezarDeAyudante(partida, pasado, tipoDeEntrenador);
  return partida;
}

/**
 * El jugador del usuario de una vida nueva, en el club que eligió de su zona o, si no eligió, en el que le toca (ver engine/carrera/dondeEmpieza.js). Lo
 * usan la partida nueva y el renacer (engine/carrera/renacer.js).
 * @returns {{ usuario, club }}
 */
export function crearUsuario({ azar, mundo, arranque, zona, clubId = null, edad, sexo, nombre, estilo }) {
  const datos = ARRANQUES[arranque];
  if (!datos) throw new Error(`Arranque desconocido: ${arranque}`);
  const { zona: vive, club } = dondeEmpieza(mundo, zona ?? azar.elegir(Object.keys(ZONAS_GEO)), clubId);
  const edadInicial = edadParaEmpezar(arranque, edad);

  const usuario = crearJugador({
    azar, edad: edadInicial, sexo, nombre, estilo, clubId: club.id, zona: vive,
    techoMedio: azar.entre(...datos.techoMedio), precocidad: Math.round(azar.entre(...datos.precocidad) * 100) / 100,
    nivelBase: datos.nivelBase ? azar.entre(...datos.nivelBase) : undefined, puedeSerFenomeno: false,
  });
  usuario.talento = Math.round(azar.entre(...datos.talento) * 100) / 100;
  usuario.esNpc = false;
  usuario.tmt = crearFichaTmt(datos.perfilTmt);
  usuario.relacionProfe = RELACION_PROFE.inicial;
  usuario.alcance = 1; // lo que amplían sus publicaciones (ver engine/redes/redes.js)
  usuario.cruces = {}; // partidos contra cada rival (ver engine/carrera/rivales.js)
  usuario.experienciaEntrenador = 0; // franjas de clases dadas
  usuario.formacion = crearFormacion(); // cursos de entrenador (ver engine/entrenador/cursos.js)
  usuario.vida = { ...crearVida(), trabajo: trabajoAlEmpezar(arranque, edadInicial) }; // el estudio y el trabajo (ver engine/carrera/estudioYTrabajo.js)
  usuario.historial.clubes = [club.id];
  profeDelJugador(club, usuario);
  return { usuario, club };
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

/** Se va a otro club, sin mirar si el libro de pases está abierto: pierde la beca que tenía y las clases con el profe que deja, y las ofertas pendientes se caen. */
export function mudarseDeClub(partida, clubId, { beca = null } = {}) {
  cambiarDeClub(partida.mundo, partida.usuario, clubId);
  partida.usuario.beca = beca;
  partida.profesDeClases = partida.profesDeClases.filter((id) => id !== 'propio');
  partida.ofertasPendientes.clubes = [];
}

/** Pide el pase a otro club (por decisión propia). */
export function pedirPase(partida, clubId) {
  exigirEtapaJugador(partida);
  if (!puedeCambiarDeClub(partida)) throw new Error('El libro de pases está cerrado');
  mudarseDeClub(partida, clubId);
}

/** Acepta una oferta de club (la del libro de pases o la del Interescuelas). */
export function aceptarOfertaClub(partida, clubId) {
  exigirEtapaJugador(partida);
  const oferta = partida.ofertasPendientes.clubes.find((o) => o.clubId === clubId);
  if (!oferta) throw new Error(`No hay oferta de ${clubId}`);
  mudarseDeClub(partida, clubId, { beca: oferta.beca ? { clubId, desde: partida.mundo.anio } : null });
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

/** Por qué todavía no puede dejar de jugar por decisión propia, o null si puede. */
export const motivoDeNoRetirarse = ({ usuario }) => (usuario.edad < PASE_A_ENTRENADOR.retiroDesdeEdad ? `Se puede dejar de jugar desde los ${PASE_A_ENTRENADOR.retiroDesdeEdad} años` : null);

/** Retirarse por decisión propia: termina la etapa de jugador. */
export function retirarse(partida) {
  exigirEtapaJugador(partida);
  const motivo = motivoDeNoRetirarse(partida);
  if (motivo) throw new Error(motivo);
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
 * Cierra la etapa de jugador (retiro, lesión que termina la carrera u oferta para entrenar): foto final y la partida pasa
 * a la etapa entrenador (ver engine/entrenador/etapa.js). Con una oferta de club empieza ahí de ayudante; si no, queda
 * con la propuesta del club donde jugaba (siempre) y, si tiene reputación, alguna de otro club.
 * @param {'retiro'|'lesion'|'economia'|'ofertaEntrenador'} motivo (economia: la plata lo obligó a dejar de jugar)
 */
export function cerrarEtapaJugador(partida, motivo, { clubId = null } = {}) {
  const { usuario, mundo, carrera } = partida;
  registrarAnio(carrera, mundo, usuario, mundo.anio);
  carrera.cierre = { motivo, anio: mundo.anio, semana: mundo.semana, edad: usuario.edad, clubId: usuario.clubId };
  // Si lo termina la plata (v0.31), los acreedores toman una quita: queda debiendo un margen y empieza de entrenador con una
  // deuda que se puede pagar (con toda la deuda de la quiebra, la del entrenador, que también quiebra, lo sacaría enseguida).
  if (motivo === 'economia') {
    const margen = margenDeDeuda(partida.economia);
    if (partida.economia.saldo < -margen) {
      carrera.cierre.quita = Math.round(-margen - partida.economia.saldo);
      partida.economia.saldo = -margen;
    }
  }
  usuario.retirado = true;
  usuario.historial.motivoRetiro = motivo;
  partida.etapa = 'entrenador';
  dejarElTrabajo(usuario);
  delete usuario.equipoPersonal;
  partida.entrenador = crearEntrenador(partida);
  partida.ofertasPendientes = { clubes: [], entrenador: [], seleccion: null };
  if (clubId) iniciarComoAyudante(partida, clubId);
  else partida.ofertasPendientes.entrenador = propuestasIniciales(partida);
  partida.legado = resumenDeLegado(partida);
}
