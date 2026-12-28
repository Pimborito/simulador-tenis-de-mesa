// Cómo sale a jugar: con qué plan arranca y a cuál cambia en el time-out si va perdiendo.

import { limpio } from '../../comun/objetos/piezas.js';

const CUANDO = { inicial: 'Arranca', siPierde: 'Si va perdiendo' };
const LE_VA = { bien: 'Le va', igual: 'Le da igual', mal: 'No le va', depende: 'Depende' };

const opcion = (o, cuando, elegida) => `<button class="ficha-para-elegir" data-a="plan:${cuando}:${o.clave}" aria-pressed="${o.clave === elegida}"><span><b>${limpio(o.nombre)}<em class="${o.leVa}">${LE_VA[o.leVa]}</em></b><small>${limpio(o.texto)}</small></span></button>`;

export function comoSaleAJugar({ plan }, { planAbierto }) {
  const elegidos = { inicial: [plan.inicial, plan.inicialClave], siPierde: [plan.siPierde, plan.siPierdeClave] };
  return `<h2 data-parte="plan">Cómo sale a jugar</h2>${Object.entries(CUANDO).map(([cuando, texto]) => `<button class="renglon-del-plan" data-a="verPlan:${cuando}" aria-expanded="${planAbierto === cuando}"><span>${texto}</span><b>${limpio(elegidos[cuando][0])}</b></button>${planAbierto === cuando ? `<div class="para-elegir planes">${plan.opciones.map((o) => opcion(o, cuando, elegidos[cuando][1])).join('')}</div>` : ''}`).join('')}`;
}
