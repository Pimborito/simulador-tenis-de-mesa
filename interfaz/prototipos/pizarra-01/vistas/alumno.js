// La ficha de un alumno: él de cuerpo entero y, al lado, tres pestañas: lo de esta semana, cómo juega y cómo está.

import { dondeDuele, fichaMedica, medidores } from '../../perfil-01/vistas/estado.js';
import { cartelito } from '../../comun/objetos/cartelito.js';
import { deCuerpoEntero } from '../../comun/objetos/ficha.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { atributosDe } from '../../perfil-01/vistas/juego.js';
import { plural } from '../datos.js';
import { comoSaleAJugar } from './plan.js';
import { suSesion } from './sesion.js';

function pedido({ nombre, pedido: p }) {
  if (!p) return '';
  return `<section class="nota-pegada ${p.aceptado ? 'aceptado' : ''}"><p>${p.aceptado ? 'Le dijiste que sí:' : `${limpio(nombre)} te pidió:`}<b>${limpio(p.ejercicio)}</b></p><button class="${p.aceptado ? 'linea' : 'tinta'}" data-a="alternar:aceptarPedidos">${p.aceptado ? 'Sacar' : 'Aceptar'}</button></section>`;
}
const hacer = (h) => `<button class="hacer" data-a="alternar:${h.clave}" aria-pressed="${h.hecho}" ${h.disponible ? '' : 'disabled'}><i aria-hidden="true"></i><span><b>${limpio(h.texto)}</b><small>${limpio(h.detalle)}</small></span></button>`;

const estaSemana = (a, s) => `${pedido(a)}<h2>Con ${limpio(a.nombre)}<small class="quedan">${plural(s.datos.acciones.quedan, 'acción', 'acciones')}</small></h2><div class="haceres">${a.haceres.map(hacer).join('')}</div>${suSesion(a, s)}${comoSaleAJugar(a, s)}`;

function comoJuega(a) {
  const { pasada } = a;
  return `${pasada ? `<h2>La semana pasada</h2>${datosAMano(aMano('Entrenó', plural(pasada.sesiones, 'turno', 'turnos')), aMano('Mejoró', pasada.subio.join(', ') || 'Casi nada'))}` : ''}${atributosDe(a.grupos)}<p class="nota">${a.semanas > 1 ? `En verde o en rojo, lo que cambió en las ${a.semanas} semanas que lleva con vos.` : 'Recién empieza con vos: acá se va a ver cuánto mejora.'}</p>`;
}

const comoEsta = (a) => `<h2>Cómo está</h2>${medidores(a.estados)}<h2>Ficha médica</h2>${fichaMedica({ lesion: a.lesion, volviendo: a.volviendo }, { deAlumno: true })}`;

const PESTANAS = { semana: { nombre: 'Esta semana', vista: estaSemana }, juego: { nombre: 'Cómo juega', vista: comoJuega }, estado: { nombre: 'Cómo está', vista: comoEsta, avisa: (a) => a.avisos.some((x) => x.tipo !== 'pedido') } };
const quienEs = (a) => `<div class="cartel-del-alumno"><b>${limpio(a.completo)}</b><span>${[`${a.edad} años`, a.categoria, a.comoJuega].filter(Boolean).map(limpio).join(' · ')}</span><em>${a.nivel}</em></div>`;

export function fichaDelAlumno(alumnos, s, id) {
  const a = alumnos[id];
  const pestanas = Object.entries(PESTANAS).map(([clave, p]) => `<button data-a="pestana:${clave}" aria-pressed="${clave === s.pestana}"${p.avisa?.(a) ? ' class="avisa"' : ''}>${p.nombre}</button>`).join('');
  return `${cartelito({ dibujo: 'cerrar', texto: 'La pizarra', accion: 'volver', clase: 'volver' })}<div class="vitrina">${deCuerpoEntero({ foto: s.entero, mano: a.mano }, dondeDuele(a))}${quienEs(a)}</div>
    <div class="ficha"><nav class="pestanas">${pestanas}</nav><article class="papel">${PESTANAS[s.pestana].vista(a, s)}</article></div>`;
}
