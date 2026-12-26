// Lo que se siente del partido: qué tan tenso es un punto y dónde se ganó o se perdió un set.

/** Cuánto aprieta el punto que viene: 0 uno más, 1 se juega un set o están muy justos, 2 se juega el partido. */
export function tensionDe([yo, el], enJuego) {
  if (enJuego) return enJuego.startsWith('Punto de partido') ? 2 : 1;
  return Math.min(yo, el) >= 9 ? 1 : 0;
}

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
