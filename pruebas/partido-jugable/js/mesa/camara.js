// De metros a la pantalla, con la cámara con que se sacó cada foto de la portada (interfaz/prototipos/portada-01/medidas.js). Un punto es { x, y, z } como en lugar.js: `x` a la
// derecha, `y` hacia el rival y `z` desde el piso. La mesa de las fotos no tiene las proporciones reales, así que cada foto lleva su escala.
// `cerca` aprieta el lado del usuario: el final de su mesa queda abajo de la foto y las pelotas largas no se verían.

import { CAMARA } from '../../../../interfaz/prototipos/portada-01/medidas.js';
import { MESA } from '../../../../interfaz/prototipos/partido-01/lugar.js';

const FOTOS = {
  pc: { ancho: 1280, alto: 720, mesa: 9.6, mitad: 6.2, altura: 6.57, cerca: 0.62, cinta: [270, 287] },
  celular: { ancho: 430, alto: 800, mesa: 3.9, mitad: 4.3, altura: 3.86, cerca: 0.58, cinta: [342, 351] },
};

export function crearCamara(vista) {
  const f = FOTOS[vista]; const m = CAMARA[vista]; const ex = f.mesa / MESA.ancho; const ey = f.mitad / (MESA.largo / 2);
  return {
    ...f, vista,
    /** @returns {{ x: number, y: number, metro: number }} el lugar en la pantalla y cuántos píxeles mide ahí un metro */
    ver({ x, y, z = MESA.alto }) {
      const p = [x * ex, (y < 0 ? y * f.cerca : y) * ey, (z - MESA.alto) * f.altura, 1]; const [a, b, c] = [0, 4, 8].map((i) => p.reduce((s, v, k) => s + v * m[i + k], 0));
      return { x: (a / c) * f.ancho, y: (b / c) * f.alto, metro: (m[0] / c) * f.ancho * ex };
    },
  };
}
