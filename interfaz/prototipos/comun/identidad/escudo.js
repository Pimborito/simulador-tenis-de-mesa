// El escudo de un club nuevo, armado con piezas: forma, fondo, dibujo (o iniciales) y tres colores. Todo entra en un cuadro de 200 por 200.

import { COLORES } from './colores.js';

/** Cada forma: su nombre, el borde y cuánto se corre y se achica el dibujo para quedar centrado adentro. */
export const FORMAS = {
  clasico: ['Clásico', 'M20 18H180V96C180 146 146 176 100 194C54 176 20 146 20 96Z', [0, -8, 1]],
  hombros: ['Con hombros', 'M100 8C120 24 150 28 182 22V104C182 150 142 178 100 194C58 178 18 150 18 104V22C50 28 80 24 100 8Z', [0, -2, 1]],
  redondo: ['Redondo', 'M100 8A92 92 0 1 1 99.900 8Z', [0, 0, 1.05]],
  ovalo: ['Óvalo', 'M100 6C142 6 170 46 170 100S142 194 100 194S30 154 30 100S58 6 100 6Z', [0, 0, .92]],
  rombo: ['Rombo', 'M100 4L188 100L100 196L12 100Z', [0, 0, .74]],
  hexagono: ['Hexágono', 'M100 6L182 53V147L100 194L18 147V53Z', [0, 0, 1]],
  octogono: ['Octógono', 'M64 12H136L188 64V136L136 188H64L12 136V64Z', [0, 0, 1.08]],
  cuadrado: ['Cuadrado', 'M48 14H152Q186 14 186 48V152Q186 186 152 186H48Q14 186 14 152V48Q14 14 48 14Z', [0, 0, 1.1]],
  banderin: ['Banderín', 'M14 24H186L100 194Z', [0, -24, .68]],
  estandarte: ['Estandarte', 'M28 10H172V190L100 160L28 190Z', [0, -14, .98]],
};

/** Lo que va detrás del dibujo, en el segundo color. */
export const FONDOS = {
  liso: ['Liso', ''], mitades: ['Mitades', 'M100 0H200V200H100Z'], jefe: ['Franja arriba', 'M0 0H200V56H0Z'], banda: ['Banda', 'M-10 128L210 28V92L-10 192Z'],
  bastones: ['Bastones', 'M44 0H72V200H44ZM128 0H156V200H128Z'], cuartos: ['Cuartos', 'M100 0H200V100H100ZM0 100H100V200H0Z'], base: ['Base', 'M0 128Q50 108 100 128T200 128V200H0Z'],
};

const espejado = (d, color) => `<path d="${d}" fill="${color}"/><path d="${d}" fill="${color}" transform="scale(-1 1)"/>`;
const pieza = (d, color, mas = '') => `<path d="${d}" fill="${color}" ${mas}/>`;
const linea = (d, color, ancho) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"/>`;
const punto = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const vuelta = (n, f) => Array.from({ length: n }, (_, i) => f(2 * Math.PI * i / n - Math.PI / 2)).join('');
const en = (radio, a) => `${(radio * Math.cos(a)).toFixed(1)} ${(radio * Math.sin(a)).toFixed(1)}`;
const paleta = (c, f) => pieza('M0-56C30-56 45-36 45-11C45 12 30 25 14 30L12 60Q0 65-12 60L-14 30C-30 25-45 12-45-11C-45-36-30-56 0-56Z', c, `stroke="${f}" stroke-width="7" paint-order="stroke"`) + linea('M-31 19Q0 34 31 19', f, 5);

/** Los dibujos, alrededor del 0 y dentro de 60 para cada lado. `c`: el color del dibujo; `f`: el de atrás, para los calados. */
export const DIBUJOS = {
  pelota: ['Pelota', (c) => punto(14, -4, 38, c) + linea('M-34-30H-54M-36-4H-60M-34 22H-54', c, 9)],
  paleta: ['Paleta', (c, f) => `<g transform="rotate(38) translate(0 -3)">${paleta(c, f)}</g>` + punto(-40, -34, 12, c)],
  paletas: ['Paletas', (c, f) => `<g transform="translate(0 28) rotate(-44) scale(.76) translate(0 -42)">${paleta(c, f)}</g><g transform="translate(0 28) rotate(44) scale(.76) translate(0 -42)">${paleta(c, f)}</g>` + punto(0, -47, 11, c)],
  estrella: ['Estrella', (c) => pieza(`M${Array.from({ length: 10 }, (_, i) => en(i % 2 ? 25 : 60, Math.PI * i / 5 - Math.PI / 2)).join('L')}Z`, c, 'transform="translate(0 5)"')],
  rayo: ['Rayo', (c) => pieza('M16-60L-38 10H-8L-20 60L40-14H8L30-60Z', c)],
  corona: ['Corona', (c) => pieza('M-48 26L-56-22L-26 0L0-40L26 0L56-22L48 26Z', c) + pieza('M-48 34H48V48H-48Z', c) + punto(-56, -28, 8, c) + punto(0, -46, 8, c) + punto(56, -28, 8, c)],
  sol: ['Sol', (c) => punto(0, 0, 27, c) + vuelta(12, (a) => pieza(`M${en(34, a - .17)}L${en(60, a)}L${en(34, a + .17)}Z`, c))],
  montanias: ['Montañas', (c, f) => pieza('M-62 42L-16-46L10 4L24-18L62 42Z', c) + linea('M-34-14L-24-5L-16-14L-8-4L2-12M10 0L20 7L28-1L38 6', f, 5)],
  olas: ['Olas', (c) => [-30, 0, 30].map((y) => linea(`M-52 ${y + 6}C-40 ${y - 14}-24 ${y - 14}-14 ${y}S14 ${y + 14} 26 ${y}S46 ${y - 10} 54 ${y - 4}`, c, 13)).join('')],
  arbol: ['Árbol', (c, f) => punto(0, -28, 29, c) + punto(-27, -4, 25, c) + punto(27, -4, 25, c) + pieza('M-9 6H9L13 58H-13Z', c) + linea('M0 18V-24M0 4L-18-10M0-6L16-20', f, 5)],
  torre: ['Torre', (c, f) => pieza('M-34 56V-12L-46-22V-56H-26V-42H-10V-56H10V-42H26V-56H46V-22L34-12V56Z', c) + pieza('M-13 56V30A13 13 0 0 1 13 30V56ZM-5-14H5V6H-5Z', f)],
  ancla: ['Ancla', (c) => `<circle cy="-46" r="11" fill="none" stroke="${c}" stroke-width="9"/>` + linea('M0-34V48M-24-18H24', c, 11) + linea('M-46 14C-42 38-22 50 0 52C22 50 42 38 46 14', c, 11) + espejado('M-62 24L-46-2L-28 20Z', c)],
  zorro: ['Zorro', (c, f) => pieza('M-54-54L-22-32H22L54-54L52 4L20 10L8 40L0 56L-8 40L-20 10L-52 4Z', c) + espejado('M-34-6L-12 2L-24 6Z', f) + espejado('M-46-40L-30-29L-44-20Z', f)],
  buho: ['Búho', (c, f) => pieza('M-48-56L-22-42Q0-48 22-42L48-56V8C48 40 24 58 0 58S-48 40-48 8Z', c) + punto(-20, -14, 18, f) + punto(20, -14, 18, f) + punto(-20, -14, 8, c) + punto(20, -14, 8, c) + pieza('M-8 0H8L0 16Z', f) + linea('M-22 28L-11 36L0 28L11 36L22 28M-11 45L0 38L11 45', f, 5)],
  toro: ['Toro', (c, f) => espejado('M-20-20C-44-18-54-34-50-58C-68-38-66-2-26 0Z', c) + pieza('M-30-22Q0-32 30-22L32 2L20 16L17 42Q0 60-17 42L-20 16L-32 2Z', c) + espejado('M-22-2L-8 6L-20 9Z', f) + espejado('M-12 38L-4 36L-6 44Z', f)],
  aguila: ['Águila', (c, f) => espejado('M-6-22L-62-50C-64-26-56-10-44 0L-52 0C-46 14-36 20-26 22L-32 25C-24 34-14 36-6 34Z', c) + pieza('M0-54C10-54 14-45 12-36L11 34L22 56L0 48L-22 56L-11 34L-12-36C-14-45-10-54 0-54Z', c, `stroke="${f}" stroke-width="5" paint-order="stroke"`) + pieza('M12-42L23-36L11-33Z', c)],
};

const iniciales = (texto, c) => `<text x="-3" y="${[0, 34, 27, 22][texto.length]}" text-anchor="middle" font-family="b" font-style="italic" font-size="${[0, 104, 86, 66][texto.length]}" fill="${c}">${texto}</text>`;
const color = (clave) => COLORES[clave][1];

let dibujados = 0; // cada escudo recorta con su propio id: si dos lo comparten y el primero está oculto, el otro sale sin recortar
/**
 * @param {{ forma: string, fondo: string, dibujo?: string, iniciales?: string, colores: [string, string, string] }} escudo
 *   `colores`: el principal, el segundo (el del fondo) y el de los detalles (borde y dibujo). Sin `dibujo`, van las `iniciales` (hasta 3 letras).
 */
export function escudoArmado({ forma, fondo, dibujo, iniciales: letras = '', colores }) {
  const [principal, segundo, detalle] = colores.map(color);
  const [, borde, [dx, dy, escala]] = FORMAS[forma];
  dibujados += 1; const recorte = `escudo-${forma}-${dibujados}`;
  const figura = dibujo ? DIBUJOS[dibujo][1](detalle, principal) : iniciales(letras.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase(), detalle);
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><clipPath id="${recorte}"><path d="${borde}"/></clipPath><path d="${borde}" fill="${principal}"/><path d="${FONDOS[fondo][1]}" fill="${segundo}" clip-path="url(#${recorte})"/>
    <path d="${borde}" fill="none" stroke="${principal}" stroke-width="22" clip-path="url(#${recorte})"/><path d="${borde}" fill="none" stroke="${detalle}" stroke-width="8" stroke-linejoin="round"/><g transform="translate(${100 + dx} ${100 + dy}) scale(${escala})">${figura}</g></svg>`;
}
