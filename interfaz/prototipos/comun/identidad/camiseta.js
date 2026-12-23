// La camiseta de un club nuevo: un patrón y tres colores. Pinta el mapa del patrón con los colores y lo multiplica por la tela con sus pliegues (ver `placard-01/taller/patrones.py`).

import { COLORES } from './colores.js';

export const PATRONES = {
  lisa: 'Lisa', bastones: 'Bastones', finas: 'Rayas finas', aros: 'Aros', banda: 'Banda', faja: 'Faja', mitades: 'Mitades', cuartos: 'Cuartos', uve: 'En V', mangas: 'Mangas', costados: 'Costados', rayo: 'Rayo',
};
const [ANCHO, ALTO] = [590, 1020];
// Cuánto oscurece o aclara cada gris de la tela: 200 es el de la tela al sol y deja el color como en la paleta; el exponente marca los pliegues.
const SOMBRA = Float32Array.from({ length: 256 }, (_, gris) => (gris / 200) ** 1.35);

const pixeles = new Map();
/** Los píxeles de una imagen, que se baja una sola vez. */
function leer(nombre) {
  if (!pixeles.has(nombre)) {
    pixeles.set(nombre, (async () => {
      const imagen = new Image(); imagen.src = new URL(`./imagenes/${nombre}.webp`, import.meta.url); await imagen.decode();
      const lienzo = new OffscreenCanvas(ANCHO, ALTO).getContext('2d'); lienzo.drawImage(imagen, 0, 0);
      return lienzo.getImageData(0, 0, ANCHO, ALTO).data;
    })());
  }
  return pixeles.get(nombre);
}
const partes = (clave) => { const n = parseInt(COLORES[clave][1].slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/**
 * @param {HTMLCanvasElement} lienzo
 * @param {{ patron: string, colores: [string, string, string] }} camiseta el color principal, el segundo y el de cuello, puños y vivos
 */
export async function pintarCamiseta(lienzo, { patron, colores }) {
  const [tela, mapa] = await Promise.all([leer('tela'), leer(patron)]);
  const [uno, dos, tres] = colores.map(partes);
  const foto = new ImageData(ANCHO, ALTO);
  for (let i = 0; i < tela.length; i += 4) {
    const [a, b, c] = [mapa[i] / 255, mapa[i + 1] / 255, mapa[i + 2] / 255];
    const percha = Math.max(0, 1 - a - b - c); // lo que no es tela queda como está
    for (let k = 0; k < 3; k++) foto.data[i + k] = tela[i + k] * percha + SOMBRA[tela[i + k]] * (a * uno[k] + b * dos[k] + c * tres[k]);
    foto.data[i + 3] = tela[i + 3];
  }
  Object.assign(lienzo, { width: ANCHO, height: ALTO });
  lienzo.getContext('2d').putImageData(foto, 0, 0);
}
