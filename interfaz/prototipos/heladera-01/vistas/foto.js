// Lo que se pega en la heladera: la foto de cada uno (o el dibujo, si es muy chico), con su imán y cómo está. La misma se ve en la puerta y de cerca.

import { limpio } from '../../comun/objetos/piezas.js';

const aca = (ruta) => new URL(`../imagenes/${ruta}.webp`, import.meta.url).href;
export const IMANES = ['rojo', 'azul', 'amarillo', 'verde', 'pelota', 'paleta'];
export const iman = (cual, clase = '') => `<img class="iman ${clase}" src="${aca(`iman-${cual}`)}" alt="">`;
export const dibujoDe = (n) => aca(`dibujo-${n}`);
export const ECOGRAFIA = aca('ecografia');
export const IMAGENES = [...IMANES.map((c) => aca(`iman-${c}`)), ...[0, 1, 2].map(dibujoDe), ECOGRAFIA];

/** El color del imán de cada uno, en el orden en que se pegan. */
const SU_IMAN = { pareja: 'rojo', 'hijo:0': 'amarillo', 'hijo:1': 'azul', 'hijo:2': 'verde' };

/** Sin cara (todavía no se sabe cómo es), una silueta con su inicial. */
const silueta = (nombre) => `<span class="silueta"><b>${limpio(nombre[0])}</b></span>`;

/** @param {{ quien: string, nombre: string, estado: string, clase: string, cara?: string|null, dibujo?: number|null, edad?: number }} p */
export function tarjeta(p) {
  const deChico = p.dibujo !== null && p.dibujo !== undefined;
  const arriba = deChico ? `<img class="dibujo" src="${dibujoDe(p.dibujo)}" alt="">` : p.cara ? `<img class="cara" src="${p.cara}" alt="">` : silueta(p.nombre);
  return `<span class="tarjeta ${deChico ? 'de-dibujo' : 'de-foto'}">${arriba}<span class="nombre">${limpio(p.nombre)}</span><span class="estado ${p.clase}">${p.estado}</span>${iman(SU_IMAN[p.quien])}</span>`;
}

export const ecografia = () => `<span class="tarjeta de-eco"><img class="eco" src="${ECOGRAFIA}" alt=""><span class="nombre">Viene en camino</span>${iman('pelota')}</span>`;
