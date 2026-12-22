// La pelota con estado (v0.62, etapa B del punto interactivo). Cada golpe del motor detallado deja una pelota con sus características:
// efecto e intensidad, velocidad, altura, profundidad y a dónde va (zona y zona fina). Es lo que el que devuelve recibe y lo que
// la interfaz puede animar. La `calidad` sigue siendo la medida de qué tan difícil es devolverla; desde las próximas versiones las
// demás características condicionan qué golpes sirven. Funciones puras: no gastan azar.

import { limitar } from '../util.js';

export const ZONAS_FINAS = ['anguloDerecho', 'derecha', 'codo', 'reves', 'anguloReves'];

/** Desde esta calidad un golpe a las puntas de la mesa sale en ángulo. */
const CALIDAD_DE_ANGULO = 0.62;

const redondear = (n) => Math.round(n * 100) / 100;

/** La zona fina de una pelota: el medio es el codo; en las puntas, una pelota muy buena sale en ángulo (más abierta). */
export function zonaFina(zona, calidad) {
  if (zona === 'medio') return 'codo';
  const angulo = calidad >= CALIDAD_DE_ANGULO;
  if (zona === 'derecha') return angulo ? 'anguloDerecho' : 'derecha';
  return angulo ? 'anguloReves' : 'reves';
}

/**
 * La pelota que deja un golpe bien ejecutado.
 * @param {object} golpe del catálogo (`data/golpes.js`), con su `pelota`
 * @param {number} calidad la calidad con que salió: una pelota mejor sale con más efecto y más rápida
 * @param {string} zona 'derecha' | 'medio' | 'reves'
 * @returns {{ efecto, intensidad, velocidad, altura, profundidad, zona, zonaFina, calidad }}
 */
export function crearPelota(golpe, calidad, zona) {
  const base = golpe.pelota;
  const factor = 0.85 + 0.3 * calidad;
  return {
    efecto: base.efecto,
    intensidad: base.efecto === 'ninguno' ? 0 : redondear(limitar(base.intensidad * factor, 0, 1)),
    velocidad: redondear(limitar(base.velocidad * factor, 0, 1)),
    altura: base.altura,
    profundidad: base.profundidad,
    zona,
    zonaFina: zonaFina(zona, calidad),
    calidad: redondear(calidad),
  };
}
