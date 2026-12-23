// Una figurita: pegada, el hueco donde va, y de cerca con su papel.

import { DIFICULTAD, plural } from '../datos.js';
import * as coleccion from '../coleccion.js';
import { deCerca, limpio } from '../../comun/objetos/piezas.js';

const CUELGAN = new Set(['campeonNacional', 'oroInternacional', 'medallaInternacional', 'medallaConLaSeleccion', 'orosConLaSeleccion', 'medallaOlimpicaConLaSeleccion', 'dinastiaDeCampeones']);
export const dibujo = (id, clase = '') => `<img class="dibujo ${clase} ${CUELGAN.has(id) ? 'cuelga' : ''}" src="imagenes/figuritas/${id}.webp" alt="" draggable="false">`;
/** Cada una queda pegada apenas torcida, siempre igual. */
const giro = (numero) => ((numero * 37) % 7 - 3) * .45;

/** La figurita impresa. `etiqueta` es `button` en el álbum y `div` de cerca. */
export const figurita = (f, { clase = '', accion = '', etiqueta = 'button' } = {}) => `<${etiqueta} class="figurita de-${f.metal} ${clase}" style="--giro:${giro(f.numero)}deg" ${accion ? `data-a="${accion}" aria-label="${limpio(f.nombre)}, pegada"` : ''}>
  <span class="ventana">${dibujo(f.id)}</span><span class="numero">${f.numero}</span><span class="nombre">${limpio(f.nombre)}</span><span class="brillo"></span></${etiqueta}>`;

const barra = (parte) => (parte === null ? '' : `<span class="barra"><span style="width:${Math.round(parte * 100)}%"></span></span>`);

/** El lugar vacío: la sombra de lo que va y lo que falta. Si ya está ganada, manda a abrir el sobre. */
function hueco(f, clase) {
  const lista = coleccion.lugarDe(f.id) !== 'falta';
  const texto = lista ? '¡La tenés! Pegala' : f.falta.texto;
  return `<button class="hueco ${clase} ${lista ? 'lista' : ''}" data-a="abrir:${lista ? 'sobre' : f.id}" aria-label="${limpio(f.nombre)}: ${limpio(texto)}"><span class="ventana">${dibujo(f.id, 'silueta')}</span><span class="numero">${f.numero}</span><span class="nombre">${limpio(f.nombre)}</span><span class="falta">${limpio(texto)}${lista ? '' : barra(f.falta.parte)}</span></button>`;
}

export const lugar = (f, { clase = '', recien = false } = {}) => (coleccion.lugarDe(f.id) === 'pegada' ? figurita(f, { clase: `${clase} ${recien ? 'recien' : ''}`, accion: `abrir:${f.id}` }) : hueco(f, clase));

export function vistaDeLaFigurita(f) {
  const suma = f.puntos ? `${plural(f.puntos, 'punto', 'puntos')} de legado` : 'Vale para todas tus vidas';
  if (coleccion.lugarDe(f.id) === 'pegada') {
    return deCerca(`<div class="objeto grande">${figurita(f, { etiqueta: 'div' })}</div>`, `<h2>${limpio(f.nombre)}</h2><p class="consigna">${limpio(f.titulo)}</p><p class="cuando">${f.cuando.edad ? `En ${f.cuando.anio}, a los ${f.cuando.edad} años` : `En ${f.cuando.anio}`}</p><p class="metal de-${f.metal}"><b>${DIFICULTAD[f.metal]}</b>${suma}</p>`, 'ficha');
  }
  return deCerca(`<div class="objeto grande"><div class="hueco"><span class="ventana">${dibujo(f.id, 'silueta')}</span><span class="numero">${f.numero}</span><span class="nombre">${limpio(f.nombre)}</span></div></div>`, `<h2>${limpio(f.nombre)}</h2><p class="consigna">${limpio(f.titulo)}</p><h3>Te falta</h3><p class="falta">${limpio(f.falta.texto)}${barra(f.falta.parte)}</p><p class="metal de-${f.metal}"><b>${DIFICULTAD[f.metal]}</b>${suma}</p>`, 'ficha');
}
