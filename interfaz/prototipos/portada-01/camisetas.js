// Las camisetas dobladas al lado de cada carnet, solo en PC: la foto del club o, si no es del catálogo, la tela pintada con sus colores y su escudo encima.
import { escudoDe, tieneDisenio } from '../comun/escudo.js';
import { pintarCamiseta } from '../comun/identidad/camiseta.js';
import { apoyarEn, vista } from './geometria.js';
import { CAMISETAS, ESCUDOS } from './medidas.js';

const foto = (nombre) => new URL(`./imagenes/camisetas/${nombre}.webp`, import.meta.url);
/** Las fotos de las camisetas de estas vidas. */
export const fotosDobladas = (vidas) => vidas.flatMap((v, i) => (v?.club && tieneDisenio(v.club.id) ? [foto(`${v.club.id}-${i + 1}`)] : []));

/** El elemento de la camiseta de una vida en el lugar `i`. Sin club no hay camiseta. */
export function doblada(vida, i) {
  if (!vida.club) return ''; const { id, nombre, identidad } = vida.club;
  const [x, y, x2, y2] = CAMISETAS[i], lugar = `class="doblada" style="--x:${x};--y:${y};--w:${x2 - x};--h:${y2 - y}"`;
  if (tieneDisenio(id)) return `<img ${lugar} src="${foto(`${id}-${i + 1}`)}" alt="">`;
  return `<canvas ${lugar} data-armar="${i}"></canvas><span class="escudo-doblado" data-lugar="${i}">${escudoDe(id, nombre, identidad)}</span>`;
}

/** Pinta las de los clubes nuevos (una vez, cuando se ven) y pone su escudo en el pecho. */
export function armarDobladas(escena, vidas) {
  if (vista() !== 'pc') return;
  escena.querySelectorAll('[data-armar]').forEach((lienzo) => {
    const i = Number(lienzo.dataset.armar), { identidad } = vidas[i].club; lienzo.removeAttribute('data-armar');
    pintarCamiseta(lienzo, identidad?.camiseta ?? { patron: 'lisa', colores: ['petroleo', 'marfil', 'marfil'] }, { ruta: (nombre) => foto(`${nombre === 'tela' ? 'tela' : `patron-${nombre}`}-${i + 1}`) });
  });
  escena.querySelectorAll('.escudo-doblado').forEach((e) => apoyarEn(e, 200, 237, ESCUDOS[Number(e.dataset.lugar)], escena));
}
