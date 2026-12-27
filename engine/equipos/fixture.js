// Fixture de las competencias por equipos (Liga de Equipos y Copa de Clubes): rondas de todos contra todos
// y reparto de las rondas entre las fechas del calendario.

import { EVENTOS_CALENDARIO, SEMANA_INICIO_TEMPORADA } from '../../data/calendario.js';

/**
 * Rondas de todos contra todos por el método del círculo (con descanso si son impares).
 * @param {Array<string>} ids
 * @returns {Array<Array<[string, string]>>} cada ronda, con sus cruces [local, visitante]
 */
export function rondasTodosContraTodos(ids) {
  const lugares = ids.length % 2 ? [...ids, null] : [...ids];
  const n = lugares.length;
  const rondas = [];
  for (let r = 0; r < n - 1; r++) {
    const cruces = [];
    for (let i = 0; i < n / 2; i++) {
      const [a, b] = [lugares[i], lugares[n - 1 - i]];
      // Se alterna quién es local para que cada uno juegue parecido de local y de visitante.
      if (a && b) cruces.push((r + i) % 2 ? [b, a] : [a, b]);
    }
    rondas.push(cruces);
    lugares.splice(1, 0, lugares.pop());
  }
  return rondas;
}

/** Semestre de una semana del año: 1 (enero a junio) o 2 (julio a diciembre). */
export function semestreDe(semana) {
  return semana < SEMANA_INICIO_TEMPORADA ? 1 : 2;
}

/**
 * Las fechas del calendario que quedan de una etapa, contando la de la semana en que se pregunta.
 * @param {object} de { tipo, etapa, semana }: un evento del calendario o la semana de hoy
 * @param {boolean} [enElSemestre] solo las del mismo semestre (Liga); si no, las del año (Copa)
 */
export function fechasQueQuedan({ tipo, etapa, semana }, enElSemestre = false) {
  return EVENTOS_CALENDARIO.filter((e) => e.tipo === tipo && e.etapa === etapa && e.semana >= semana && (!enElSemestre || semestreDe(e.semana) === semestreDe(semana)));
}

/** Cuántas rondas de las que faltan se juegan en esta fecha (repartidas entre las fechas que quedan). */
export function rondasDeEstaFecha(faltan, fechas) {
  return Math.ceil(faltan / Math.max(1, fechas));
}

/**
 * Lo que le falta jugar a una zona, repartido como lo va a hacer el torneo.
 * @param {{ rondas: Array, siguiente: number }} zona
 * @param {Array} fechas las que quedan de la etapa (ver fechasQueQuedan)
 * @returns {Array<{ semana: number|null, cruces: Array<[string, string]> }>} semana: null si no quedan fechas (se completa en la primera de la etapa que sigue)
 */
export function loQueFaltaDeLaZona({ rondas, siguiente }, fechas) {
  const faltan = [];
  let desde = siguiente;
  fechas.forEach(({ semana }, i) => {
    const hasta = desde + rondasDeEstaFecha(rondas.length - desde, fechas.length - i);
    if (hasta > desde) faltan.push({ semana, cruces: rondas.slice(desde, hasta).flat() });
    desde = hasta;
  });
  return desde < rondas.length ? [...faltan, { semana: null, cruces: rondas.slice(desde).flat() }] : faltan;
}
