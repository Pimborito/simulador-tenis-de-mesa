// Los momentos importantes de un partido visto desde un lado (v0.167.0): cuándo conviene entrar a jugarlo o dejar de saltear. Es aparte de
// `esPuntoImportante` (presion.js), que mira un punto suelto: acá importa que se pueda definir el partido. No gasta azar. Los números, en data/partidoEnVivo.js.

import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';

/**
 * Qué momento es este, con el marcador antes de jugar el punto: `parejoAlFinal` (alguno de los dos está a un set de ganar y el set llega parejo al final),
 * `rivalAUnSet` (el rival está a un set de ganar el partido) o `null`.
 * @param {{ marcador: number[], setsGanados: number[] }} sit por lado, como lo lleva el motor
 * @param {number} lado el del usuario
 * @param {number} mejorDe 3, 5 o 7
 */
export function momentoDe({ marcador, setsGanados }, lado, mejorDe) {
  const aUnSet = Math.ceil(mejorDe / 2) - 1;
  const rival = setsGanados[1 - lado] === aUnSet;
  if (!rival && setsGanados[lado] !== aUnSet) return null;
  const { puntosJugados, diferencia } = PARTIDO_EN_VIVO.momentos.parejoAlFinal;
  const [a, b] = marcador;
  if (a + b >= puntosJugados && Math.abs(a - b) <= diferencia) return 'parejoAlFinal';
  return rival ? 'rivalAUnSet' : null;
}

/** Un recuerdo de los momentos ya vistos en un partido: cada uno cuenta una sola vez por set. `(momento, set)` dice si es nuevo. */
export function crearMomentosVistos() {
  const vistos = new Set();
  return (momento, set) => {
    const clave = `${set}:${momento}`;
    if (!momento || vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  };
}
