// "Mis alumnos", en la laptop del entrenador: los carnets del plantel y de los que ya no están y, de cada uno, sus torneos año por año con las medallas y las planillas.

import { medallaDe, plural } from '../datos.js';
import { carpetaDeHojas, hoja, pared } from './jugados.js';
import { limpio, vacio } from './piezas.js';

const iniciales = (nombre) => nombre.split(' ').map((p) => p[0]).join('').slice(0, 2);
const foto = ({ cara, nombre }) => `<span class="foto">${cara ? `<img src="${cara}" alt="">` : `<b>${limpio(iniciales(nombre))}</b>`}</span>`;
const torneos = (n) => (n ? plural(n, 'torneo', 'torneos') : 'Todavía sin torneos');
const delPlantel = ({ categoria, nivel }) => (categoria ? `${categoria} · Nivel ${nivel}` : '');

const carnet = (a, abajo) => `<button class="carnet" data-a="alumno:${limpio(a.id)}">${foto(a)}<span><b>${limpio(a.nombre)}</b>${abajo.filter(Boolean).map((t) => `<small>${limpio(t)}</small>`).join('')}</span></button>`;
const grupo = (titulo, carnets, clase = '') => (carnets.length ? `<section class="grupo ${clase}"><h2>${titulo}</h2><div class="carnets">${carnets.join('')}</div></section>` : '');

function losAlumnos({ alumnos, exAlumnos }) {
  if (!alumnos.length && !exAlumnos.length) return `<div class="lista">${vacio('Todavía no tenés alumnos', 'Acá van a estar, cada uno con sus torneos.')}</div>`;
  return `<div class="lista alumnos">${grupo('En tu plantel', alumnos.map((a) => carnet(a, [delPlantel(a), torneos(a.jugados)])))}
    ${grupo('Ya no están con vos', exAlumnos.map((a) => carnet(a, [torneos(a.jugados), `Con vos hasta ${Math.max(...a.anios)}`])), 'idos')}</div>`;
}

function unAlumno(a) {
  const medallas = a.torneos.filter(medallaDe); const titulos = medallas.filter((t) => medallaDe(t) === 'oro').length; const finales = titulos + medallas.filter((t) => medallaDe(t) === 'plata').length;
  const vacia = a.anios.length ? `Este año ${a.anio} no le dejó medallas.` : 'Todavía no jugó ningún torneo desde que es tu alumno.';
  return `<div class="detalle pared de-un-alumno" tabindex="-1">
    <header><button class="volver" data-a="volver"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Mis alumnos</button>${foto(a)}<h2>${limpio(a.nombre)}<small>${limpio(a.sigueSiendoAlumno ? delPlantel(a) : 'Ya no está con vos')}</small></h2></header>
    ${pared(medallas, { jugados: a.torneos.length, finales, titulos }, { etiqueta: 'span', vacia })}
    ${a.anios.length ? carpetaDeHojas(a.anios.map((anio) => ({ clave: String(anio), texto: String(anio) })), String(a.anio), 'anio', a.torneos.map((t) => hoja(t, { etiqueta: 'div', partidos: true })).join('')) : ''}</div>`;
}

export const vistaDeMisAlumnos = (d) => (d.enDetalle && d.alumno ? unAlumno(d.alumno) : losAlumnos(d));
