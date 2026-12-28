// La tablilla con su broche y la hoja: arriba las solapas y las acciones que quedan; abajo, la hoja elegida.

import { semana } from './semana.js';
import { torneos } from './torneos.js';

const HOJAS = { semana: { nombre: 'La semana', vista: semana }, torneos: { nombre: 'Torneos', vista: torneos } };

/** Un cuadradito por acción: las usadas, tachadas. */
const acciones = ({ total, usadas, quedan }) => `<div class="acciones"><p>${quedan ? `Te ${quedan === 1 ? 'queda' : 'quedan'} <b>${quedan}</b> de ${total} acciones` : 'No te quedan acciones'}</p><span aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i${i < usadas ? ' class="usada"' : ''}></i>`).join('')}</span></div>`;

export function planilla(datos, { hoja }) {
  const solapas = Object.entries(HOJAS).map(([clave, h]) => `<button data-a="hoja:${clave}" aria-pressed="${clave === hoja}">${h.nombre}${clave === 'torneos' && datos.torneos.length ? ` <small>${datos.torneos.length}</small>` : ''}</button>`).join('');
  return `<div class="tablilla"><span class="broche" aria-hidden="true"></span><div class="hoja-blanca">
    <div class="encabezado"><nav class="solapas">${solapas}</nav>${acciones(datos.acciones)}</div>${HOJAS[hoja].vista(datos)}</div></div>`;
}
