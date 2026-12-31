// Qué escudo lleva cada club. Todas las pantallas lo piden acá, con `escudoDe`.

import { ESCUDOS } from './escudos.js';
import { escudoArmado } from './identidad/escudo.js';

export const NOMBRE_DEL_CLUB = { tmr: 'Deportivo Berazategui' };

/** Si el club es de los que tienen su diseño (escudo y camiseta), o uno que nació en la partida. */
export const tieneDisenio = (id) => id in ESCUDOS;

const brillo = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11; };
/** El color principal de un escudo ya dibujado, nunca blanco, y otro suyo que se lea encima. */
export function coloresDe(escudo) {
  const suyos = [...new Set([...escudo.matchAll(/"(#[0-9a-f]{6})"/gi)].map((m) => m[1]))]; const principal = suyos.find((c) => brillo(c) < 205) ?? '#7a1532';
  return [principal, suyos.find((c) => c !== principal && Math.abs(brillo(c) - brillo(principal)) > 70) ?? (brillo(principal) > 120 ? '#1d2026' : '#ffe3a8')];
}

// Los clubes que nacen en la partida o que funda el jugador: un escudo con sus iniciales y dos colores que salen de su id.
const PARES = [['#14615c', '#f0a830'], ['#1c5f8e', '#f7f5ee'], ['#a3421a', '#ffd98a'], ['#4a3a7c', '#f0b7d0'], ['#2c6b3c', '#f7f5ee'], ['#1d2433', '#e8562a'], ['#8f1d3c', '#9fd3e8'], ['#6b4a1f', '#ffe3a8']];
const PALABRAS_SIN_INICIAL = /^(club|social|deportivo|atl[eé]tico|tenis|mesa|de|del|la|el|los|las|y|a|b)$/i;

/** @param {string|null} id @param {string} nombre @param {{ escudo: object } | null} [identidad] la de los clubes que no son del catálogo (v0.107.0 del motor)
 * @returns {string} el dibujo, o nada si no hay club (el entrenador que se quedó sin trabajo) */
export function escudoDe(id, nombre, identidad) {
  if (!id) return '';
  if (tieneDisenio(id)) return ESCUDOS[id];
  if (identidad) return escudoArmado(identidad.escudo);
  const [fondo, detalle] = PARES[[...id].reduce((suma, letra) => suma * 31 + letra.charCodeAt(0), 7) % PARES.length];
  const palabras = nombre.split(/\s+/).filter((p) => !PALABRAS_SIN_INICIAL.test(p));
  const iniciales = (palabras.length > 1 ? palabras.slice(0, 2).map((p) => p[0]).join('') : (palabras[0] ?? nombre).slice(0, 2)).toUpperCase();
  const forma = 'M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z';
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="${forma}" fill="${detalle}"/><path d="${forma}" fill="${fondo}" transform="translate(9 9) scale(.91)"/><path d="M24 128L176 84V112L24 156Z" fill="${detalle}" opacity=".28"/><circle cx="100" cy="164" r="11" fill="${detalle}"/><text x="97" y="126" text-anchor="middle" font-family="b" font-style="italic" font-size="96" fill="${detalle}">${iniciales}</text></svg>`;
}
