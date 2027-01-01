// Los cuadros de la repisa: la foto de cada uno (o el dibujo, si es muy chico), en su marco y con cómo está. El mismo se ve en la repisa y de cerca.

import { limpio } from '../../comun/objetos/piezas.js';

const aca = (ruta) => new URL(`../imagenes/${ruta}.webp`, import.meta.url).href;
/** El marco de cada uno, siempre el mismo. */
const SU_MARCO = { pareja: 'oro', 'hijo:0': 'madera', 'hijo:1': 'verde', 'hijo:2': 'bordo', embarazo: 'madera' };
const marcoDe = (quien) => aca(`marco-${SU_MARCO[quien]}`);
const dibujoDe = (n) => aca(`dibujo-${n}`);
const ECOGRAFIA = aca('ecografia');
export const CHINCHE = aca('chinche');
export const ADORNOS = { trofeo: aca('adorno-trofeo'), planta: aca('adorno-planta') };
export const IMAGENES = [...new Set(Object.keys(SU_MARCO).map(marcoDe)), ...[0, 1, 2].map(dibujoDe), ECOGRAFIA, CHINCHE, ...Object.values(ADORNOS)];

/** Sin cara (todavía no se sabe cómo es), una silueta con su inicial. */
const silueta = (nombre) => `<span class="silueta"><b>${limpio(nombre[0])}</b></span>`;

/** La moldura va encima de lo de adentro, y lo que se cuelga del marco (cómo está), encima de la moldura. */
export const cuadro = (quien, clase, adentro, colgado = '') => `<span class="cuadro ${clase}"><span class="paspartu">${adentro}</span><img class="moldura" src="${marcoDe(quien)}" alt="">${colgado}</span>`;

/** @param {{ quien: string, nombre: string, estado: string, clase: string, cara?: string|null, dibujo?: number|null }} p */
export function retrato(p) {
  const deChico = p.dibujo !== null && p.dibujo !== undefined;
  const arriba = deChico ? `<img class="foto" src="${dibujoDe(p.dibujo)}" alt="">` : p.cara ? `<img class="foto cara" src="${p.cara}" alt="">` : silueta(p.nombre);
  return cuadro(p.quien, deChico ? 'de-dibujo' : 'de-foto', `${arriba}<span class="nombre">${limpio(p.nombre)}</span>`, `<span class="estado ${p.clase}">${p.estado}</span>`);
}

export const ecografia = () => cuadro('embarazo', 'de-eco', `<img class="foto" src="${ECOGRAFIA}" alt=""><span class="nombre">Viene en camino</span>`);
