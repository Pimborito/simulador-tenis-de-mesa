// El dibujo del salón: junta las piezas del club en un lienzo. Hay una vista parada (celular) y una apaisada (PC), cada una con sus imágenes y medidas.

import { bajarFotos } from '../comun/pantalla/fotos.js';
import { MEDIDAS } from './medidas.js';
import { piezasDe } from './piezas.js';

/** Por cuánto se multiplica cada pieza antes de cambiar las luces (la base vieja ya viene así). */
const LUZ_VIEJA = 'rgb(235, 212, 181)';
export const VISTA_PARADA = matchMedia('(max-aspect-ratio: 1/1)');
export const vistaDeAhora = () => (VISTA_PARADA.matches ? 'celular' : 'pc');

const imagenDe = (vista, nombre) => new URL(`./imagenes/${vista}/${nombre}.webp`, import.meta.url).href;

/** Primero la calle; después de atrás para adelante, y quien está en un lugar, justo después del lugar. */
function orden(medidas, nombre) {
  const p = medidas[nombre];
  return p.sobre ? [p.capa, -medidas[p.sobre].frente, 1] : [p.capa, -p.frente, 0];
}
const antes = (medidas) => (a, b) => { const x = orden(medidas, a); const y = orden(medidas, b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

async function cargar(vista, nombre) {
  const imagen = new Image(); imagen.src = imagenDe(vista, nombre); await imagen.decode(); return imagen;
}

/** La pieza con la luz de antes de piso y luces, sin cambiar lo transparente. */
function conLuzVieja(imagen) {
  const l = Object.assign(document.createElement('canvas'), { width: imagen.width, height: imagen.height }); const c = l.getContext('2d');
  c.drawImage(imagen, 0, 0);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = LUZ_VIEJA; c.fillRect(0, 0, l.width, l.height);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(imagen, 0, 0);
  return l;
}

/** @returns {Promise<HTMLCanvasElement>} el salón de este club en la vista pedida */
export async function dibujarElSalon(salon, vista) {
  const { ancho, alto, piezas } = MEDIDAS[vista]; const { base, sueltas, vieja } = piezasDe(salon);
  const nombres = [...sueltas].sort(antes(piezas));
  await bajarFotos([base, ...nombres].map((n) => imagenDe(vista, n)));
  const imagenes = await Promise.all([base, ...nombres].map((n) => cargar(vista, n)));
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto, className: `el-salon de-${vista}` });
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', 'El salón de tu club visto desde arriba');
  const c = lienzo.getContext('2d');
  c.drawImage(imagenes[0], 0, 0, ancho, alto);
  nombres.forEach((nombre, i) => { const p = piezas[nombre]; const imagen = imagenes[i + 1]; c.drawImage(vieja ? conLuzVieja(imagen) : imagen, p.x, p.y); });
  return lienzo;
}
