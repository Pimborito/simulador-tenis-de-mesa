// Rating FATM (Reglamento FATM 2026 - Sistema de Puntaje, punto 3): el rating oficial de la FATM, aparte del
// rating interno del juego (elo), que mide la fuerza real. Se mueve solo con los partidos de individual de los
// torneos nacionales (Campeonato Argentino, Abierto, Grand Prix y Challenger; no los Regionales) y se
// actualiza al terminar cada evento, con los ratings que todos tenían al empezar (3.7). Siembra los grupos y
// las llaves de todos los torneos FATM (Reglamento de Competencias 11.1 y 11.2).
// - Un jugador nuevo recibe la base en su primer torneo nacional (3.6), o el rating de su nivel si sus
//   antecedentes muestran un nivel notablemente superior (3.6.1).
// - Los que ya compiten al empezar la partida arrancan con el rating de su nivel (ver asignarRatingsIniciales).

import { RATING_FATM as R } from '../../data/rankingNacional.js';
import { nivelGeneral } from '../jugador.js';

/** Rating que corresponde al nivel de juego de un jugador (la escala de RATING_FATM.porNivel). */
function ratingDeNivel(jugador) {
  const { nivelDesde, puntosPorNivel } = R.porNivel;
  return Math.round(R.base + Math.max(0, nivelGeneral(jugador) - nivelDesde) * puntosPorNivel);
}

/** Rating con el que entra un jugador nuevo: la base, o el de su nivel si lo supera con claridad (3.6.1). */
function ratingDeEntrada(jugador) {
  const porNivel = ratingDeNivel(jugador);
  return porNivel - R.base >= R.margenAntecedentes ? porNivel : R.base;
}

/** Rating para sembrar: el suyo, o el que recibiría al entrar si todavía no jugó un torneo nacional. */
export function ratingParaSembrar(jugador) {
  return jugador.ratingFatm ?? ratingDeEntrada(jugador);
}

/** Al empezar la partida: los que ya compiten a nivel nacional tienen el rating de su nivel. */
export function asignarRatingsIniciales(jugadores) {
  for (const j of jugadores) j.ratingFatm = ratingDeNivel(j);
}

/**
 * Actualiza el Rating FATM con los singles de un evento (3.7): cada partido se calcula con los ratings del
 * comienzo del evento, y los nuevos reciben su rating de entrada antes de calcular. Los W.O. no cuentan.
 * @param {Array<{ partidos: Array, todoCompetidor: boolean }>} bloques los singles de cada competencia
 *   individual (como los guarda crearFuncionJugar) y si es Todo Competidor (ganar vale doble, 3.4)
 * @param {Map<string, object>} jugadoresPorId
 */
export function actualizarRatingFatm(bloques, jugadoresPorId) {
  const jugados = bloques.flatMap(({ partidos, todoCompetidor }) => partidos.filter((p) => !p.wo).map((p) => ({ p, todoCompetidor })));
  const inicial = new Map();
  for (const { p } of jugados) {
    for (const id of [p.aId, p.bId]) {
      const j = jugadoresPorId.get(id);
      if (!j || inicial.has(id)) continue;
      j.ratingFatm ??= ratingDeEntrada(j);
      inicial.set(id, j.ratingFatm);
    }
  }
  const variacion = new Map();
  for (const { p, todoCompetidor } of jugados) {
    const perdedorId = p.ganadorId === p.aId ? p.bId : p.aId;
    if (!inicial.has(p.ganadorId) || !inicial.has(perdedorId)) continue;
    const puntos = puntosDelPartido(inicial.get(p.ganadorId), inicial.get(perdedorId));
    const factor = todoCompetidor ? R.factorTodoCompetidor : R.factorResto;
    variacion.set(p.ganadorId, (variacion.get(p.ganadorId) ?? 0) + puntos * factor.ganado);
    variacion.set(perdedorId, (variacion.get(perdedorId) ?? 0) - puntos * factor.perdido);
  }
  for (const [id, delta] of variacion) {
    const j = jugadoresPorId.get(id);
    j.ratingFatm = Math.max(0, j.ratingFatm + delta);
  }
}

/** Puntos de un partido según la diferencia de rating y quién ganó (3.3). */
function puntosDelPartido(ratingGanador, ratingPerdedor) {
  const diferencia = Math.abs(ratingGanador - ratingPerdedor);
  const [, esperado, sorpresa] = R.tabla.findLast(([desde]) => diferencia >= desde);
  return ratingGanador >= ratingPerdedor ? esperado : sorpresa;
}
