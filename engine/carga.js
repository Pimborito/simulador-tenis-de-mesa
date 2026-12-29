// Carga y cansancio (v0.24): todo lo que cansa pasa por acá. La carga de la semana se compara con la habitual del
// jugador (acostumbramiento) y su resistencia (capacidad) decide cuánto cansa y cuánto se recupera. Los valores están
// en data/carga.js.

import { CARGA, RESISTENCIA, RECUPERACION_SEMANAL } from '../data/carga.js';
import { MATERIAL } from '../data/economia.js';
import { PREPARACION } from '../data/preparacion.js';
import { EQUIPO_PROPIO } from '../data/equipoPropio.js';
import { nivelGeneral } from './jugador.js';
import { limitar, interpolar } from './util.js';

/**
 * La carga del jugador: { habitual, semana, pico } (pico: el de la última semana cerrada). Quien no la tiene todavía (un jugador recién creado, uno de afuera
 * completado para un partido o uno de los padrones) arranca con la habitual de su nivel.
 */
export function cargaDe(jugador) {
  if (!jugador.carga) jugador.carga = { habitual: cargaHabitualPorNivel(nivelGeneral(jugador)), semana: 0 };
  return jugador.carga;
}

export function cargaHabitualPorNivel(nivel) {
  return interpolar(CARGA.habitualPorNivel, nivel);
}

/**
 * Suma carga (entrenamiento o partido) y el cansancio que genera: cada tramo de la semana cansa distinto según lo
 * que pasa de la habitual, y la resistencia lo multiplica. Devuelve el cansancio sumado.
 */
export function sumarCarga(jugador, carga) {
  const c = cargaDe(jugador);
  let cansancio = 0;
  let desde = c.semana;
  let resta = carga;
  for (const tramo of CARGA.tramos) {
    const tope = tramo.hasta * c.habitual;
    if (resta <= 0) break;
    if (desde >= tope) continue;
    const enEsteTramo = Math.min(resta, tope - desde);
    cansancio += enEsteTramo * tramo.cansa;
    desde += enEsteTramo;
    resta -= enEsteTramo;
  }
  c.semana += carga;
  cansancio *= factorResistencia(jugador, 'cansa');
  jugador.estado.cansancio = limitar(jugador.estado.cansancio + cansancio);
  return cansancio;
}

/** Cansancio que no es carga (un viaje): solo lo modera la resistencia. */
export function sumarCansancio(jugador, cansancio) {
  const efectivo = cansancio * factorResistencia(jugador, 'cansa');
  jugador.estado.cansancio = limitar(jugador.estado.cansancio + efectivo);
  return efectivo;
}

/** Cuánto pasa la semana de la habitual (1 = una semana normal para él). */
export function picoDeCarga(jugador) {
  const c = cargaDe(jugador);
  return c.semana / Math.max(CARGA.habitualMinima, c.habitual);
}

/** Multiplicador del riesgo de lesión por el pico de carga de la semana (sobrecarga). */
export function riesgoPorPico(jugador) {
  return interpolar(CARGA.riesgoPorPico, picoDeCarga(jugador));
}

/**
 * Cierre de la semana: se recupera cansancio (más con más resistencia), la habitual se acerca a la de la semana y la
 * semana vuelve a 0. Devuelve el pico que tuvo la semana.
 */
export function cerrarSemanaDeCarga(jugador) {
  const c = cargaDe(jugador);
  const pico = picoDeCarga(jugador);
  const ayuda = (MATERIAL.calidades[jugador.material]?.recuperacion ?? 1) * (jugador.estado.nutri > 0 ? PREPARACION.nutricionista.recuperacion : 1)
    * (jugador.estado.preparado > 0 ? EQUIPO_PROPIO.preparador.recuperacion : 1)
    * (1 + (jugador.estado.planificado?.efecto ?? 0));
  jugador.estado.cansancio = limitar(jugador.estado.cansancio - RECUPERACION_SEMANAL * factorResistencia(jugador, 'recupera') * ayuda);
  c.habitual = Math.max(CARGA.habitualMinima, c.habitual + (c.semana - c.habitual) * CARGA.adaptacion);
  c.semana = 0;
  c.pico = pico; // el de la última semana cerrada (lo lee el consejo del profe)
  return pico;
}

/** Vuelve a empezar la semana sin tocar la habitual (por ejemplo, al reiniciar el estado de los padrones). */
export function reiniciarSemanaDeCarga(jugador) {
  if (jugador.carga) jugador.carga.semana = 0;
}

function factorResistencia(jugador, que) {
  return interpolar(RESISTENCIA[que], jugador.atributos?.resistencia ?? 50);
}
