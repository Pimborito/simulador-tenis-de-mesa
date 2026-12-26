// La camiseta de un club nuevo: un patrón y tres colores. Pinta el mapa del patrón con los colores y lo multiplica por la tela con sus pliegues (ver `placard-01/taller/patrones.py`).

import { COLORES } from './colores.js';

export const PATRONES = {
  lisa: 'Lisa', bastones: 'Bastones', finas: 'Rayas finas', aros: 'Aros', banda: 'Banda', faja: 'Faja', mitades: 'Mitades', cuartos: 'Cuartos', uve: 'En V', mangas: 'Mangas', costados: 'Costados', rayo: 'Rayo',
};
/** De dónde salen la tela y los mapas: `ruta` arma la dirección de cada imagen a partir de su nombre (`tela` o el patrón). Esta es la camiseta colgada; la doblada está en `portada-01/`. */
const COLGADA = { ruta: (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url) };
// Cuánto oscurece o aclara cada gris de la tela: 200 es el de la tela al sol y deja el color como en la paleta; el exponente marca los pliegues.
const SOMBRA = Float32Array.from({ length: 256 }, (_, gris) => (gris / 200) ** 1.35);

const fotos = new Map();
/** Una imagen con sus píxeles, que se baja una sola vez. */
function leer(ruta) {
  if (!fotos.has(ruta.href)) {
    fotos.set(ruta.href, (async () => {
      const imagen = new Image(); imagen.src = ruta; await imagen.decode();
      const { naturalWidth: ancho, naturalHeight: alto } = imagen, lienzo = new OffscreenCanvas(ancho, alto).getContext('2d'); lienzo.drawImage(imagen, 0, 0);
      return lienzo.getImageData(0, 0, ancho, alto);
    })());
  }
  return fotos.get(ruta.href);
}
const partes = (clave) => { const n = parseInt(COLORES[clave][1].slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** La camiseta colgada como imagen: su dirección, para usarla en un `<img>`. La misma camiseta se pinta una sola vez. */
const pintadas = new Map();
export function camisetaDe(camiseta) {
  const clave = JSON.stringify(camiseta);
  if (!pintadas.has(clave)) pintadas.set(clave, (async () => { const lienzo = document.createElement('canvas'); await pintarCamiseta(lienzo, camiseta); return URL.createObjectURL(await new Promise((lista) => { lienzo.toBlob(lista, 'image/webp', 0.92); })); })());
  return pintadas.get(clave);
}

/**
 * @param {HTMLCanvasElement} lienzo
 * @param {{ patron: string, colores: [string, string, string] }} camiseta el color principal, el segundo y el de cuello, puños y vivos
 * @param {{ ruta: (nombre: string) => URL }} [prenda] de qué foto sale: la colgada, si no se dice otra
 */
export async function pintarCamiseta(lienzo, { patron, colores }, { ruta } = COLGADA) {
  const [{ data: tela, width: ancho, height: alto }, { data: mapa }] = await Promise.all([leer(ruta('tela')), leer(ruta(patron))]);
  const [uno, dos, tres] = colores.map(partes);
  const foto = new ImageData(ancho, alto);
  for (let i = 0; i < tela.length; i += 4) {
    const [a, b, c] = [mapa[i] / 255, mapa[i + 1] / 255, mapa[i + 2] / 255];
    const percha = Math.max(0, 1 - a - b - c); // lo que no es tela queda como está
    for (let k = 0; k < 3; k++) foto.data[i + k] = tela[i + k] * percha + SOMBRA[tela[i + k]] * (a * uno[k] + b * dos[k] + c * tres[k]);
    foto.data[i + 3] = tela[i + 3];
  }
  Object.assign(lienzo, { width: ancho, height: alto });
  lienzo.getContext('2d').putImageData(foto, 0, 0);
}
