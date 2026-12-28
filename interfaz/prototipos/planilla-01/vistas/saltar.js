// "Hasta que pase algo": los botones y la hoja que se va llenando mientras pasan las semanas.

import { limpio } from '../../comun/objetos/piezas.js';

const PASAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg>';
const ENGRANAJE = '<svg viewBox="-1 0 26 24" aria-hidden="true"><path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.6-1.7 2.8 2.8-1.7 2.6.9 2 3 .6v4l-3 .6-.9 2 1.7 2.6-2.8 2.8-2.6-1.7-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.7-2.8-2.8 1.7-2.6-.9-2-3-.6v-4l3-.6.9-2-1.7-2.6 2.8-2.8 2.6 1.7 2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>';

export const botonesDeLaSemana = `<span class="saltear"><button class="hasta-que" data-a="saltar">${PASAR}<span>Hasta que pase algo</span></button><button class="que-frena" data-a="frenos" aria-label="Qué te frena">${ENGRANAJE}</button></span><button class="oro" data-a="avanzar">Avanzar la semana</button>`;

/** @param {{ semanas: Array<{ fecha: string, pasaron: string[] }>, maximo: number }} p */
export const pasando = ({ semanas, maximo }) => `<div class="encabezado del-balance"><h2>Pasan las semanas</h2><p>${semanas.length} de ${maximo}</p></div>
  <ol class="las-que-pasan">${semanas.map((s) => `<li><b>${limpio(s.fecha)}</b><span>${s.pasaron.length ? s.pasaron.map(limpio).join('<br>') : 'Todo tranquilo.'}</span></li>`).join('')}<li class="esperando" aria-hidden="true">…</li></ol>`;
