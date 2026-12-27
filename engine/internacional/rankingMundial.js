// Ranking mundial (data/internacional/rankingMundial.js): uno de mayores y uno por categoría juvenil, por rama. Suma
// los mejores resultados del último año (8 en mayores y 10 en juveniles, como mucho un continental). Se guarda tal
// cual en la partida: resultados por lista y por jugador, y las tablas ordenadas de la última actualización.

import { REGLAS_RANKING, CATEGORIAS_JUVENILES } from '../../data/internacional/rankingMundial.js';

export const LISTAS_RANKING = ['mayores', ...Object.keys(CATEGORIAS_JUVENILES)];

export function crearEstadoRankingMundial() {
  const vacio = () => Object.fromEntries(LISTAS_RANKING.map((l) => [l, {}]));
  return {
    resultados: vacio(), // lista → id → [{ puntos, semana, continental, evento }]
    tablas: Object.fromEntries(LISTAS_RANKING.map((l) => [l, { m: [], f: [] }])), // lista → rama → [{ id, puntos }]
    puestos: vacio(), // lista → id → puesto
  };
}

/** Anota los puntos de un torneo. semana: semana absoluta (año × 52 + semana). */
export function registrarResultadoMundial(estado, lista, id, { puntos, semana, continental = false, evento }) {
  if (!(puntos > 0)) return;
  (estado.resultados[lista][id] ??= []).push({ puntos, semana, continental, evento });
}

/**
 * Recalcula las tablas con los resultados vigentes. Los vencidos se borran.
 * @param {function} datosDe (id) => { sexo, edad } | null (null: ya no juega, sale del ranking)
 */
export function recalcularRankingMundial(estado, semanaActual, datosDe) {
  for (const lista of LISTAS_RANKING) {
    const reglas = lista === 'mayores' ? REGLAS_RANKING.mayores : REGLAS_RANKING.juveniles;
    const edadMaxima = CATEGORIAS_JUVENILES[lista]?.edadMaxima ?? Infinity;
    const filas = { m: [], f: [] };
    for (const [id, resultados] of Object.entries(estado.resultados[lista])) {
      const vigentes = resultados.filter((r) => semanaActual - r.semana < reglas.semanasDeValidez);
      const datos = datosDe(id);
      if (!vigentes.length || !datos) { delete estado.resultados[lista][id]; continue; }
      estado.resultados[lista][id] = vigentes;
      if (datos.edad > edadMaxima) continue;
      filas[datos.sexo].push({ id, puntos: totalDeRanking(vigentes, reglas) });
    }
    estado.puestos[lista] = {};
    for (const sexo of ['m', 'f']) {
      filas[sexo].sort((a, b) => b.puntos - a.puntos);
      estado.tablas[lista][sexo] = filas[sexo];
      filas[sexo].forEach((f, i) => { estado.puestos[lista][f.id] = i + 1; });
    }
  }
}

/** Los mejores resultados, con como mucho los continentales que permite la regla. */
function totalDeRanking(resultados, { mejores, maximoContinentales }) {
  let continentales = 0;
  let total = 0;
  let contados = 0;
  for (const r of [...resultados].sort((a, b) => b.puntos - a.puntos)) {
    if (contados >= mejores) break;
    if (r.continental) {
      if (continentales >= maximoContinentales) continue;
      continentales += 1;
    }
    total += r.puntos;
    contados += 1;
  }
  return total;
}

/** Puesto de un jugador en una lista (null si no figura). */
export function puestoMundial(estado, lista, id) {
  return estado.puestos[lista][id] ?? null;
}

/** Deja a un jugador con un solo resultado de esos puntos y lo ubica en la tabla de su rama (para las vidas de prueba; ver engine/vidaDePrueba/editar.js). */
export function ponerPuestoMundial(estado, lista, { id, sexo }, { puntos, semana }) {
  estado.resultados[lista][id] = [{ puntos, semana, continental: false, evento: 'Vida de prueba' }];
  const tabla = [...estado.tablas[lista][sexo].filter((f) => f.id !== id), { id, puntos }].sort((a, b) => b.puntos - a.puntos);
  estado.tablas[lista][sexo] = tabla;
  tabla.forEach((f, i) => { estado.puestos[lista][f.id] = i + 1; });
}

/** Tabla de una lista y rama: [{ id, puntos }], ordenada. */
export function tablaMundial(estado, lista, sexo) {
  return estado.tablas[lista][sexo];
}
