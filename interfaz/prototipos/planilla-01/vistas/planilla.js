// La tablilla con su broche y la hoja: arriba las solapas y las acciones que quedan; abajo, la hoja elegida. Al pasar varias, cómo van; y después, el balance.

import { semana } from './semana.js';
import { torneos } from './torneos.js';
import { balance } from './balance.js';
import { botonesDeLaSemana, pasando as semanasQuePasan } from './saltar.js';

const HOJAS = { semana: { nombre: 'La semana', vista: semana }, torneos: { nombre: 'Torneos', vista: torneos } };

/** Un cuadradito por acción: las usadas, tachadas. */
const acciones = ({ total, usadas, quedan }) => `<div class="acciones"><p>${quedan ? `Te ${quedan === 1 ? 'queda' : 'quedan'} <b>${quedan}</b> de ${total} acciones` : 'No te quedan acciones'}</p><span aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i${i < usadas ? ' class="usada"' : ''}></i>`).join('')}</span></div>`;

const tablilla = (hoja, pie) => `<div class="tablilla"><span class="broche" aria-hidden="true"></span><div class="hoja-blanca">${hoja}</div></div><div class="de-la-semana">${pie}</div>`;

export function planilla(datos, { hoja, balance: comoSalio, pasando }) {
  if (pasando) return tablilla(semanasQuePasan(pasando), '<button class="oro frenar" data-frenar>Frenar acá</button>');
  if (comoSalio) return tablilla(balance(comoSalio), '<button class="oro" data-a="seguirSemana">Seguir</button>');
  const solapas = Object.entries(HOJAS).map(([clave, h]) => `<button data-a="hoja:${clave}" aria-pressed="${clave === hoja}">${h.nombre}${clave === 'torneos' && datos.torneos.length ? ` <small>${datos.torneos.length}</small>` : ''}</button>`).join('');
  return tablilla(`<div class="encabezado"><nav class="solapas">${solapas}</nav>${acciones(datos.acciones)}</div>${HOJAS[hoja].vista(datos)}`, botonesDeLaSemana);
}
