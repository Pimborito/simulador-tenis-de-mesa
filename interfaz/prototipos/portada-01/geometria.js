// De la mesa a la pantalla: qué foto se ve, dónde cae un punto de la mesa y cómo se apoya un rectángulo en cuatro puntos.
import { CAMARA } from './medidas.js';

export const vista = () => (innerWidth > innerHeight ? 'pc' : 'celular');

/** El punto (x, y, z) de la mesa, en partes de la foto. `escala` es cuánto mide ahí una unidad de la mesa, en anchos de foto. */
export function proyectar(x, y, z = 0, cual = vista()) {
  const m = CAMARA[cual], fila = (i) => m[i] * x + m[i + 1] * y + m[i + 2] * z + m[i + 3], c = fila(8);
  return { x: fila(0) / c, y: fila(4) / c, escala: m[0] / c };
}

/** La matriz que lleva un rectángulo de `w` × `h` a cuatro puntos: arriba a la izquierda, arriba a la derecha, abajo a la izquierda y abajo a la derecha. */
export function apoyar(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x3, dx2 = x2 - x3, sx = x0 - x1 + x3 - x2, dy1 = y1 - y3, dy2 = y2 - y3, sy = y0 - y1 + y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x2 - x0 + k * x2) / h, (y2 - y0 + k * y2) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}

/** Apoya un elemento de `w` × `h` en cuatro puntos dados en partes de la escena. */
export function apoyarEn(elemento, w, h, puntas, escena) { elemento.style.transform = apoyar(w, h, puntas.map(([x, y]) => [x * escena.clientWidth, y * escena.clientHeight])); }
