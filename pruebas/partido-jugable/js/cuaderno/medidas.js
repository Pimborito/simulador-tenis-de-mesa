// Las medidas del dibujo de la mesa en cada hoja. En el celular va más ancha y más corta, para que entre casi todo el ancho.

import { MESA } from '../../../../interfaz/prototipos/partido-01/lugar.js';

const HOJAS = {
  pc: { ancho: 328, alto: 520, izquierda: 30, derecha: 298, arriba: 62, abajo: 458, afuera: 30, lado: [40, 31], letra: 13.5 }, // `afuera`: cuánto ocupa un metro fuera de la mesa
  celular: { ancho: 364, alto: 342, izquierda: 44, derecha: 320, arriba: 46, abajo: 298, afuera: 12, lado: [41, 25], letra: 14.5 },
};
const BORDE = MESA.largo / 2; const ORILLA = 13; // cuánto se separa de la mesa lo que está afuera

export function medidasDe(vista) {
  const h = HOJAS[vista]; const centro = (h.izquierda + h.derecha) / 2;
  return {
    ...h, centro, caja: `0 0 ${h.ancho} ${h.alto}`, red: (h.arriba + h.abajo) / 2,
    /** De metros (los de lugar.js) a la hoja. */
    enLaHoja({ x, y }) {
      const dentro = Math.max(-BORDE, Math.min(BORDE, y)); const sobra = y - dentro;
      return [centro + x * ((h.derecha - h.izquierda) / MESA.ancho), h.arriba + ((BORDE - dentro) / MESA.largo) * (h.abajo - h.arriba) - sobra * h.afuera - Math.sign(sobra) * ORILLA];
    },
  };
}
