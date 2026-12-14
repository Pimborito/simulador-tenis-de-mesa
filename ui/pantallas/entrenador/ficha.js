// La ficha de un alumno (v0.46): su estado, el pedido, los atributos, el plan del time-out, la lesión y lo que se puede
// hacer esta semana. En PC son tres columnas; en celular el boceto muestra solo el estado, el pedido y las acciones, y el
// resto va como enlaces "Ver" (todavía sin pantalla). Los toques le piden al motor alternar una decisión.

import { kick, titulo, parrafo, datos, barrita, enlace, bloque, esc } from '../../kit/kit.js';

const decidir = (clave, id) => ({ mensaje: { tipo: 'decidir', clave, id } });
const colorDelEstres = (estres) => (estres >= 75 ? 'rojo' : estres >= 60 ? 'naranja' : 'menta');

export function dibujarFicha(d) {
  const cabeza = [
    kick(`${d.esAlumna ? 'Alumna' : 'Alumno'} · ${d.categoria}`),
    titulo([d.nombre, d.apellido], { chico: true }),
    parrafo(`${d.edad} años · ${d.club}`),
    datos([['Nivel', d.nivel]]),
    barrita('Estrés', d.estres, colorDelEstres(d.estres)), barrita('Ánimo', d.animo),
  ].join('');
  const pedido = d.pedido
    ? bloque('Pidió un ejercicio', `${parrafo(`Quiere trabajar: ${d.pedido.ejercicio}.`)}<div class="dos">${enlace('Aceptar', decidir('aceptarPedidos', d.id), { clase: `cd${d.pedido.aceptado ? ' sel' : ''}` })}${enlace('Rechazar', decidir('aceptarPedidos', d.id), { clase: d.pedido.aceptado ? '' : 'sel' })}</div>`)
    : '';
  // El boceto muestra la evolución del año con el cambio de cada atributo ("Derecha +3"); hasta que el motor guarde el
  // nivel de inicio de año se muestra el nivel actual.
  const atributos = bloque('Atributos', `<div class="barras">${d.atributos.map((a) => barrita(a.nombre, a.valor)).join('')}</div>`);
  const plan = d.plan
    ? bloque('Plan del time-out', `<div class="datos">${[['Al empezar', d.plan.inicial], ['Si pierde', d.plan.siPierde], ['Lectura', d.plan.lectura]].map(([r, v]) => `<div class="dato"><div class="cap">${esc(r)}</div><div class="valor">${esc(v)}</div></div>`).join('')}</div>${enlace('Cambiar el plan', null)}`)
    : '';
  const lesion = bloque('Lesiones', parrafo(d.lesion ? `${d.lesion.texto}.` : d.volviendo ? 'Sin lesión, pero está volviendo de una.' : 'Sin lesión.'), 'solo-pc');
  const acciones = bloque(`Esta semana · 1 acción cada una`,
    `<div class="acciones">${d.haceres.map((h) => enlace(`${h.hecho ? '✓ ' : ''}${h.texto}${h.costo ? ` · ${h.costo}` : ''}`, h.disponible ? decidir(h.clave, d.id) : null, { clase: h.hecho ? 'sel' : '' })).join('')}</div>`);
  const ver = bloque('Ver', `<div class="acciones">${enlace('Plan del time-out', null)}${enlace('Evolución del año', null)}${enlace('Lesiones', null)}</div>`, 'solo-celu');
  return `<div class="columna media">${cabeza}${pedido}</div><div class="columna media solo-pc">${atributos}${plan}</div><div class="columna media">${lesion}${acciones}${ver}</div>`;
}
