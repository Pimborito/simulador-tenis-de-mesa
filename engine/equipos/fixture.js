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
 * Fechas que quedan de la etapa del evento, contando esta.
 * @param {object} evento del calendario (tipo, etapa, semana)
 * @param {boolean} [enElSemestre] contar solo las del mismo semestre (Liga); si no, las del año (Copa)
 */
export function fechasRestantes(evento, enElSemestre = false) {
  return EVENTOS_CALENDARIO.filter((e) => e.tipo === evento.tipo && e.etapa === evento.etapa && e.semana >= evento.semana
    && (!enElSemestre || semestreDe(e.semana) === semestreDe(evento.semana))).length;
}

/** Cuántas rondas de las que faltan se juegan en esta fecha (repartidas entre las fechas que quedan). */
export function rondasDeEstaFecha(faltan, fechas) {
  return Math.ceil(faltan / Math.max(1, fechas));
}
