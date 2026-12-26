// Lo que se siente del partido: qué tan tenso es un punto y dónde se ganó o se perdió un set.

import { comoLlega } from './llegada.js';

/** Cuánto aprieta el punto que viene, por escalones: 0 uno más, 1 desde los ocho iguales, 2 desde los nueve iguales o si se juega un set, 3 se juega el partido. */
export function tensionDe([yo, el], enJuego) {
  if (enJuego) return enJuego.startsWith('Punto de partido') ? 3 : 2;
  return Math.max(0, Math.min(2, Math.min(yo, el) - 7));
}

/** Cuánto más lento va el lápiz en los puntos del usuario, según lo que aprieta. */
export const DEMORA = [1, 1.15, 1.45, 1.9];
/** Si el lápiz se frena antes de mostrar si la pelota entró: con el partido en juego, en los golpes que pueden no volver. Nunca solo en los que se fallan, que si no se sabría antes. */
export const seFrena = (tension, golpes, i) => tension === 3 && i > 0 && (golpes[i].resultado === 'error' || comoLlega(golpes[i - 1], golpes[i].posicion) === 2);

/** La diferencia después de cada punto, desde el lado del usuario. */
export function diferencias(puntos) { let van = 0; return puntos.map((p) => (van += p.ganoElUsuario ? 1 : -1)); }

const MINIMO = 3; // de cuánto tiene que ser la racha para marcarla
/** El tramo que más pesó para el que ganó: `{ desde, hasta }` (por número de punto), o null si fue parejo hasta el final. */
export function tramoClave(puntos, ganoElUsuario) {
  let mejor = { suma: 0 }; let desde = 0; let suma = 0;
  puntos.forEach((p, i) => {
    if (suma <= 0) { suma = 0; desde = i; }
    suma += p.ganoElUsuario === ganoElUsuario ? 1 : -1;
    if (suma >= mejor.suma && p.ganoElUsuario === ganoElUsuario) mejor = { suma, desde, hasta: i };
  });
  return mejor.suma >= MINIMO ? mejor : null;
}
