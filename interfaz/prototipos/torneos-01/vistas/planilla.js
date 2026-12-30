// La planilla oficial: los filtros, el título y las filas con su puesto. La usan Rankings y el sitio de equipos.

import { limpio } from './piezas.js';

export const enMiles = (n) => Math.round(n).toLocaleString('es-AR');

/** @param {Array<[string, string, string?]>} opciones clave, nombre y, si van agrupadas, el grupo @param {string} [de] la acción que recibe lo elegido */
export function elegir(que, opciones, elegida, texto, de = 'ranking') {
  const lista = (cuales) => cuales.map(([clave, nombre]) => `<option value="${clave}" ${clave === elegida ? 'selected' : ''}>${limpio(nombre)}</option>`).join('');
  const grupos = [...new Set(opciones.map(([, , grupo]) => grupo))];
  return `<label class="elegir"><span>${texto}</span><select data-elige="${que}" data-de="${de}">${grupos.map((g) => (g ? `<optgroup label="${limpio(g)}">${lista(opciones.filter((o) => o[2] === g))}</optgroup>` : lista(opciones))).join('')}</select></label>`;
}
/** Dos o tres opciones, una apretada. `que`: la acción, sin la opción. */
export const dePar = (que, opciones, elegida) => `<div class="de-par" role="group">${opciones.map(([clave, nombre]) => `<button data-a="${que}:${clave}" aria-pressed="${clave === elegida}">${limpio(nombre)}</button>`).join('')}</div>`;

/** @param {{ puesto: number, nombre: string, abajo?: string, escudo?: string, puntos: number, esVos: boolean, esArgentino?: boolean, esAlumno?: boolean }} f */
export const fila = (f) => `<li class="${f.esVos ? 'vos' : ''} ${f.esArgentino ? 'argentino' : ''} ${f.esAlumno ? 'alumno' : ''}"><b class="puesto p${f.puesto}">${f.puesto}</b>${f.escudo ?? ''}<span class="quien">${limpio(f.nombre)}${f.abajo ? `<small>${limpio(f.abajo)}</small>` : ''}</span><b class="puntos">${enMiles(f.puntos)}</b></li>`;
export const corte = (texto, clase = '') => `<li class="corte ${clase}"><span>${texto}</span></li>`;
export const tabla = (filas, clase = '') => `<ol class="tabla ${clase}">${filas.join('')}</ol>`;
export const titulo = (texto, abajo) => `<header><h2>${limpio(texto)}</h2><p>${limpio(abajo)}</p></header>`;
