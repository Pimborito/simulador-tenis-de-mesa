// El reloj: la energía en la esfera y, de cerca, los cinco estados y los avisos.

import { imagen } from '../imagenes.js';
import { deCerca, foto, limpio } from '../../comun/objetos/piezas.js';

const VUELTA = 2 * Math.PI * 42;
const aro = (valor, tono) => `<svg class="aro ${tono}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="lleno" cx="50" cy="50" r="42" stroke-dasharray="${(VUELTA * valor) / 100} ${VUELTA}" transform="rotate(-90 50 50)"/></svg>`;
const energiaDe = (d) => d.estados.find((e) => e.clave === 'energia');

export const esferaDelReloj = (d) => `<span class="esfera"><span>${aro(d.energia, energiaDe(d).tono)}<b>${d.energia}</b></span></span>`;

export function vistaDelReloj(d) {
  const energia = energiaDe(d);
  const reloj = `<div class="objeto reloj-grande">${foto(imagen('reloj')).replace('class="objeto"', '')}<div class="esfera"><span>${aro(energia.valor, energia.tono)}<b>${energia.valor}</b></span><small>Energía</small></div></div>`;
  const avisos = d.avisos.map((a) => `<li class="${a.urgente ? 'urgente' : ''}"><b>${limpio(a.titulo)}</b>${limpio(a.detalle)}</li>`).join('');
  return deCerca(reloj, `<h2>Cómo estoy</h2><ul class="estados">${d.estados.map((e) => `<li class="${e.tono}"><span>${e.nombre}</span><span class="medidor"><span style="width:${e.valor}%"></span></span><i>${e.valor}</i></li>`).join('')}</ul>${avisos ? `<ul class="avisos">${avisos}</ul>` : ''}`, 'pantalla');
}
