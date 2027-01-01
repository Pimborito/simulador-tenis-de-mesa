// La hoja «Ver chicos»: las fotos de los que se pueden ir a ver esta semana y, abajo, los que ya se vieron. En azul lo que se sabe de cada uno y en verde lo decidido.

import { limpio } from '../../comun/objetos/piezas.js';
import { cuantas } from './pizarra.js';

const sabido = ({ informe }) => (informe ? `<i>Potencial ${informe.potencial.desde}–${informe.potencial.hasta}</i>` : '<i class="sin-ver">Sin ver</i>');
const LO_INVITAS = { lo: '✓ Lo invitás', la: '✓ La invitás' };
const decidido = ({ mirar, invitar, lo }) => [mirar?.hecho && `<i class="hecho">✓ Vas a ver${lo}</i>`, invitar?.hecho && `<i class="hecho">${LO_INVITAS[lo]}</i>`].filter(Boolean).join('');

const foto = (c) => `<button class="alumno chico" data-a="abrir:chico:${limpio(c.id)}" aria-label="${limpio(`${c.completo}, ${c.edad} años, ${c.club.nombre ?? 'sin club'}`)}"><span class="foto"><img data-chico="${limpio(c.id)}" alt="" decoding="sync"><span class="de-su-club">${c.escudo}</span><b>${limpio(c.nombre)}</b><small>${c.edad} años</small></span><span class="anotado">${sabido(c)}${decidido(c)}</span></button>`;
const fotos = (lista) => `<div class="alumnos">${lista.map(foto).join('')}</div>`;

export function chicos({ deLaSemana, vistosAntes, acciones, viaje, esPrincipal, lugares }) {
  const reclutar = esPrincipal ? `Lugares para invitar: <b>${lugares.quedan}</b> de ${lugares.total}` : 'Invitarlos al club es del entrenador principal';
  return `<div class="pizarra muchos"><div class="de-arriba chicos-arriba"><p>${cuantas(acciones)}</p><small>Ir a ver a uno: ${acciones.costoDeMirar} acciones y ${viaje} de viaje. ${reclutar}.</small></div>
    ${deLaSemana.length ? `<h2>Para ir a ver esta semana</h2>${fotos(deLaSemana)}` : '<p class="vacia">Esta semana no hay chicos para ir a ver.</p>'}
    ${vistosAntes.length ? `<h2>Los que ya viste</h2>${fotos(vistosAntes)}` : ''}</div>`;
}
