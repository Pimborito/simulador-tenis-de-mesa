// Cada jugador visto de arriba, a mano. Cómo llega a la pelota se ve en el cuerpo: cómodo, la tiene al lado y pisa firme; exigido, queda lejos, estira el brazo, viene patinando y
// transpira. La presión que viene juntando en el punto son rayones alrededor, cada vez más.

import { COLORES, cruz, texto, trazo } from './mano.js';

const ESTIRADO = [25, 44, 70]; // de la pelota al cuerpo, según cómo llega
const ATRAS = [6, 9, 8]; // cuánto queda por detrás de la pelota
const linea = (a, b, color, ancho, mas = '') => `<path d="${trazo(a, b, { tiembla: 1.4 })}" stroke="${color}" stroke-width="${ancho}" ${mas}/>`;

/** Dónde queda el cuerpo de quien va a buscar la pelota a `pelota` viniendo de `desde`: el brazo cubre lo que falta. */
export function dondeQueda(pelota, desde, llega, quien) {
  const falta = desde[0] - pelota[0]; const lado = Math.abs(falta) > 8 ? Math.sign(falta) : -1; // si le vino al cuerpo, se corre para hacerle lugar
  return [pelota[0] + lado * ESTIRADO[llega], pelota[1] + (quien === 'usuario' ? 1 : -1) * ATRAS[llega]];
}

/**
 * @param {{ quien: string, lado: 'usuario'|'rival', inicial?: string }} jugador el de la cancha (cancha.js)
 * @param {{ cuerpo: number[], pelota?: number[]|null, desde?: number[]|null, llega?: number, vuelve?: number[]|null, presion?: number }} como `pelota`: a dónde estira el brazo; `desde`: de dónde vino
 *   corriendo; `vuelve`: desde dónde está volviendo a su lugar, después de pegarle; `presion`: la que junta, de 0 a 3
 */
export function persona(jugador, { cuerpo, pelota = null, desde = null, llega = 0, vuelve = null, presion = 0 }) {
  const mio = jugador.lado === 'usuario'; const color = mio ? COLORES.tinta : COLORES.roja; const [x, y] = cuerpo; const atras = mio ? 1 : -1;
  const lado = pelota ? Math.sign(pelota[0] - x) || 1 : 1; const giro = llega === 2 ? 26 * lado * -atras : 0;
  const encima = rayones(cuerpo, presion);
  if (vuelve) return `${encima}${Math.hypot(vuelve[0] - x, vuelve[1] - y) > 18 ? linea(vuelve, cuerpo, color, 2, 'stroke-dasharray="2 8" opacity=".6"') : ''}${elCuerpo(jugador, cuerpo, color)}${llega === 2 ? gotas(cuerpo, lado, atras) : ''}`;
  const pies = llega === 2 ? '' : [-1, 1].map((p) => linea([x + p * 9, y + atras * 17], [x + p * 11, y + atras * 24], color, 4.5)).join('');
  const patina = llega === 2 ? [-9, 0, 9].map((d) => linea([x - lado * 20, y + d], [x - lado * (d ? 38 : 47), y + d * 1.25 + atras * 3], color, 2.6, 'opacity=".75"')).join('') : '';
  const atrasDe = x - lado * 52; const camino = llega === 2 && Math.hypot(desde[0] - atrasDe, desde[1] - y) > 30 ? linea(desde, [atrasDe, y], color, 2, 'stroke-dasharray="2 8" opacity=".6"') : '';
  return `${encima}${camino}${patina}${pies}${pelota ? brazo(cuerpo, pelota, color, lado) : ''}${elCuerpo(jugador, cuerpo, color, llega === 2 && giro)}${llega === 2 ? gotas(cuerpo, lado, atras) : ''}`;
}
/** Una vuelta de lápiz alrededor por cada escalón de presión, despareja y sin levantar la mano. */
function rayones([x, y], cuantas) {
  if (!cuantas) return '';
  const POR_VUELTA = 12; const p = Array.from({ length: cuantas * POR_VUELTA + 3 }, (_, i) => { const a = (i / POR_VUELTA) * Math.PI * 2 - 1.2; const r = 20 + (i / POR_VUELTA) * 3.6 + [0, 1.8, -1, 1.2, -1.6][i % 5]; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.88]; });
  const medio = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; const curva = p.slice(1, -1).map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${medio(q, p[i + 2])}`).join('');
  return `<path d="M${medio(p[0], p[1])}${curva}" stroke="${COLORES.naranja}" stroke-width="${1.6 + 0.5 * cuantas}" opacity=".85"/>`;
}

/**
 * Un círculo de su lado o una cruz del otro. El compañero es un círculo fino con su inicial y, en dobles, cada cruz lleva la suya al lado.
 * `giro`: estirado y torcido, si llegó exigido.
 */
function elCuerpo({ quien, lado, inicial }, [x, y], color, giro) {
  if (lado === 'rival') return `${cruz([x, y], 10, color)}${inicial ? texto([x + 19, y - 6], inicial, color, 15, 'middle', 0) : ''}`;
  const compa = quien === 'companero';
  return `<ellipse cx="${x}" cy="${y}" rx="${giro ? 17 : 13}" ry="${giro ? 10 : 13}" fill="#fffdf6" stroke="${color}" stroke-width="${compa ? 2.2 : 5}" transform="rotate(${giro || 0} ${x} ${y})"/>${compa ? texto([x, y + 5], inicial, color, 15, 'middle', 0) : ''}`;
}
const gotas = ([x, y], lado, atras) => [[-4, -25], [9, -28], [20, -19]].map(([a, b]) => `<path d="M${x - lado * a} ${y - atras * -b}q-4 7 0 8q4 -1 0 -8" transform="rotate(${lado * -14} ${x} ${y})" stroke="#2f6fb5" stroke-width="2.2" fill="#bcdcf5"/>`).join('');

/** El brazo con la paleta en la punta, justo antes de la pelota. */
function brazo([x, y], [px, py], color, lado) {
  const largo = Math.hypot(px - x, py - y) || 1; const [ux, uy] = [(px - x) / largo, (py - y) / largo]; const [mx, my] = [px - ux * 12, py - uy * 12];
  return `${linea([x + ux * 12, y + uy * 12], [mx, my], color, 4)}<ellipse cx="${mx}" cy="${my}" rx="4.2" ry="9.5" fill="${color}" stroke="none" transform="rotate(${lado * 12} ${mx} ${my})"/>`;
}

/** Con qué se marca a cada uno en la mesa, para ponerlo al lado de su nombre. */
export const marcaDe = ({ quien, lado }) => `<svg class="quien-es" viewBox="0 0 24 24">${lado === 'usuario' ? `<circle cx="12" cy="12" r="8" fill="#fffdf6" stroke="${COLORES.tinta}" stroke-width="${quien === 'companero' ? 2.2 : 4.4}"/>` : cruz([12, 12], 7, COLORES.roja, 4.4)}</svg>`;
