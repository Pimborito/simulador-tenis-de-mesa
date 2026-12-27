// Reputación y seguidores de cada jugador (data/reputacion.js). Sirve para todos: los del mundo, los padrones, las
// selecciones de América y la lista liviana del resto del mundo. El motor no sabe de dónde sale cada puesto de
// ranking: quien llama arma los componentes (ver componentesDeRanking en engine/internacional/mundoExterior.js).

import {
  AMBITOS, DESDE_RANKING, CASCADA, BONO_POR_CUADRO, IMPORTANCIA_DEL_TORNEO, PARTE_POR_PUESTO, PARTE_TITULO_EQUIPO,
  DIVISOR_PUNTOS_MUNDIALES, BONO_MEDALLAS,
  PARTE_LEGADO, OLVIDO_SEMANAL, TRIUNFO_SOBRE_FAMOSO, SEGUIDORES,
} from '../data/reputacion.js';
import { limitar, interpolar } from './util.js';

/** Reputación de un jugador nuevo: sin logros ni legado. */
export function crearReputacion() {
  const reputacion = { valores: {} };
  for (const ambito of AMBITOS) {
    reputacion[ambito] = { reciente: 0, legado: 0 };
    reputacion.valores[ambito] = 0;
  }
  return reputacion;
}

/** Reputación de un jugador en un ámbito (0 a 100), tal como quedó en la última actualización. */
export function reputacionEn(jugador, ambito) {
  return jugador.reputacion?.valores[ambito] ?? 0;
}

/** La mayor reputación de los tres ámbitos. */
export function famaMaxima(jugador) {
  return Math.max(...AMBITOS.map((a) => reputacionEn(jugador, a)));
}

/** Lo que da un puesto de ranking en un ámbito (null o sin puesto: 0). */
export function reputacionPorPuesto(ambito, puesto) {
  if (!puesto) return 0;
  const { maximo, escala, exponente } = DESDE_RANKING[ambito];
  return maximo / Math.pow(1 + (puesto - 1) / escala, exponente);
}

/** Suma un logro: una parte queda como legado y el resto es reciente. */
export function sumarLogro(jugador, ambito, bono, parteLegado = PARTE_LEGADO.titulo) {
  if (!jugador.reputacion || !(bono > 0)) return;
  const r = jugador.reputacion[ambito];
  r.legado += bono * parteLegado;
  r.reciente += bono * (1 - parteLegado);
}

/** Deja su reputación en un ámbito en ese valor, como algo reciente: con las semanas vuelve a la que le toca. */
export function ponerReputacion(jugador, ambito, valor) {
  jugador.reputacion[ambito].reciente += valor - reputacionEn(jugador, ambito);
  jugador.reputacion.valores[ambito] = valor;
}

/** Suma reputación que no se olvida a quien ya no juega y no pasa por `actualizarReputaciones` (el entrenador, v0.102.0): vale desde ya. */
export function sumarReputacionPermanente(jugador, ambito, puntos) {
  sumarLogro(jugador, ambito, puntos, 1);
  jugador.reputacion.valores[ambito] = redondear(limitar(jugador.reputacion.valores[ambito] + puntos));
}

/**
 * Bono por el podio de un cuadro de Argentina, según su fuerza y la importancia del torneo.
 * @param {Array} podio [campeón, finalista, semi, semi]
 * @param {string} tipo clave de IMPORTANCIA_DEL_TORNEO
 */
export function registrarPodio(podio, ambito, nivelDelCuadro, tipo) {
  const bono = interpolar(BONO_POR_CUADRO, nivelDelCuadro) * IMPORTANCIA_DEL_TORNEO[tipo];
  podio.forEach((jugador, i) => {
    if (jugador) sumarLogro(jugador, ambito, bono * PARTE_POR_PUESTO[Math.min(i, PARTE_POR_PUESTO.length - 1)]);
  });
}

/**
 * Bono por el podio de una competencia de equipos o de dobles: la mitad del de un individual (PARTE_TITULO_EQUIPO) para
 * cada integrante.
 * @param {Array<Array>} equipos los jugadores del campeón, del subcampeón y del tercero (puede faltar alguno)
 * @param {number} nivelDelCuadro la fuerza de la competencia (el nivel medio de los de arriba)
 */
export function registrarPodioDeEquipos(equipos, ambito, nivelDelCuadro, tipo) {
  const bono = interpolar(BONO_POR_CUADRO, nivelDelCuadro) * IMPORTANCIA_DEL_TORNEO[tipo] * PARTE_TITULO_EQUIPO;
  equipos.forEach((integrantes, i) => {
    for (const jugador of integrantes ?? []) sumarLogro(jugador, ambito, bono * PARTE_POR_PUESTO[Math.min(i, PARTE_POR_PUESTO.length - 1)]);
  });
}

/**
 * Bono de un torneo de afuera: los puntos de ranking ganados y, en los torneos con medallas, la medalla (que queda
 * casi toda como legado). puesto: 1 campeón, 2 finalista, 3 semifinal.
 * @param {string} tipoPuntos clave de BONO_MEDALLAS (si el torneo da medallas)
 * @param {number} [parteMedalla] parte de la medalla (dobles y equipos dan menos que el individual)
 */
export function registrarResultadoInternacional(jugador, { puntos = 0, tipoPuntos, puesto, parteMedalla = 1 }) {
  sumarLogro(jugador, 'internacional', puntos / DIVISOR_PUNTOS_MUNDIALES);
  const medallas = BONO_MEDALLAS[tipoPuntos];
  if (medallas && puesto <= 3) sumarLogro(jugador, 'internacional', medallas[puesto - 1] * parteMedalla, PARTE_LEGADO.medalla);
}

/** Ganarle a alguien bastante más famoso en ese ámbito suma algo de fama. */
export function registrarTriunfo(ganador, perdedor, ambito) {
  const { margen, factor, tope } = TRIUNFO_SOBRE_FAMOSO;
  const diferencia = reputacionEn(perdedor, ambito) - reputacionEn(ganador, ambito);
  if (diferencia > margen) sumarLogro(ganador, ambito, Math.min(tope, (diferencia - margen) * factor));
}

/**
 * Cierre de la semana: la parte reciente se va olvidando, se recalculan los valores con los componentes de ranking
 * de hoy y los seguidores se acercan a su objetivo.
 * @param {Array} jugadores
 * @param {function} componentesDe (jugador) => { local, nacional, internacional } lo que da el ranking hoy
 */
export function actualizarReputaciones(jugadores, componentesDe) {
  for (const j of jugadores) {
    if (!j.reputacion) continue;
    for (const ambito of AMBITOS) j.reputacion[ambito].reciente *= OLVIDO_SEMANAL;
    calcularValores(j, componentesDe(j));
    acercarSeguidores(j);
  }
}

/** Al empezar la partida: reputación de lo que dice el ranking y seguidores cerca de su objetivo. */
export function iniciarReputaciones(jugadores, componentesDe) {
  for (const j of jugadores) {
    if (!j.reputacion) continue;
    calcularValores(j, componentesDe(j));
    j.seguidores = Math.round(objetivoDeSeguidores(j) * SEGUIDORES.inicialPorFama);
  }
}

function calcularValores(j, componentes) {
  const r = j.reputacion;
  const propio = (ambito) => (componentes[ambito] ?? 0) + r[ambito].reciente + r[ambito].legado;
  const internacional = limitar(propio('internacional'));
  const nacional = limitar(propio('nacional') + internacional * CASCADA.nacionalDesdeInternacional);
  const local = limitar(propio('local') + nacional * CASCADA.localDesdeNacional);
  r.valores = { local: redondear(local), nacional: redondear(nacional), internacional: redondear(internacional) };
}

/** La fama de redes de un jugador (0 a 100): la mayor reputación de cada ámbito por su peso (ser famoso afuera pesa más). */
export function famaDeRedes(j) {
  return Math.max(...AMBITOS.map((a) => reputacionEn(j, a) * SEGUIDORES.pesoPorAmbito[a]));
}

/**
 * Los seguidores a los que tiende un jugador. `famaMinima` es la de afuera de la cancha (el prestigio del entrenador) y `alcance`
 * (v0.41, de quien publica; ver engine/redes/) multiplica el resultado.
 */
export function objetivoDeSeguidores(j, famaMinima = 0) {
  const { base, maximo, exponente } = SEGUIDORES;
  const fama = Math.max(famaDeRedes(j), famaMinima);
  return (base + maximo * Math.pow(fama / 100, exponente)) * (j.alcance ?? 1);
}

/** Los seguidores se acercan a su objetivo: suben rápido y bajan lento. */
export function acercarSeguidores(j, famaMinima = 0) {
  const { sube, baja } = SEGUIDORES.acercamientoSemanal;
  const objetivo = objetivoDeSeguidores(j, famaMinima);
  const actual = j.seguidores ?? 0;
  j.seguidores = Math.round(actual + (objetivo - actual) * (objetivo > actual ? sube : baja));
}

const redondear = (x) => Math.round(x * 10) / 10;
