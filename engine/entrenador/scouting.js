// Scouting de talentos (v0.26): el entrenador ve chicos de otros clubes (del Interescuelas, del TMT y de la federación).
// Cada observación achica el error con que estima el potencial: el informe da un rango (techo medio estimado) que se
// afina con más observaciones y con la lectura táctica del entrenador (Diseño > Scouting). Un principal puede reclutar a
// un chico: acepta según el nivel del club y el prestigio; si ya compite en la federación, solo con el libro de pases
// abierto. Valores en data/entrenador.js.

import { SCOUTING } from '../../data/entrenador.js';
import { nivelGeneral } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { limitar } from '../util.js';
import { cambiarDeClub, libroDePasesAbierto } from '../carrera/pases.js';
import { recibirAlumno, alumnosDelEntrenador } from './profeDelUsuario.js';
import { aporteDeLaFormacion } from './cursos.js';
import { nombreEnElBarrio } from './nombreEnElBarrio.js';
import { ESCUELITA } from '../../data/escuelita.js';
import { ALTO_RENDIMIENTO } from '../../data/altoRendimiento.js';

/** Potencial real de un jugador: el techo medio de sus atributos. */
export function potencialReal(jugador) {
  const techos = Object.values(jugador.techos);
  return techos.reduce((s, t) => s + t, 0) / techos.length;
}

/** Mezcla estable de un texto y la semana (para que los candidatos sean los mismos toda la semana). */
function orden(id, mundo) {
  let h = 2166136261;
  for (const c of `${id}-${mundo.anio}-${mundo.semana}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Los chicos que se pueden mirar esta semana: de hasta SCOUTING.edadMaxima años, de otros clubes. Son los mismos toda la
 * semana.
 */
export function candidatosDeLaSemana(mundo, entrenador) {
  return mundo.jugadores
    .filter((j) => !j.retirado && j.esNpc && j.edad <= SCOUTING.edadMaxima && j.clubId !== entrenador.clubId && !j.residencia)
    .sort((a, b) => orden(a.id, mundo) - orden(b.id, mundo))
    .slice(0, SCOUTING.candidatos);
}

function lecturaDelEntrenador(entrenador) {
  return entrenador.lecturaTactica + aporteDeLaFormacion(entrenador.formacion).lecturaTactica;
}

/** Error del potencial después de n observaciones. */
function errorTrasObservar(n, entrenador) {
  const util = Math.min(Math.max(1, n), SCOUTING.observacionesMaximasUtiles);
  const lectura = 1 - Math.min(0.5, lecturaDelEntrenador(entrenador) * SCOUTING.reducePorLectura);
  return (SCOUTING.errorInicial / Math.sqrt(util)) * lectura;
}

/**
 * Mira a un chico una vez más: crea o afina su informe.
 * @returns {object} el informe (ver informeDe)
 */
export function observar(entrenador, jugador, azar) {
  const informe = entrenador.informes[jugador.id] ?? { id: jugador.id, observaciones: 0, sesgo: azar.normal(0, SCOUTING.errorInicial) };
  informe.observaciones += 1;
  entrenador.informes[jugador.id] = informe;
  return informeDe(entrenador, jugador);
}

/**
 * Lo que dice el informe hoy: rango de potencial (techo medio) y nivel actual. null si nunca lo vio.
 * @returns {{ id, nombre, edad, observaciones, potencial: [min, max], nivel }|null}
 */
export function informeDe(entrenador, jugador) {
  const informe = entrenador.informes[jugador.id];
  if (!informe) return null;
  const error = errorTrasObservar(informe.observaciones, entrenador);
  // El sesgo de la primera mirada se achica junto con el error: con más observaciones el centro se acerca al real.
  const centro = potencialReal(jugador) + informe.sesgo * (error / SCOUTING.errorInicial);
  return {
    id: jugador.id, nombre: jugador.nombre, edad: jugador.edad, observaciones: informe.observaciones,
    potencial: [Math.round(centro - error), Math.round(centro + error)], nivel: Math.round(nivelGeneral(jugador)),
  };
}

/**
 * Chance de que un chico acepte venir al club del usuario (ver SCOUTING.reclutar): más nivel del club que el suyo y más
 * prestigio, más chance; y si vive cerca de su escuelita (v0.102.0) o fue a la clínica de su centro de alto rendimiento (v0.130.0), lo conocen.
 */
export function chanceDeReclutar(mundo, entrenador, jugador) {
  const r = SCOUTING.reclutar;
  const propio = mundo.clubes.find((c) => c.id === entrenador.clubId);
  const actual = mundo.clubes.find((c) => c.id === jugador.clubId);
  const fueALaClinica = propio?.altoRendimiento?.clinica.some((a) => a.id === jugador.id && a.veces > 0);
  const chance = r.base + entrenador.prestigio * r.porPrestigio + ((propio?.nivel ?? 0) - (actual?.nivel ?? 0)) * r.porNivelDelClub + nombreEnElBarrio(entrenador, jugador.zona) * ESCUELITA.cerca.reclutar + (fueALaClinica ? ALTO_RENDIMIENTO.clinica.reclutar : 0);
  return limitar(chance, r.minimo, r.maximo);
}

/** Los lugares para reclutar: aparte de los chicos que le da el club, que no miran cuántos trajo él. @returns {{ total: number, ocupados: number, quedan: number }} */
export function lugaresParaReclutar(mundo, entrenador) {
  const { lugares, lugaresPorNivel } = SCOUTING.reclutar;
  const total = entrenador.rol === 'principal' ? lugares + lugaresPorNivel * entrenador.formacion.nivel : 0;
  const ocupados = alumnosDelEntrenador(mundo, entrenador).filter((a) => a.alumnoDe?.reclutado).length;
  return { total, ocupados, quedan: Math.max(0, total - ocupados) };
}

/**
 * Por qué no puede reclutar hoy a ese chico (null si puede): solo el principal, con un lugar para reclutar y, si el chico ya compite en la federación, con el libro
 * de pases abierto.
 */
export function motivoDeNoReclutar(mundo, entrenador, jugador) {
  if (entrenador.rol !== 'principal') return 'Solo el entrenador principal recluta';
  if (jugador.clubId === entrenador.clubId) return 'Ya está en el club';
  if (!lugaresParaReclutar(mundo, entrenador).quedan) return 'No te quedan lugares para reclutar';
  if (juegaFederacion(jugador) && !libroDePasesAbierto(mundo.semana)) return 'El libro de pases está cerrado';
  return null;
}

/**
 * Recluta a un chico, si puede (`motivoDeNoReclutar`) y él acepta (`chanceDeReclutar`). Queda marcado en `alumnoDe.reclutado`, que es lo que ocupa el lugar.
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function reclutar(mundo, azar, entrenador, jugador) {
  const motivo = motivoDeNoReclutar(mundo, entrenador, jugador);
  if (motivo) return { ok: false, motivo };
  if (!azar.chance(chanceDeReclutar(mundo, entrenador, jugador))) return { ok: false, motivo: 'Prefirió quedarse donde está' };
  cambiarDeClub(mundo, jugador, entrenador.clubId);
  recibirAlumno(jugador, entrenador, azar);
  jugador.alumnoDe.reclutado = true;
  return { ok: true };
}
