// Estado del momento: energía, ánimo, estrés, cansancio y ritmo.
// Actividades, hobbies y el cierre de cada semana lo modifican.

import { ACTIVIDADES, HOBBIES } from '../data/actividades.js';
import { ESTRES_PARTIDO, ESTRES_BASE, VUELTA_DEL_ESTRES, ALIVIO_DEL_ESTRES, QUEMARSE } from '../data/estres.js';
import { cerrarSemanaDeCarga } from './carga.js';
import { limitar, aplicarCambios, interpolar } from './util.js';
import { tratoDeLaFamilia } from './economia/familia.js';

const ANIMO_BASE = 60;

/** Aplica una actividad de franja (no incluye entrenamientos, que van por engine/progresion.js). */
export function aplicarActividad(jugador, actividadId) {
  const actividad = ACTIVIDADES[actividadId];
  if (!actividad) throw new Error(`Actividad desconocida: ${actividadId}`);
  aplicarEfectos(jugador, actividad.efectos);
}

/**
 * Aplica efectos sobre el estado. Lo que baja el estrés rinde según cuánto hay: con poco estrés, despejarse baja poco;
 * con mucho, baja más (ALIVIO_DEL_ESTRES en data/estres.js).
 */
function aplicarEfectos(jugador, efectos, factor = 1) {
  const { estres, ...resto } = efectos;
  aplicarCambios(jugador.estado, resto, factor);
  if (estres === undefined) return;
  const alivio = estres < 0 ? interpolar(ALIVIO_DEL_ESTRES, jugador.estado.estres) : 1;
  jugador.estado.estres = limitar(jugador.estado.estres + estres * factor * alivio);
}

/**
 * Aplica un hobby. El favorito rinde más; repetirlo mucho en la semana rinde cada vez menos.
 * @param {number} vecesEnSemana cuántas veces se hizo este hobby en la semana, contando esta
 * @param {string} franja 'manana' | 'tarde' | 'noche'
 */
export function aplicarHobby(jugador, hobbyId, { vecesEnSemana = 1, franja = 'tarde' } = {}) {
  const hobby = HOBBIES[hobbyId];
  if (!hobby) throw new Error(`Hobby desconocido: ${hobbyId}`);
  const favorito = jugador.hobbyFavorito === hobbyId ? 1.4 : 1;
  const repeticion = 1 / (1 + 0.35 * (vecesEnSemana - 1));
  aplicarEfectos(jugador, hobby.efectos, favorito * repeticion);

  if (hobby.nocheEnExceso && franja === 'noche' && vecesEnSemana > 3) aplicarEfectos(jugador, hobby.nocheEnExceso);
  if (hobby.excesoEstres && vecesEnSemana > 3) jugador.estado.estres = limitar(jugador.estado.estres + hobby.excesoEstres);
  if (hobbyId === 'series' && jugador.edad >= 12) {
    // Videos de tenis de mesa: algo de lectura táctica.
    const a = jugador.atributos;
    a.lecturaTactica = Math.min(jugador.techos.lecturaTactica, a.lecturaTactica + 0.03);
  }
}

/**
 * Estrés de un partido: el que pierde suma (más si era importante), el que gana se alivia un poco y en lo importante
 * los dos suman algo. La cabeza modera lo que suma (data/estres.js) y, al usuario, una derrota le pesa según su familia.
 */
export function estresDelPartido(jugador, { gano, importante }) {
  const p = ESTRES_PARTIDO;
  const cual = importante ? 'importante' : 'normal';
  const porElResultado = gano ? p.gana[cual] : p.pierde[cual] * (tratoDeLaFamilia(jugador).estresAlPerder?.[cual] ?? 1);
  let delta = (importante ? p.importante : 0) + porElResultado;
  if (delta > 0) delta *= interpolar(p.porCabeza, jugador.atributos?.cabeza ?? 50);
  jugador.estado.estres = limitar(jugador.estado.estres + delta);
}

/**
 * Cierre de la semana: recuperación (la de cansancio depende de la resistencia y la carga, ver engine/carga.js), el
 * ánimo vuelve de a poco a lo normal y el estrés baja solo, algo más rápido cuanto más alto.
 */
export function cierreSemanalEstado(jugador) {
  const e = jugador.estado;
  e.energia = limitar(e.energia + 18);
  cerrarSemanaDeCarga(jugador);
  e.animo = limitar(e.animo + (ANIMO_BASE - e.animo) * 0.12);
  e.estres = limitar(e.estres + (ESTRES_BASE - e.estres) * interpolar(VUELTA_DEL_ESTRES, e.estres));
  // Mucho cansancio sostenido también estresa.
  if (e.cansancio > 70) e.estres = limitar(e.estres + 3);
  e.ritmo = limitar(e.ritmo - 3);
}

/**
 * Semanas de estrés alto, contadas al terminar la semana (después de los torneos): suben con cada semana arriba del
 * umbral y bajan de a poco solo cuando el estrés baja bien, así que una semana tranquila no las borra.
 */
export function contarEstresAlto(jugador) {
  const e = jugador.estado;
  const semanas = jugador.semanasEstresAlto ?? 0;
  if (e.estres > QUEMARSE.umbral) jugador.semanasEstresAlto = semanas + 1;
  else if (e.estres < QUEMARSE.umbral - QUEMARSE.margenParaBajar) jugador.semanasEstresAlto = Math.max(0, semanas - QUEMARSE.bajaPorSemana);
}

/** Quemarse: con estrés alto muchas semanas, chance por semana de quemarse (parate o dejar). */
export function riesgoDeQuemarse(jugador) {
  const semanas = jugador.semanasEstresAlto ?? 0;
  if (semanas < QUEMARSE.semanasMinimas) return 0;
  return Math.min(QUEMARSE.chanceMaxima, (semanas - QUEMARSE.semanasMinimas + 1) * QUEMARSE.chancePorSemana);
}
