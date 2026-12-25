// "Lo que viene": la hoja con los torneos de las próximas semanas, lo que cuestan y si alcanza la plata. Va debajo de los afiches de la semana.

import { cartelDe } from '../carteles.js';
import { afiche, limpio } from './piezas.js';

/** Cómo llega con la plata, en pocas palabras y mirando ese torneo solo. */
const LLEGA = {
  alcanza: () => ['Te alcanza', ''],
  guardando: ({ topePorSemana: tope }) => ['Guardando, llegás', tope.valor ? `Gastá hasta ${tope.texto} por semana` : 'Sin gastar en clases ni salidas'],
  noLlega: () => ['No llegás', 'Ni guardando todo'],
};
const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

function renglon(t) {
  const [estado, como] = LLEGA[t.llega.clave](t.llega); const detalle = t.detalle.replace(/\s*\(.*\)/, ''); const mes = t.fecha.texto.split(' · ')[1].split(' ')[0];
  return `<li class="${t.llega.clave}"><span class="hojita"><i>Sem</i><b>${t.fecha.semana}</b></span>${afiche(cartelDe(t), { etiqueta: 'span', atributos: 'aria-hidden="true"' })}
    <span class="cual"><b>${limpio(t.nombre)}</b><small>${limpio([mayuscula(t.cuando), detalle.toLowerCase().includes(mes.toLowerCase()) ? '' : mes, detalle].filter(Boolean).join(' · '))}</small></span>
    <span class="plata"><b>${limpio(t.costo.texto)}</b><em>${estado}</em>${como ? `<small>${limpio(como)}</small>` : ''}</span></li>`;
}

/** En el celular la hoja queda varias pantallas más abajo: una tira de papel con los próximos, que lleva hasta ahí. */
export function irALoQueViene({ semanas, torneos }) {
  if (!torneos.length) return '';
  return `<button class="tira" data-a="loQueViene"><span class="abanico">${torneos.slice(0, 3).map((t) => afiche(cartelDe(t), { etiqueta: 'span', atributos: 'aria-hidden="true"' })).join('')}</span>
    <span><b>Lo que viene</b><small>${torneos.length === 1 ? '1 torneo' : `${torneos.length} torneos`} en ${semanas} semanas</small></span><i class="flecha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M5 13l7 7 7-7"/></svg></i></button>`;
}

export function loQueViene({ plata, torneos, paraIrATodos }) {
  if (!torneos.length) return '';
  const cuentas = [['Tenés', plata.tiene], ['Te quedan por semana', plata.quedaPorSemana], ['Clases y salidas', plata.gastaPorSemana]];
  return `<section class="viene"><header><h2>Lo que viene</h2><dl>${cuentas.map(([que, cuanto]) => `<div><dt>${que}</dt><dd>${limpio(cuanto.texto)}</dd></div>`).join('')}</dl></header>
    <ol>${torneos.map(renglon).join('')}</ol>${paraIrATodos ? `<p class="consejo">${limpio(paraIrATodos.texto)}</p>` : ''}</section>`;
}
