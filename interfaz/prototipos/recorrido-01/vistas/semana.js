// La hoja de la izquierda: los siete días con sus franjas. A medida que pasan se tachan y muestran lo que se hizo.

import { figurita, limpio } from '../../cuaderno-01/dibujos.js';

const TACHADO = '<svg class="tachado" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 27C22 17 38 25 52 17S82 20 97 10"/></svg>';
const CORTOS = { malo: 'Malo', normal: 'Normal', inspirado: 'Inspirado' };

function franja(f, escudo) {
  const cambio = f.antes ? `<i class="antes">${figurita(f.antes, escudo)}</i>` : '';
  const titulo = f.antes ? `${f.texto}, en lugar de ${f.antes.texto.toLowerCase()}` : f.texto;
  return `<span class="franja ${f.antes ? 'cambiada' : ''}" title="${limpio(titulo)}">${f.actividad.tipo === 'libre' ? '' : figurita(f.actividad, escudo)}${cambio}</span>`;
}

export const dia = (d, escudo) => `<strong>${d.nombre.slice(0, 3)}${TACHADO}</strong>${d.franjas.map((f) => franja(f, escudo)).join('')}<span class="sellos"></span>`;

/** `titulo`: la fecha, o cuántas semanas pasaron. `enPlan`: todavía no se jugó, así que no hay nada para pegar. */
export const hojaDeLaSemana = ({ titulo, dias, escudo, enPlan = false }) => `<h2>${limpio(titulo)}</h2>
  <div class="dias">${dias.map((d) => `<div class="dia" data-dia="${d.dia}">${dia(d, escudo)}</div>`).join('')}</div>${enPlan ? '' : '<div class="pegados"></div>'}`;

/** Cómo salió el entrenamiento de ese día. */
export const sello = ({ estadoDia, estadoDiaTexto }) => `<em class="sello ${estadoDia}" aria-label="${limpio(estadoDiaTexto)}">${CORTOS[estadoDia] ?? limpio(estadoDiaTexto)}</em>`;

/** Por qué cambió el plan ese día. */
export function correcciones(d) {
  const motivos = d.franjas.filter((f) => f.antes && f.motivos.length).map((f) => f.motivos.map((m) => m.texto ?? m).join(' '));
  return [...new Set(motivos)];
}
