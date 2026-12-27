// Tabla de una zona (Liga de Equipos, Copa de Clubes y ligas de Europa): 2 puntos la serie ganada, 1 la perdida, 0 el W.O.
// Desempates del reglamento, en orden: diferencia de partidos, series entre los empatados, partidos entre
// ellos, sets (todos y entre ellos), tantos (todos y entre ellos) y sorteo. Cada criterio se aplica al
// grupo que sigue empatado; si separa a algunos, los que quedan empatados vuelven a empezar por el siguiente.

import { PUNTOS_SERIE } from '../../data/series.js';

/**
 * Ordena los equipos de una zona.
 * @param {Array<string>} equipoIds
 * @param {Array} series resultados de jugarSerie de la zona: { ids: [a, b], ganador, wo, partidos: [pa, pb],
 *   sets: [sa, sb], tantos: [ta, tb] }
 * @returns {Array<string>} ids ordenados
 */
export function ordenarZona(equipoIds, series, azar) {
  const puntos = (id) => series.reduce((s, x) => s + puntosDeSerie(x, id), 0);
  const grupos = agrupar(equipoIds, puntos);
  return grupos.flatMap((g) => desempatar(g, series, 0, azar));
}

/** Para ordenar una zona sin terminar: los que siguen iguales después de todos los desempates quedan como están (el sorteo es al cerrarla). */
export const SIN_SORTEO = { mezclar: (iguales) => iguales };

/**
 * Los renglones de la tabla de una zona, ya ordenada.
 * @param {Array<string>} orden ids de los equipos (ver ordenarZona)
 * @returns {Array<{ equipoId, puesto, jugados, ganados, perdidos, puntos }>}
 */
export function renglonesDeLaTabla(orden, series) {
  return orden.map((id, i) => {
    const suyas = series.filter((s) => s.ids.includes(id));
    const ganados = suyas.filter((s) => s.ganador !== null && s.ids[s.ganador] === id).length;
    return { equipoId: id, puesto: i + 1, jugados: suyas.length, ganados, perdidos: suyas.length - ganados, puntos: suyas.reduce((total, s) => total + puntosDeSerie(s, id), 0) };
  });
}

/** Puntos de la tabla que le da una serie a un equipo. */
export function puntosDeSerie(serie, id) {
  const lado = serie.ids.indexOf(id);
  if (lado < 0) return 0;
  if (serie.wo !== null && serie.wo !== undefined) return serie.wo === lado || serie.wo === 'ambos' ? PUNTOS_SERIE.wo : PUNTOS_SERIE.ganada;
  return serie.ganador === lado ? PUNTOS_SERIE.ganada : PUNTOS_SERIE.perdida;
}

// Criterios: (id, series del grupo, todas las series) => valor (más es mejor).
const CRITERIOS = [
  (id, _, todas) => diferencia(todas, id, 'partidos'),
  (id, entre) => entre.reduce((s, x) => s + (ganoSerie(x, id) ? 1 : 0), 0),
  (id, entre) => diferencia(entre, id, 'partidos'),
  (id, _, todas) => diferencia(todas, id, 'sets'),
  (id, entre) => diferencia(entre, id, 'sets'),
  (id, _, todas) => diferencia(todas, id, 'tantos'),
  (id, entre) => diferencia(entre, id, 'tantos'),
];

function desempatar(grupo, series, desde, azar) {
  if (grupo.length === 1) return grupo;
  if (desde >= CRITERIOS.length) return azar.mezclar(grupo); // sorteo
  const entre = series.filter((s) => grupo.includes(s.ids[0]) && grupo.includes(s.ids[1]));
  const valor = (id) => CRITERIOS[desde](id, entre, series);
  const subgrupos = agrupar(grupo, valor);
  if (subgrupos.length === 1) return desempatar(grupo, series, desde + 1, azar);
  return subgrupos.flatMap((g) => desempatar(g, series, 0, azar));
}

/** Agrupa por un valor, de mayor a menor. */
function agrupar(ids, valor) {
  const valores = new Map(ids.map((id) => [id, valor(id)]));
  const distintos = [...new Set(valores.values())].sort((a, b) => b - a);
  return distintos.map((v) => ids.filter((id) => valores.get(id) === v));
}

function diferencia(series, id, campo) {
  let total = 0;
  for (const s of series) {
    const lado = s.ids.indexOf(id);
    if (lado >= 0) total += s[campo][lado] - s[campo][1 - lado];
  }
  return total;
}

function ganoSerie(serie, id) {
  return puntosDeSerie(serie, id) === PUNTOS_SERIE.ganada;
}
