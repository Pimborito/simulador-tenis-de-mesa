// Las zapatillas: el físico, en la etiqueta de la caja.

import { atributosAMano, deCerca, foto } from './piezas.js';

export const vistaDeLasZapatillas = (d) => deCerca(foto('zapatillas'), `<h2>Físico<b class="general">${d.promedio}</b></h2>${atributosAMano(d.atributos)}<p class="barras" aria-hidden="true"></p>`, 'caja');
