// La hoja de la semana: la grilla (una fila por alumno, una columna por cosa), la nota del principal y lo del entrenador.

import { limpio } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const CRUZ = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 8c6 5 12 11 18 17M25 7C19 13 12 19 7 25"/></svg>';

function casillero(a, { clave, nombre }) {
  const c = a.casilleros[clave];
  if (!c) return '<td class="vacio"></td>';
  const como = c.marcado ? 'marcado' : c.lapiz ? 'lapiz' : c.disponible ? '' : 'no';
  return `<td><button class="casillero ${como}" data-a="casillero:${clave}|${limpio(a.id)}" aria-pressed="${c.marcado}" aria-label="${limpio(`${nombre} de ${a.nombre}${c.ejercicio ? `: ${c.ejercicio}` : ''}${c.lapiz ? ', sugerido' : ''}`)}">${c.marcado || c.lapiz ? CRUZ : ''}</button></td>`;
}

const fila = (columnas) => (a) => `<tr><th scope="row"><span class="quien"><img${a.peloAlto ? ' class="alto"' : ''} src="${a.cara}" alt="" decoding="sync"><span><b>${limpio(a.nombre)}</b><small>${a.edad} años</small>${a.marcas.map((m) => `<i${m.urgente ? ' class="urgente"' : ''}>${limpio(m.texto)}</i>`).join('')}</span></span></th>${columnas.map((c) => casillero(a, c)).join('')}</tr>`;

function grilla({ alumnos, columnas, costos }) {
  if (!alumnos.length) return '<p class="vacia">Todavía no tenés alumnos.</p>';
  const pidieron = {}; // por ejercicio, quiénes lo pidieron
  for (const a of alumnos) if (a.casilleros.aceptarPedidos) (pidieron[a.casilleros.aceptarPedidos.ejercicio] ??= []).push(a.nombre);
  const pie = [...Object.entries(pidieron).map(([ejercicio, quienes]) => `Pedido de ${ejercicio.toLowerCase()}: ${quienes.join(', ')}.`), ...(costos.length ? [`${costos.join(' y ')}, por vez.`] : [])];
  return `<table class="grilla col-${columnas.length}"><thead><tr><th><span class="solo-lector">Alumno</span></th>${columnas.map((c) => `<th scope="col">${c.nombre}</th>`).join('')}</tr></thead><tbody>${alumnos.map(fila(columnas)).join('')}</tbody></table>
    ${pie.map((t) => `<p class="al-pie">${limpio(t)}</p>`).join('')}`;
}

function notaPegada({ nota }) {
  if (!nota) return '';
  const cosa = (c, i) => `<li${c.hecho ? ' class="hecho"' : ''}><p><b>${limpio(c.titulo)}.</b> ${limpio(c.texto)}</p>${c.hecho ? '<em>✓ Anotado</em>' : `<button data-a="consejo:${i}">${limpio(c.accion.texto)}</button>`}</li>`;
  return `<section class="nota-pegada"><h3>${limpio(nota.titulo)}</h3>${nota.detalle ? `<p class="ojo">${limpio(nota.detalle)}</p>` : ''}
    ${nota.cosas.length ? `<ul>${nota.cosas.map(cosa).join('')}</ul>` : '<p>Esta semana no tiene nada para decirte.</p>'}
    ${nota.tipo === 'propuesta' && nota.cosas.length ? `<button class="todo" data-a="propuesta">${nota.enUso ? 'Borrar todo' : 'Pasar todo en limpio'}</button>` : ''}</section>`;
}

export const tilde = (accion, marcado, texto, detalle, no) => `<button class="renglon${no ? ' no' : ''}" data-a="${accion}" aria-pressed="${marcado}"><span class="casillero chico${marcado ? ' marcado' : ''}">${marcado ? CRUZ : ''}</span><span>${limpio(texto)}<small>${limpio(detalle)}</small></span></button>`;

/** Cuántas quedan y un cuadradito por acción: las usadas, tachadas. */
export const cuadritos = ({ total, usadas, quedan }) => `<p>${quedan ? `Te ${quedan === 1 ? 'queda' : 'quedan'} <b>${quedan}</b> de ${total} acciones` : 'No te quedan acciones'}</p><span aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i${i < usadas ? ' class="usada"' : ''}></i>`).join('')}</span>`;

// Los renglones de lo del entrenador: los mismos en la hoja y en el papel «En qué se gastan».
export const deRedes = (redes) => (redes ? `<div class="renglon redes"><span>Publicar en redes<small>1 acción cada vez</small></span><span class="contador"><button data-a="redes:-1" aria-label="Una publicación menos"${redes.veces ? '' : ' disabled'}>−</button><b>${redes.veces}</b><button data-a="redes:1" aria-label="Una publicación más"${redes.puedeMas ? '' : ' disabled'}>+</button></span></div>` : '');
export const deCurso = (curso) => (curso?.nombre ? tilde('curso', curso.marcado, curso.nombre, curso.porQueNo ?? `Se lleva las acciones que queden · ${curso.costo}`, curso.porQueNo) : '');
export const deVacaciones = (v) => tilde('vacaciones', v.marcado, 'Irme de vacaciones', v.porQueNo ?? `Toda la semana · ${v.costo}`, v.porQueNo);
export const ocupados = (lista) => lista.map((o) => `<div class="renglon fijo"><span class="casillero chico marcado">${CRUZ}</span><span>${limpio(o.texto)}<small>${plural(o.acciones, 'acción', 'acciones')}</small></span></div>`).join('');

function loTuyo({ redes, vacaciones, curso, propias, ocupado }) {
  const lineas = [
    deRedes(redes), deCurso(curso), deVacaciones(vacaciones),
    ...propias.filter((p) => p.marcado).map((p) => tilde(p.accion, true, p.texto, p.detalle)), // lo marcado en «En qué se gastan», para sacarlo desde acá
    ocupados(ocupado),
    curso?.proximo ? `<p class="al-pie">Próximo curso: ${limpio(curso.proximo)}.</p>` : '',
  ];
  return `<section class="lo-tuyo"><h3>Lo tuyo</h3>${lineas.join('')}</section>`;
}

export const semana = (datos) => `<div class="semana"><div class="de-los-alumnos">${grilla(datos)}${loTuyo(datos)}</div>${notaPegada(datos)}</div>`;
