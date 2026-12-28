// La pizarra: una foto por alumno, con su nivel, lo que necesita y, en verde, lo que ya se decidió con él esta semana.

import { limpio } from '../../comun/objetos/piezas.js';

/** Hasta cuántos alumnos entran con cada tamaño de foto. */
const TAMANOS = [[2, 'pocos'], [6, 'algunos'], [Infinity, 'muchos']];
const LO_CORTO = { lesion: 'Lesión', estres: 'Estrés alto', animo: 'Ánimo bajo', pedido: 'Pidió algo' };

function foto(a) {
  const [aviso] = a.avisos;
  const abajo = aviso ? `<i class="${aviso.urgente ? 'urgente' : ''}">${LO_CORTO[aviso.tipo] ?? limpio(aviso.texto)}${a.avisos.length > 1 ? ` +${a.avisos.length - 1}` : ''}</i>` : '';
  const hecho = a.decidido.length ? `<i class="hecho">✓ ${a.decidido.length > 1 ? `${a.decidido[0]} +${a.decidido.length - 1}` : a.decidido[0]}</i>` : '';
  return `<button class="alumno" data-a="abrir:alumno:${limpio(a.id)}" aria-label="${limpio(`${a.completo}, nivel ${a.nivel}. ${a.avisos.map((x) => x.texto).join('. ')}`)}"><span class="foto"><img${a.peloAlto ? ' class="alto"' : ''} src="${a.cara}" alt="" decoding="sync"><b>${limpio(a.nombre)}</b><small>${a.edad} años<em>${a.nivel}</em></small></span><span class="anotado">${abajo}${hecho}</span></button>`;
}

const cuantas = ({ total, quedan }) => (quedan === 0 ? 'No te quedan acciones' : `Te ${quedan === 1 ? 'queda' : 'quedan'} <b>${quedan}</b> de ${total} acciones`);

export function pizarra({ alumnos, acciones, hayPedidos, todosAceptados }) {
  const [, tamano] = TAMANOS.find(([hasta]) => alumnos.length <= hasta);
  return `<div class="pizarra ${tamano}"><div class="de-arriba"><h2>Mis alumnos</h2><p>${cuantas(acciones)}</p></div>
    ${alumnos.length ? `<div class="alumnos">${alumnos.map(foto).join('')}</div>` : '<p class="vacia">Todavía no tenés alumnos.</p>'}
    ${hayPedidos ? `<button class="con-marcador" data-a="todos">${todosAceptados ? 'Sacar los pedidos aceptados' : 'Aceptar todos los pedidos'}</button>` : ''}</div>`;
}
