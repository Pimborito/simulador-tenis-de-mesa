// Mirandela (v0.23; registro del proyecto: Decisiones, 11/12/2026): el CTM Mirandela, en Portugal, es la base de la
// Selección en Europa. Entrenan ahí los argentinos que viven en Europa (con contrato en una liga, ver
// engine/internacional/mercadoEuropa.js) y los convocados a las concentraciones antes de los torneos grandes
// (data/internacional/europa.js). La semana en Mirandela tiene doble turno con el cuerpo técnico del centro y sparring
// de nivel; vivir afuera pesa las primeras semanas.

import {
  CENTRO_MIRANDELA, SEMANA_EN_MIRANDELA, VIDA_AFUERA, CONCENTRACIONES, ACEPTAN_CONCENTRACION, VIAJES_EUROPA,
} from '../../data/internacional/europa.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { CALENDARIO_MAYORES } from '../../data/internacional/circuito.js';
import { semanaDeFecha } from '../../data/calendario.js';
import { nivelGeneral, salirDeViaje, estaDeViaje, viveAfuera } from '../jugador.js';
import { elegirEjercicios } from '../semana.js';
import { limitar, interpolar } from '../util.js';
import { jugadoresArgentinos, seleccionDe } from './seleccion.js';

const DIAS_DE_SEMANA = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];

/** El profe del centro (con la forma de los profes de los clubes). Es un cuerpo técnico y no una persona: por eso no tiene edad y no se dibuja (`personaDelProfe`). */
export const PROFE_MIRANDELA = { id: 'profe-mirandela', cupo: 40, ...CENTRO_MIRANDELA.profe };

/** Semana del torneo para el que se concentra, en ese año (null si ese año no se juega). */
function semanaDelTorneo(antesDe, anio) {
  if (antesDe.continental) {
    const t = TORNEOS_CONTINENTALES[antesDe.continental];
    if (t.cadaAnios && (anio < t.desde || (anio - t.desde) % t.cadaAnios !== 0)) return null;
    return semanaDeFecha(`2026-${t.fecha}`);
  }
  const fecha = CALENDARIO_MAYORES.find((e) => e.tipo === antesDe.circuito);
  if (!fecha || (fecha.cadaAnios && (anio < fecha.desde || (anio - fecha.desde) % fecha.cadaAnios !== 0))) return null;
  return fecha.semana;
}

/** Las concentraciones que tocan esta semana, con sus semanas: [{ def, desde, hasta }]. */
function concentracionesEnCurso(anio, semana) {
  return CONCENTRACIONES.map((def) => ({ def, delTorneo: semanaDelTorneo(def.antesDe, anio) }))
    .filter(({ def, delTorneo }) => delTorneo !== null && semana >= delTorneo - def.semanas && semana < delTorneo)
    .map(({ def, delTorneo }) => ({ def, desde: delTorneo - def.semanas, hasta: delTorneo - 1 }));
}

/** La concentración de esta semana (la más larga si se pisan): { def, desde, hasta } o null. */
export function concentracionDeLaSemana(anio, semana) {
  return concentracionesEnCurso(anio, semana).reduce((elegida, c) => (!elegida || c.def.semanas > elegida.def.semanas ? c : elegida), null);
}

/** Cada concentración de cada año: así se anota la que arma el mundo y la que el usuario avisó que no va. */
const claveDe = (def, anio) => `${def.nombre}-${anio}`;

/** La concentración de la semana ya armada por el mundo (null si todavía no llegó a ella). */
function anotada(mundo, actual) {
  const c = mundo.internacional?.europa.concentracion;
  return c && actual && c.clave === claveDe(actual.def, mundo.anio) ? c : null;
}

/**
 * La concentración de esta semana a la que está convocado el jugador del usuario: `{ def, desde, hasta, va, puedeCambiar }`, o null si no lo está. Sale del
 * calendario y de su lugar en la Selección, así que vale desde que empieza la semana. `va` es false si avisó que no; `puedeCambiar`, false cuando ya pasó una
 * semana sin él y no puede volver.
 */
export function suConcentracion(mundo, jugador) {
  const actual = concentracionDeLaSemana(mundo.anio, mundo.semana);
  if (!actual || jugador.retirado) return null;
  const c = anotada(mundo, actual);
  const adentro = c ? c.ids.includes(jugador.id) : esConvocable(mundo, jugador, actual.def);
  if (jugador.concentracionRechazada === claveDe(actual.def, mundo.anio)) return { ...actual, va: false, puedeCambiar: !c || adentro };
  return adentro ? { ...actual, va: true, puedeCambiar: true } : null;
}

/** La concentración en la que está esta semana el jugador del usuario (convocado y sin haber avisado que no), o null. */
export function concentracionDelUsuario(mundo, jugador) {
  const suya = suConcentracion(mundo, jugador);
  return suya?.va ? suya : null;
}

/** Avisa que no va a la concentración de estas semanas, o que al final va (`noVa: false`), mientras todavía se pueda. */
export function noIrALaConcentracion(mundo, jugador, noVa = true) {
  const suya = suConcentracion(mundo, jugador);
  if (!suya) return { ok: false, motivo: 'Esta semana no estás convocado a ninguna concentración' };
  if (!suya.puedeCambiar) return { ok: false, motivo: 'La concentración ya siguió sin vos' };
  if (suya.va !== noVa) return { ok: false, motivo: noVa ? 'Ya habías avisado que no vas' : 'No habías avisado que no vas' };
  if (noVa) jugador.concentracionRechazada = claveDe(suya.def, mundo.anio);
  else delete jugador.concentracionRechazada;
  return { ok: true };
}

/** Los ids de los concentrados esta semana; antes de que el mundo la arme, los convocables (todavía no se sabe quién va). */
function concentradosDeLaSemana(mundo, jugadores) {
  const actual = concentracionDeLaSemana(mundo.anio, mundo.semana);
  if (!actual) return [];
  return anotada(mundo, actual)?.ids ?? jugadores.filter((j) => esConvocable(mundo, j, actual.def)).map((j) => j.id);
}

/**
 * El torneo más cercano para el que se prepara un concentrado: `{ nombre, semanas }` o null si no lo está. Con dos concentraciones pisadas (la del
 * Mundial dentro de la larga de los Panamericanos), cuenta también la otra si es titular de esa categoría.
 */
export function torneoDeSuConcentracion(mundo, jugador) {
  const actual = concentracionDelUsuario(mundo, jugador);
  if (!actual) return null;
  const suyas = concentracionesEnCurso(mundo.anio, mundo.semana).filter((c) => c.def === actual.def || esConvocable(mundo, jugador, c.def));
  const proxima = suyas.sort((a, b) => a.hasta - b.hasta)[0];
  return { nombre: proxima.def.torneo, semanas: proxima.hasta + 1 - mundo.semana };
}

/**
 * Al empezar una concentración, el cuerpo técnico convoca a los titulares de las categorías (y a los juveniles desde
 * cierta edad, en las largas). Los del mundo van según su dedicación; los que viven en Europa ya están; el del usuario
 * va salvo que diga que no.
 * @returns {object|null} la concentración en curso: { nombre, anio, desde, hasta, ids, rechazaron }
 */
export function prepararConcentracion(mundo, azar, { jugadorUsuario = null } = {}) {
  const europa = mundo.internacional.europa;
  const actual = concentracionDeLaSemana(mundo.anio, mundo.semana);
  if (!actual) {
    europa.concentracion = null;
    return null;
  }
  const clave = claveDe(actual.def, mundo.anio);
  const noVaElUsuario = jugadorUsuario?.concentracionRechazada === clave;
  if (europa.concentracion?.clave === clave) {
    const c = europa.concentracion;
    if (noVaElUsuario && c.ids.includes(jugadorUsuario.id)) {
      c.ids = c.ids.filter((id) => id !== jugadorUsuario.id);
      c.rechazaron.push(jugadorUsuario.id);
    }
    return europa.concentracion;
  }
  const porId = new Map(jugadoresArgentinos(mundo, jugadorUsuario).map((j) => [j.id, j]));
  const convocados = new Set();
  for (const sexo of ['m', 'f']) {
    for (const categoria of actual.def.categorias) {
      for (const id of seleccionDe(mundo, mundo.anio, categoria, sexo)?.titulares ?? []) {
        if ((porId.get(id)?.edad ?? 0) >= (actual.def.edadMinima ?? 0)) convocados.add(id);
      }
    }
    const juveniles = actual.def.juveniles;
    if (juveniles) {
      for (const id of seleccionDe(mundo, mundo.anio, juveniles.categoria, sexo)?.titulares ?? []) {
        if ((porId.get(id)?.edad ?? 0) >= juveniles.edadMinima) convocados.add(id);
      }
    }
  }
  if (jugadorUsuario && esConvocable(mundo, jugadorUsuario, actual.def)) convocados.add(jugadorUsuario.id);
  const ids = [];
  const rechazaron = [];
  for (const id of convocados) {
    const j = porId.get(id);
    if (!j || j.retirado) continue;
    const va = j === jugadorUsuario ? !noVaElUsuario : viveAfuera(j) || azar.chance(ACEPTAN_CONCENTRACION[j.dedicacion] ?? 0.6);
    (va ? ids : rechazaron).push(id);
  }
  europa.concentracion = { clave, nombre: actual.def.nombre, anio: mundo.anio, desde: actual.desde, hasta: actual.hasta, ids, rechazaron };
  return europa.concentracion;
}

/** Si un jugador está entre los convocables de una concentración (titular de alguna de sus categorías). */
function esConvocable(mundo, jugador, def) {
  const categorias = [...def.categorias.map((c) => [c, def.edadMinima ?? 0]), ...(def.juveniles ? [[def.juveniles.categoria, def.juveniles.edadMinima]] : [])];
  return categorias.some(([c, edadMinima]) => jugador.edad >= edadMinima
    && (seleccionDe(mundo, mundo.anio, c, jugador.sexo)?.titulares ?? []).includes(jugador.id));
}

/** Si el jugador del usuario está concentrado con la Selección esta semana. */
export const estaConcentrado = (mundo, jugador) => jugador.esNpc === false && Boolean(mundo.internacional && concentracionDelUsuario(mundo, jugador));

/** Si el jugador del usuario entrena en Mirandela esta semana: vive en Europa o está concentrado. */
export const estaEnMirandela = (mundo, jugador) => viveAfuera(jugador) || estaConcentrado(mundo, jugador);

/** Ids de los que están en Mirandela esta semana: los que viven en Europa y los concentrados. */
export function quienesEstanEnMirandela(mundo, jugadorUsuario = null) {
  const argentinos = jugadoresArgentinos(mundo, jugadorUsuario);
  const ids = new Set(concentradosDeLaSemana(mundo, argentinos));
  for (const j of argentinos) if (viveAfuera(j)) ids.add(j.id);
  return ids;
}

/**
 * Nivel del sparring de Mirandela para una rama: el promedio de los mejores argentinos que están, sin bajar del grupo
 * de entrenamiento del club.
 */
export function sparringDeMirandela(presentes, sexo) {
  const niveles = presentes.filter((j) => j.sexo === sexo).map(nivelGeneral).sort((a, b) => b - a).slice(0, CENTRO_MIRANDELA.mejoresParaElSparring);
  const promedio = niveles.length ? niveles.reduce((a, b) => a + b, 0) / niveles.length : 0;
  return Math.max(CENTRO_MIRANDELA.sparringMinimo[sexo], promedio);
}

/**
 * La semana en Mirandela: doble turno de lunes a viernes (la tarde, más fuerte en las concentraciones), físico el sábado,
 * análisis de video el domingo y el hobby a la noche; los chicos en edad escolar estudian a distancia algunas mañanas.
 */
export function plantillaDeMirandela({ edad, estilo = 'allround', hobby = 'series', concentracion = false, azar }) {
  const s = SEMANA_EN_MIRANDELA;
  const intensidadTarde = concentracion ? s.intensidadTardeConcentracion : s.intensidadTarde;
  const plantilla = {};
  for (const dia of [...DIAS_DE_SEMANA, 'sabado', 'domingo']) {
    plantilla[dia] = { manana: { tipo: 'descanso' }, tarde: { tipo: 'libre' }, noche: { tipo: 'hobby', hobby } };
  }
  for (const dia of DIAS_DE_SEMANA) {
    const estudia = edad < s.edadEscolar && s.mananasDeEstudio.includes(dia);
    plantilla[dia].manana = estudia ? { tipo: 'escuela' } : { tipo: 'club', ejercicios: elegirEjercicios(estilo, edad, azar), intensidad: s.intensidadManana };
    plantilla[dia].tarde = { tipo: 'club', ejercicios: elegirEjercicios(estilo, edad, azar), intensidad: intensidadTarde };
  }
  plantilla.sabado.manana = { tipo: 'fisico', ejercicios: [azar.elegir(['fisicoVelocidad', 'fisicoFondo'])] };
  plantilla.domingo.tarde = { tipo: 'analisisVideo' };
  return plantilla;
}

/**
 * Lo de vivir afuera, una vez por semana para los que viven en Europa: las primeras semanas se extraña (estrés, más
 * cuanto más chico) y baja un poco el ánimo.
 */
export function aplicarVidaAfuera(jugador) {
  const r = jugador.residencia;
  if (!r) return;
  r.semanasAfuera = (r.semanasAfuera ?? 0) + 1;
  if (r.semanasAfuera > VIDA_AFUERA.semanasDeAdaptacion) return;
  jugador.estado.estres = limitar(jugador.estado.estres + interpolar(VIDA_AFUERA.estresPorEdad, jugador.edad));
  jugador.estado.animo = limitar(jugador.estado.animo + VIDA_AFUERA.animoPorSemana);
}

/**
 * Después de entrenar y de los torneos de afuera: los concentrados que no viven en Europa quedan de viaje con la
 * Selección (no juegan lo de acá y reciben los puntos promedio del Ranking Nacional); el viaje cansa la primera semana.
 */
export function marcarConcentrados(mundo, jugadorUsuario = null) {
  const c = mundo.internacional.europa.concentracion;
  if (!c) return [];
  const porId = new Map(jugadoresArgentinos(mundo, jugadorUsuario).map((j) => [j.id, j]));
  const marcados = [];
  for (const id of c.ids) {
    const j = porId.get(id);
    if (!j || viveAfuera(j) || estaDeViaje(j)) continue;
    salirDeViaje(j, { evento: c.nombre, conLaSeleccion: true, afuera: true, cansancio: mundo.semana === c.desde ? VIAJES_EUROPA.cansancioIda : 0 });
    marcados.push(id);
  }
  return marcados;
}

/**
 * Si el jugador del usuario está en Mirandela esta semana, con quién entrena: el profe del centro, los argentinos que están y el nivel del
 * sparring; si no, null. La semana la arma engine/carrera/semanaDelCentro.js.
 */
export function contextoDeEntrenamientoDelUsuario(mundo, jugadorUsuario) {
  if (!estaEnMirandela(mundo, jugadorUsuario)) return null;
  const ids = quienesEstanEnMirandela(mundo, jugadorUsuario);
  const presentes = jugadoresArgentinos(mundo, jugadorUsuario).filter((j) => ids.has(j.id));
  return {
    profe: PROFE_MIRANDELA, presentes, nivelSparring: sparringDeMirandela(presentes, jugadorUsuario.sexo),
    concentracion: estaConcentrado(mundo, jugadorUsuario),
  };
}
