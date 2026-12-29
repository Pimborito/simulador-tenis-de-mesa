// El título y las tres fichas: cada tipo con sus tres atributos y hasta dónde llegan.

import { limpio } from '../../comun/objetos/piezas.js';
import { renglones } from '../../perfil-01/vistas/juego.js';

const ficha = (t, elegido) => `<div class="tipo" role="radio" tabindex="0" aria-checked="${t.clave === elegido}" data-a="elegir:${t.clave}">
    <header><h3>${limpio(t.nombre)}</h3>${t.natural ? '<i class="sello">Lo tuyo</i>' : ''}<p>Llega hasta <b>${t.tope}</b></p></header>${renglones(t.atributos)}</div>`;

export const vistaDeLasFichas = ({ titulo, lotuyo, resto, tipos }, elegido) => `<div class="pregunta"><h2 id="titulo-del-tipo">${limpio(titulo)}</h2><p>Por tu carrera, lo tuyo es ser <b>${limpio(lotuyo)}</b>. Se elige una sola vez.</p></div>
  <div class="tipos" role="radiogroup" aria-labelledby="titulo-del-tipo">${tipos.map((t) => ficha(t, elegido)).join('')}</div>
  <p class="aclaracion"><span><i class="raya"></i> hasta dónde llega</span><span>Los otros seis, hasta ${resto}.</span></p>`;
