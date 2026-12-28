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

// Un cambio, antes de hacerlo (`.asi-quedaria`).
/** Lo que cambia: lo de hoy tachado y al lado lo que sería. */
export const cambio = (que, antes, despues) => `<div><dt>${que}</dt><dd>${antes === despues ? `<b>${limpio(despues)}</b>` : `<s>${limpio(antes)}</s><b>${limpio(despues)}</b>`}</dd></div>`;
export const renglon = (que, valor) => `<div><dt>${que}</dt><dd><b>${limpio(valor)}</b></dd></div>`;
export const dosBotones = (no, si, accion) => `<div class="dos-caminos"><button class="linea" data-a="confirmar">${no}</button><button class="tinta" data-a="${accion}">${si}</button></div>`;
/** Lo que había decidido para la semana y una acción dejó afuera, con el motivo. @param {Array<{ texto: string, motivo: string }>} cosas `sePerdio` de la API */
export const loQueSePerdio = (cosas) => `<section class="asi-quedaria se-perdio" role="status"><h3>Esta semana ya no va</h3>${cosas.map((c) => `<p><b>${limpio(c.texto)}.</b> ${limpio(c.motivo)}.</p>`).join('')}</section>`;
/** Si algo todavía no se puede por la edad, desde cuándo. */
export const faltaEdad = ({ motivo }) => (motivo?.startsWith('Se puede desde los') ? motivo : null);
