// "Clubes": un banderín por club, del mejor al más flojo, y la repisa con los últimos campeones.

import { coloresDe, escudoDe } from '../../comun/escudo.js';
import { COPAS } from '../imagenes.js';
import { aMano, datosAMano, deCerca, limpio } from './piezas.js';

const escudo = (c) => escudoDe(c.clubId ?? c.id, c.nombre, c.identidad);
function banderin(c, { etiqueta = 'button', clase = '' } = {}) {
  const [fondo, detalle] = coloresDe(escudo(c));
  return `<${etiqueta} class="banderin ${clase} ${c.esDelUsuario ? 'tuyo' : ''}" style="--fondo:${fondo};--detalle:${detalle}" ${etiqueta === 'button' ? `data-a="elegir:${limpio(c.id)}"` : ''}><span class="tela">${escudo(c)}<b>${c.nivel}</b></span>${etiqueta === 'button' ? `<small>${limpio(c.nombre)}</small>` : ''}</${etiqueta}>`;
}

const SEMESTRES = { 1: 'Primer semestre', 2: 'Segundo semestre' };
const NOMBRES = { honor: 'Honor', primera: '1ra', segunda: '2da', tercera: '3ra', cuarta: '4ta', quinta: '5ta', sexta: '6ta', septima: '7ma', octava: '8va' };
const copa = (imagen, titulo, abajo, campeon) => `<figure><img src="${imagen}" alt=""><figcaption><b>${limpio(campeon)}</b>${limpio(titulo)}<br>${limpio(abajo)}</figcaption></figure>`;
function repisa({ liga, copa: copas }) {
  const deLiga = liga.map((x) => { const [anio, n] = x.semestre.split('-'); return copa(COPAS.liga, `Liga, ${NOMBRES[x.categoria] ?? x.categoria}`, `${SEMESTRES[n]} de ${anio}`, x.campeon); });
  const deCopa = copas.map((x) => copa(COPAS.copa, `Copa de Clubes, llave ${x.llave}`, String(x.anio), x.campeon));
  return `<section class="repisa"><h2>Últimos campeones</h2>${deLiga.length + deCopa.length ? `<div class="estante" tabindex="0">${[...deCopa.reverse(), ...deLiga.reverse()].join('')}</div>` : '<p>Todavía no terminó ninguna Liga ni ninguna Copa.</p>'}</section>`;
}

/** `jugador`: solo él puede cambiar de club. */
const ficha = (c, puesto, total, jugador) => `<h2>${limpio(c.nombre)}</h2>${datosAMano(aMano('Zona', c.zona), aMano('Nivel', `${c.nivel} de 100, el ${puesto}° de ${total}`), aMano('Socios', c.socios), aMano('Mesas', c.mesas), aMano('Profes', c.profes))}
  ${c.esDelUsuario ? '<p class="aviso">Es tu club.</p>' : ''}${jugador ? '<div class="talon"><p><small>Para cambiar de club, tocá la bandera de tu habitación cuando abra el libro de pases.</small></p></div>' : ''}`;

export function vistaDeClubes({ clubes: { activos, campeones }, enDetalle, elegido, idsDeAlumnos }) {
  if (enDetalle) { const i = Math.max(0, activos.findIndex((c) => c.id === elegido)); return deCerca('Todos los clubes', banderin(activos[i], { etiqueta: 'div', clase: 'pieza' }), ficha(activos[i], i + 1, activos.length, !idsDeAlumnos)); }
  return `<div class="lista club-pared"><div class="banderines">${activos.map((c) => banderin(c)).join('')}</div>${repisa(campeones)}</div>`;
}
