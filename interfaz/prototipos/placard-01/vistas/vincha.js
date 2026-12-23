// La vincha: lo mental, en la etiqueta de tela cosida.

import { deCerca, foto } from '../../comun/objetos/piezas.js';
import { atributosAMano } from './atributos.js';

export const vistaDeLaVincha = (d) => deCerca(foto('vincha'), `<h2>Mental<b class="general">${d.promedio}</b></h2>${atributosAMano(d.atributos)}`, 'tela');
