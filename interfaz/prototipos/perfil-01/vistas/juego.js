// Cómo juego: lo técnico, lo físico y lo mental, anotado a mano, y las gomas para elegir el material.

import { enPesos } from '../datos.js';
import { limpio } from '../../comun/objetos/piezas.js';

const SOBRES = { basico: 'Básico', bueno: 'Bueno', profesional: 'Profesional' };
const CIRCULO = '<svg class="circulo" viewBox="0 0 60 40" preserveAspectRatio="none" aria-hidden="true"><path d="M47 6C30-1 6 4 4 19c-2 15 24 20 40 14C62 26 58 8 34 4"/></svg>';

/** Los renglones de unos atributos: nombre, barra y número. Con `marca`, una raya en la barra donde está ese valor; con `de`, ese límite va escrito al lado del número. */
export const renglones = (atributos, detalle = null) => `<ul class="atributos">${atributos.map((a) => `<li class="${a.flojo ? 'flojo' : ''}"><span class="nombre">${detalle ? `<button class="se-toca" data-a="detalle:${a.clave}" aria-expanded="${Boolean(detalle(a))}">${limpio(a.nombre)}</button>` : `<span>${limpio(a.nombre)}</span>`}${a.subio ? '<i class="subio" title="Subió la semana pasada">▲</i>' : ''}${a.cambio ? `<i class="${a.cambio > 0 ? 'subio' : 'bajo'}">${a.cambio > 0 ? '+' : '−'}${Math.abs(a.cambio)}</i>` : ''}</span>
  <span class="barra"><span style="width:${a.valor}%"></span>${a.marca ? `<i class="marca" style="left:${a.marca}%"></i>` : ''}</span><b>${a.valor}${a.mejor ? CIRCULO : ''}${a.de ? `<small> de ${a.de}</small>` : ''}</b></li>${detalle?.(a) ?? ''}`).join('')}</ul>`;
/**
 * Un grupo: cada atributo con su barra pintada con lápiz, el mejor en un círculo y el más flojo subrayado.
 * Con `detalle`, cada renglón se toca y abajo aparece lo suyo: `detalle(atributo)` devuelve lo que se ve, o '' si está cerrado.
 */
export const grupo = (parte, nombre, { promedio, atributos }, detalle = null) => `<h2${parte ? ` data-parte="${parte}"` : ''}>${nombre}<b class="general">${promedio}</b></h2>${renglones(atributos, detalle)}`;
const referencias = (atributos) => `<p class="referencias">${atributos.some((a) => a.subio) ? '<span><i class="subio">▲</i> subió la semana pasada</span>' : ''}<span class="lo-mejor">lo mejor</span><span class="a-trabajar">a trabajar</span></p>`;

function material(accion) {
  if (!accion.disponible) return `<p class="nota">${limpio(accion.motivo)}.</p>`;
  const opciones = accion.parametros.calidad;
  const motivos = [...new Set(opciones.map((o) => o.motivo).filter(Boolean))];
  return `<div class="gomas">${opciones.map((o) => `<button class="goma ${o.clave}" data-a="material:${o.clave}" aria-pressed="${o.actual}" ${o.puede ? '' : 'disabled'}><b>${SOBRES[o.clave] ?? limpio(o.texto)}</b><span>${enPesos(o.costoPorSemana)}<small>por semana</small></span>${o.actual ? '<i>La que uso</i>' : ''}</button>`).join('')}</div>
    ${motivos.map((m) => `<p class="nota">${limpio(m)}.</p>`).join('')}`;
}

/** Los atributos de otro, por grupo: cada uno con su `cambio` desde que llegó, si lo trae. */
export const atributosDe = (grupos) => `${grupos.map((g) => grupo('', g.nombre, g)).join('')}${referencias([])}`;

export const comoJuego = ({ tecnica, fisico, mental, material: accion }) => `${grupo('tecnica', 'Técnica', tecnica)}${grupo('fisico', 'Físico', fisico)}${grupo('mental', 'Mental', mental)}${referencias([tecnica, fisico, mental].flatMap((g) => g.atributos))}<h2 data-parte="material">Gomas y madera</h2>${material(accion)}`;
