// "Hasta que pase algo": los botones, la hoja que se va llenando mientras pasan las semanas y el papel donde se elige qué frena.

import { limpio } from '../../comun/objetos/piezas.js';

const PASAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg>';
const ENGRANAJE = '<svg viewBox="-1 0 26 24" aria-hidden="true"><path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.6-1.7 2.8 2.8-1.7 2.6.9 2 3 .6v4l-3 .6-.9 2 1.7 2.6-2.8 2.8-2.6-1.7-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.7-2.8-2.8 1.7-2.6-.9-2-3-.6v-4l3-.6.9-2-1.7-2.6 2.8-2.8 2.6 1.7 2-.9zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>';

export const botonesDeLaSemana = `<span class="saltear"><button class="hasta-que" data-a="saltar">${PASAR}<span>Hasta que pase algo</span></button><button class="que-frena" data-a="frenos" aria-label="Qué te frena">${ENGRANAJE}</button></span><button class="oro" data-a="avanzar">Avanzar la semana</button>`;

/** @param {{ semanas: Array<{ fecha: string, pasaron: string[] }>, maximo: number }} p */
export const pasando = ({ semanas, maximo }) => `<div class="encabezado del-balance"><h2>Pasan las semanas</h2><p>${semanas.length} de ${maximo}</p></div>
  <ol class="las-que-pasan">${semanas.map((s) => `<li><b>${limpio(s.fecha)}</b><span>${s.pasaron.length ? s.pasaron.map(limpio).join('<br>') : 'Todo tranquilo.'}</span></li>`).join('')}<li class="esperando" aria-hidden="true">…</li></ol>`;

const OPCIONES = [
  { clave: 'importantes', nombre: 'Una competencia importante', detalle: 'Liga, Copa, Súper Serie, Grand Slam, Abierto de la República o Argentino' },
  { clave: 'otras', nombre: 'Cualquier otra competencia' },
  { clave: 'pedidos', nombre: 'Un alumno pide algo' },
  { clave: 'estresados', nombre: 'Un alumno está estresado' },
];
const MAXIMOS = [4, 8, 12];

const llave = ({ clave, nombre, detalle }, elegidos) => `<button class="freno-opcion" role="switch" aria-checked="${elegidos[clave]}" data-a="freno:${clave}"><span>${nombre}${detalle ? `<small>${detalle}</small>` : ''}</span><i class="freno-llave"></i></button>`;
export const papelDeFrenos = (elegidos) => `<section class="papel-de-frenos" role="dialog" aria-label="Qué te frena"><h2>¿Qué te frena?</h2><h3>Elegís vos</h3>${OPCIONES.map((o) => llave(o, elegidos)).join('')}
  <div class="freno-opcion"><span>Semanas como máximo</span><span class="freno-maximos">${MAXIMOS.map((n) => `<button aria-pressed="${n === elegidos.maximo}" data-a="maximo:${n}">${n}</button>`).join('')}</span></div>
  <h3>Frena siempre</h3><p>Los demás avisos (una lesión, un alumno que se va, una oferta, el curso), si no te alcanza la plata y si tu estrés llega a rojo.</p>
  <p>En las semanas que pasan solas no usás acciones ni acompañás a tus alumnos.</p><button class="oro" data-a="cerrarPapel">Listo</button></section>`;
