// La paleta: los siete atributos técnicos en su etiqueta y las gomas para elegir el material.

import { imagen } from '../imagenes.js';
import { enPesos } from '../datos.js';
import { deCerca, foto, limpio } from '../../comun/objetos/piezas.js';
import { atributosAMano } from './atributos.js';

const SOBRES = { basico: 'Básico', bueno: 'Bueno', profesional: 'Profesional' };

function material(accion) {
  if (!accion.disponible) return `<p class="nota">${limpio(accion.motivo)}.</p>`;
  const opciones = accion.parametros.calidad;
  const motivos = [...new Set(opciones.map((o) => o.motivo).filter(Boolean))];
  return `<div class="gomas">${opciones.map((o) => `<button class="goma ${o.clave}" data-a="material:${o.clave}" aria-pressed="${o.actual}" ${o.puede ? '' : 'disabled'}><b>${SOBRES[o.clave] ?? limpio(o.texto)}</b><span>${enPesos(o.costoPorSemana)}<small>por semana</small></span>${o.actual ? '<i>La que uso</i>' : ''}</button>`).join('')}</div>
    ${motivos.map((m) => `<p class="nota">${limpio(m)}.</p>`).join('')}`;
}

export const vistaDeLaPaleta = (d) => deCerca(foto(imagen('paleta')), `<h2>Técnica<b class="general">${d.promedio}</b></h2>${atributosAMano(d.atributos)}<h3>Gomas y madera</h3>${material(d.material)}`, 'carton');
