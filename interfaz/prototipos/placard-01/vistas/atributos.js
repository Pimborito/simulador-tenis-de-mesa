// Los atributos de un objeto (paleta, zapatillas y vincha), anotados a mano en su etiqueta.

import { limpio } from '../../comun/objetos/piezas.js';

/** Los atributos de un objeto: barra pintada con lápiz, el mejor en un círculo y el más flojo subrayado. */
export function atributosAMano(atributos) {
  const marca = (a) => (a.mejor ? '<svg class="circulo" viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true"><path d="M47 6C30-1 6 4 4 19c-2 15 24 20 40 14C62 26 58 8 34 4"/></svg>' : '');
  return `<ul class="atributos">${atributos.map((a) => `<li class="${a.flojo ? 'flojo' : ''}"><span class="nombre"><span>${limpio(a.nombre)}</span>${a.subio ? '<i class="subio" title="Subió la semana pasada">▲</i>' : ''}</span>
    <span class="barra"><span style="width:${a.valor}%"></span></span><b>${a.valor}${marca(a)}</b></li>`).join('')}</ul>
    <p class="referencias">${atributos.some((a) => a.subio) ? '<span><i class="subio">▲</i> subió la semana pasada</span>' : ''}<span class="lo-mejor">lo mejor</span><span class="a-trabajar">a trabajar</span></p>`;
}
