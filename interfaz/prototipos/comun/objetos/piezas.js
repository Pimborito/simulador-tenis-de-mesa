// Lo que comparten las vistas: cómo se escribe el HTML sin que un texto del juego lo rompa, y la forma de mirar un objeto de cerca.

import { cartelito } from './cartelito.js';

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const limpio = (texto) => String(texto ?? '').replace(/[&<>"]/g, (c) => ENTIDADES[c]);

/** @param {string} ruta la dirección de la foto */
export const foto = (ruta) => `<img class="objeto" src="${ruta}" alt="">`;
/** Un renglón impreso con el dato escrito a mano. */
export const aMano = (que, valor) => (valor || valor === 0 ? `<div><dt>${que}</dt><dd>${limpio(valor)}</dd></div>` : '');
export const datosAMano = (...renglones) => `<dl class="datos">${renglones.join('')}</dl>`;

/** El objeto en grande y, al lado, su papel. En el celular, uno abajo del otro. */
export const deCerca = (objeto, papel, clase) => `${cartelito({ dibujo: 'cerrar', texto: 'Cerrar', accion: 'volver', clase: 'volver' })}
  <div class="vitrina">${objeto}</div><article class="papel ${clase}">${papel}</article>`;
