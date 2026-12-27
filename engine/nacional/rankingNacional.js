// Ranking Nacional de la FATM (Reglamento FATM 2026 - Sistema de Puntaje, punto 4, y la planilla de octubre
// 2026). Diseño del 10/12/2026 (registro del proyecto: Decisiones).
// - Rankings individuales de Menores (Sub-11 a Sub-23) y Todo Competidor de cada rama, e individuales y de
//   parejas Senior. Las categorías Senior son las del juego (Maxi-X); las de dobles Senior del Abierto
//   (Senior +X) cuentan en la Maxi de la misma edad.
// - Suman el Campeonato Argentino, el Abierto de la República, los Grand Prix, los Challenger y los Regionales
//   Abiertos (los de las otras afiliadas y las Súper Series de FeTeMBA que valen como Regional), según la fase
//   alcanzada y la escala de cada torneo.
// - Menores y Todo Competidor: cada torneo reemplaza a su edición del año anterior y al terminar el año quedan
//   solo los de ese año (4.1). Computan los mejores puntajes por tipo de torneo; los demás quedan divididos por
//   1000 (4.7).
// - Senior: todos los puntajes del año, y al empezar el año siguiente vuelven a 0 (4.2).
// - Desempate: más resultados en las mejores fases (4.8.2).
// - Puntos promedio (punto 5): quien se pierde el evento por estar con la Selección recibe, en cada categoría
//   individual del evento donde ya tiene resultados, la suma de sus mejores posiciones pasadas a la escala del evento
//   dividida por la cantidad que cuenta (RANKING_NACIONAL.promedio), hasta un máximo por categoría y año.

import { RANKING_NACIONAL as R, SUPER_SERIES_REGIONALES as SSR } from '../../data/rankingNacional.js';
import { CATEGORIAS, edadDeTemporada, puedeJugarCategoria } from '../../data/categorias.js';

/** Estado del ranking: los resultados que están en la grilla y las tablas calculadas por categoría. */
export function crearEstadoRankingNacional() {
  return { resultados: [], tablas: {} };
}

/** Si una categoría del ranking es Senior (individual Maxi o parejas Senior). */
export function esCategoriaSenior(categoria) {
  return categoria.startsWith('maxi') || categoria.startsWith('parejas-');
}

/**
 * Suma un evento al ranking: reemplaza su edición anterior y recalcula las tablas de las categorías que tocó.
 * @param {object} estado mundo.rankingNacional
 * @param {object} evento { tipo (clave de la escala), id (el mismo para cada edición), anio, semana,
 *   competencias: Array<{ categoria, posiciones: Array<{ participante, fase }> }>, conPromedio: ids de quienes se lo
 *   pierden por estar con la Selección }
 */
export function registrarEventoEnRanking(estado, { tipo, id, anio, semana, competencias, conPromedio = [] }) {
  const escala = R.escala[tipo];
  const tocadas = new Set(estado.resultados.filter((r) => r.evento === id).map((r) => r.categoria));
  estado.resultados = estado.resultados.filter((r) => r.evento !== id);
  for (const { categoria, posiciones } of competencias) {
    for (const { participante, fase } of posiciones) {
      const puntos = fase ? escala[fase - 1] : undefined;
      if (!puntos) continue;
      estado.resultados.push({ participante, categoria, tipo, evento: id, anio, semana, fase, puntos });
      tocadas.add(categoria);
    }
  }
  const categoriasDelEvento = new Set(competencias.map((c) => c.categoria).filter((c) => !c.startsWith('parejas-')));
  for (const participante of conPromedio) {
    for (const categoria of categoriasDelEvento) {
      const promedio = puntosPromedio(estado, participante, categoria, escala, anio);
      if (!promedio) continue;
      estado.resultados.push({ participante, categoria, tipo, evento: id, anio, semana, fase: null, puntos: promedio, promedio: true });
      tocadas.add(categoria);
    }
  }
  for (const categoria of tocadas) recalcularTabla(estado, categoria);
}

/**
 * Puntos promedio de un participante en una categoría (punto 5): sus mejores posiciones (las que tiene, hasta las
 * que cuentan) pasadas a la escala del evento, divididas por las que cuentan. Nada si no tiene resultados o ya
 * recibió el máximo de promedios del año en esa categoría.
 */
function puntosPromedio(estado, participante, categoria, escala, anio) {
  const { mejoresPosiciones, maximoPorCategoria } = R.promedio;
  const suyos = estado.resultados.filter((r) => r.participante === participante && r.categoria === categoria);
  if (suyos.filter((r) => r.promedio && r.anio === anio).length >= maximoPorCategoria) return 0;
  const fases = suyos.filter((r) => !r.promedio).map((r) => r.fase).sort((a, b) => a - b).slice(0, mejoresPosiciones);
  if (!fases.length) return 0;
  const suma = fases.reduce((s, fase) => s + (escala[fase - 1] ?? 0), 0);
  return Math.round((suma / mejoresPosiciones) * 10) / 10;
}

/**
 * Fin de año: en Menores y Todo Competidor quedan solo los torneos del año que terminó (4.1.1); en Senior empieza
 * la temporada nueva desde 0 (4.2.2).
 */
export function cerrarAnioRanking(estado, anioQueTermina) {
  const tocadas = new Set(estado.resultados.map((r) => r.categoria));
  estado.resultados = estado.resultados.filter((r) => !esCategoriaSenior(r.categoria) && r.anio >= anioQueTermina);
  for (const categoria of tocadas) recalcularTabla(estado, categoria);
}

/**
 * Tabla de una categoría, ordenada: [{ participante, total }]. Los puntos quedan aunque el jugador pase de
 * categoría por edad (siguen en la grilla hasta fin de año); con edadDe, la tabla de Menores deja solo a los que
 * todavía pueden jugarla (la que se usa para convocar o para ver el puesto de alguien).
 * @param {object} [op]
 * @param {function} [op.edadDe] (id) => edad del participante (undefined si no se conoce: queda)
 * @param {number} [op.semana] la semana de hoy (para la edad de la temporada)
 */
export function tablaDelRanking(estado, categoria, { edadDe = null, semana = 1 } = {}) {
  const tabla = estado.tablas[categoria] ?? [];
  const base = categoria.slice(0, categoria.lastIndexOf('-'));
  if (!edadDe || CATEGORIAS[base]?.grupo !== 'menores') return tabla;
  return tabla.filter((f) => {
    const edad = edadDe(f.participante);
    return edad === undefined || puedeJugarCategoria(base, edadDeTemporada(edad, semana));
  });
}

/** Puesto (1 el primero) y total de un participante en una categoría; null si no figura. op: ver tablaDelRanking. */
export function puestoEnElRanking(estado, categoria, participante, op = {}) {
  const tabla = tablaDelRanking(estado, categoria, op);
  const i = tabla.findIndex((f) => f.participante === participante);
  return i < 0 ? null : { puesto: i + 1, total: tabla[i].total };
}

/** Deja a un participante con un solo resultado de esos puntos en una categoría (para las vidas de prueba; ver engine/vidaDePrueba/editar.js). */
export function ponerPuestoNacional(estado, categoria, participante, { puntos, anio, semana }) {
  estado.resultados = estado.resultados.filter((r) => r.categoria !== categoria || r.participante !== participante);
  estado.resultados.push({ participante, categoria, tipo: 'abiertoRepublica', evento: 'vidaDePrueba', anio, semana, fase: 1, puntos });
  recalcularTabla(estado, categoria);
}

/**
 * La grilla de un participante en una categoría: los resultados que computan enteros y los que quedan divididos
 * por 1000 (cada uno con tipo, evento, anio, semana, fase y puntos).
 */
export function grillaDelParticipante(estado, categoria, participante) {
  const resultados = estado.resultados.filter((r) => r.categoria === categoria && r.participante === participante);
  return esCategoriaSenior(categoria) ? { computados: resultados, ocultos: [] } : separarComputables(resultados);
}

/**
 * Competencias de un evento FATM (Campeonato Argentino o torneo abierto) que suman al ranking: el individual
 * (menos equipos y mixto) y los dobles Senior.
 * @param {Array<string>} [sinRanking] ids de los que juegan y no figuran: los del lugar de un Regional (a los demás les queda el puesto que sacaron)
 */
export function competenciasFatmParaRanking(competencias, sinRanking = []) {
  const noFigura = new Set(sinRanking);
  const lista = [];
  for (const c of competencias) {
    if (c.noSeJugo) continue;
    if (c.modalidad === 'individual') {
      const categoria = { honor: 'tc-m', 'mayores-f': 'tc-f' }[c.clave] ?? c.clave;
      lista.push({ categoria, posiciones: c.posiciones.filter((p) => !noFigura.has(p.id)).map((p) => ({ participante: p.id, fase: p.fase })) });
    } else if (c.modalidad === 'dobles' && /^(maxi|senior)\d+-/.test(c.clave)) {
      const categoria = `parejas-${c.clave.replace('senior', 'maxi')}`;
      lista.push({ categoria, posiciones: c.posiciones.map((p) => ({ participante: claveDePareja(p.ids), fase: p.fase })) });
    }
  }
  return lista;
}

/**
 * Cuadros de una Súper Serie de FeTeMBA que vale como Regional Abierto: los de Menores en su categoría, y en el
 * Todo Competidor la División de Honor (caballeros) y Damas mayores. Fase: la ronda de la llave; quien queda
 * afuera en la zona, un escalón debajo de la primera ronda. Los que faltaron a la fecha no figuran.
 * @param {Array} torneos los de la fecha (jugarFecha)
 * @param {function} sexoDe (id) => 'm' o 'f'
 */
export function competenciasSuperSerieParaRanking(torneos, sexoDe) {
  const lista = [];
  for (const t of torneos) {
    const esTc = t.claveCarrera === SSR.divisionTodoCompetidor || t.categoria === SSR.categoriaDamasTodoCompetidor;
    if (!esTc && !t.categoria) continue;
    const enLlave = t.posiciones.filter((p) => !p.puesto.endsWith('de zona'));
    const faseZona = Math.max(...enLlave.map((p) => p.nivel)) + 1;
    const porCategoria = new Map();
    for (const p of t.posiciones) {
      if (p.wo) continue;
      const categoria = `${esTc ? 'tc' : t.categoria}-${sexoDe(p.id)}`;
      if (!porCategoria.has(categoria)) porCategoria.set(categoria, []);
      porCategoria.get(categoria).push({ participante: p.id, fase: p.puesto.endsWith('de zona') ? faseZona : p.nivel });
    }
    for (const [categoria, posiciones] of porCategoria) lista.push({ categoria, posiciones });
  }
  return lista;
}

/** Identificador de una pareja en el ranking (el mismo sin importar el orden). */
export function claveDePareja(ids) {
  return [...ids].sort().join('+');
}

function recalcularTabla(estado, categoria) {
  const porParticipante = new Map();
  for (const r of estado.resultados) {
    if (r.categoria !== categoria) continue;
    if (!porParticipante.has(r.participante)) porParticipante.set(r.participante, []);
    porParticipante.get(r.participante).push(r);
  }
  const senior = esCategoriaSenior(categoria);
  const filas = [...porParticipante].map(([participante, resultados]) => {
    const { computados, ocultos } = senior ? { computados: resultados, ocultos: [] } : separarComputables(resultados);
    const total = computados.reduce((s, r) => s + r.puntos, 0) + ocultos.reduce((s, r) => s + r.puntos, 0) / R.divisorOculto;
    const fases = resultados.filter((r) => !r.promedio).map((r) => r.fase).sort((a, b) => a - b);
    return { participante, total: Math.round(total * 1000) / 1000, fases };
  });
  filas.sort((a, b) => b.total - a.total || desempate(a.fases, b.fases));
  estado.tablas[categoria] = filas.map(({ participante, total }) => ({ participante, total }));
  if (!filas.length) delete estado.tablas[categoria];
}

/** Menores y Todo Competidor: por tipo de torneo, computan los mejores (R.computan); el resto queda oculto. */
function separarComputables(resultados) {
  const computados = [];
  const ocultos = [];
  const porTipo = new Map();
  for (const r of resultados) {
    if (!porTipo.has(r.tipo)) porTipo.set(r.tipo, []);
    porTipo.get(r.tipo).push(r);
  }
  for (const [tipo, lista] of porTipo) {
    lista.sort((a, b) => b.puntos - a.puntos);
    computados.push(...lista.slice(0, R.computan[tipo]));
    ocultos.push(...lista.slice(R.computan[tipo]));
  }
  return { computados, ocultos };
}

/** Desempate (4.8.2): gana quien tiene más resultados en la mejor fase; si empatan, en la siguiente, y así. */
function desempate(fasesA, fasesB) {
  for (let i = 0; i < Math.max(fasesA.length, fasesB.length); i++) {
    if (fasesA[i] === fasesB[i]) continue;
    if (fasesA[i] === undefined) return 1;
    if (fasesB[i] === undefined) return -1;
    return fasesA[i] - fasesB[i];
  }
  return 0;
}
