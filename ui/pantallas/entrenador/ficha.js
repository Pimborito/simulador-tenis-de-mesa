// La ficha de un alumno (v0.46): su estado, el pedido, los atributos, el plan del time-out, la lesión y lo que se puede
// hacer esta semana. En PC son tres columnas; en celular el boceto muestra solo el estado, el pedido y las acciones, y el
// resto va como enlaces "Ver" (todavía sin pantalla). Los toques le piden al motor alternar una decisión.

import { kick, titulo, parrafo, datos, barrita, enlace, bloque, selectorDePlan, abrirPanel, panel, esc } from '../../kit/kit.js';

const decidir = (clave, id) => ({ mensaje: { tipo: 'decidir', clave, id } });
const colorDelEstres = (estres) => (estres >= 75 ? 'rojo' : estres >= 60 ? 'naranja' : 'menta');

export function dibujarFicha(d) {
  const cabeza = [
    kick(`${d.esAlumna ? 'Alumna' : 'Alumno'} · ${d.categoria}`),
    titulo([d.nombre, d.apellido], { chico: true }),
    parrafo(`${d.edad} años · ${d.club}`),
    datos([['Nivel', d.nivel], ['Semanas con vos', d.semanas]]),
    barrita('Estrés', d.estres, colorDelEstres(d.estres)), barrita('Ánimo', d.animo),
  ].join('');
  const pedido = d.pedido
    ? bloque('Pidió un ejercicio', `${parrafo(`Quiere trabajar: ${d.pedido.ejercicio}.`)}<div class="dos">${enlace('Aceptar', decidir('aceptarPedidos', d.id), { clase: `cd${d.pedido.aceptado ? ' sel' : ''}` })}${enlace('Rechazar', decidir('aceptarPedidos', d.id), { clase: d.pedido.aceptado ? '' : 'sel' })}</div>`)
    : '';
  // La evolución: cada atributo con su cambio desde que llegó ("Derecha +3"). En el boceto se llama "Evolución del año"; se
  // acordó mostrar siempre la diferencia desde la llegada.
  const cambio = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : '0');
  const gruposDeAtributos = d.grupos.map((g) => `<div class="cap">${esc(g.nombre)}</div><div class="barras">${g.atributos.map((a) => barrita(`${a.nombre} ${cambio(a.cambio)}`, a.valor)).join('')}</div>`).join('');
  const atributos = bloque('Evolución', gruposDeAtributos);
  const textoDeLesion = d.lesion ? `${d.lesion.texto}.` : d.volviendo ? 'Sin lesión, pero está volviendo de una.' : 'Sin lesión.';
  const plan = bloque('Plan del time-out', `<div class="datos">${[['Al empezar', d.plan.inicial], ['Si pierde', d.plan.siPierde], ['Lectura', d.plan.lectura]].map(([r, v]) => `<div class="dato"><div class="cap">${esc(r)}</div><div class="valor">${esc(v)}</div></div>`).join('')}</div>${abrirPanel('Cambiar el plan', 'plan-ficha', d.plan.pendiente)}${selectorDePlan({ id: d.id, inicialClave: d.plan.inicialClave, siPierdeClave: d.plan.siPierdeClave, opciones: d.plan.opciones, abierto: d.plan.pendiente, idDelPanel: 'plan-ficha' })}`);
  const lesion = bloque('Lesiones', parrafo(textoDeLesion), 'solo-pc');
  const acciones = bloque(`Esta semana · 1 acción cada una`,
    `<div class="acciones">${d.haceres.map((h) => enlace(`${h.hecho ? '✓ ' : ''}${h.texto}${h.costo ? ` · ${h.costo}` : ''}`, h.disponible ? decidir(h.clave, d.id) : null, { clase: h.hecho ? 'sel' : '' })).join('')}</div>`);
  // En celular cada enlace de "Ver" abre su panel justo debajo.
  const plegable = (rotulo, idDelPanel, abierto, contenido) => `<div class="plegable">${abrirPanel(rotulo, idDelPanel, abierto)}${contenido}</div>`;
  const selector = selectorDePlan({ id: d.id, inicialClave: d.plan.inicialClave, siPierdeClave: d.plan.siPierdeClave, opciones: d.plan.opciones, abierto: d.plan.pendiente, idDelPanel: 'plan-ficha-celu' });
  const ver = bloque('Ver', `<div class="acciones">${plegable('Plan del time-out', 'plan-ficha-celu', d.plan.pendiente, selector)}${plegable('Evolución', 'evolucion-celu', false, panel('evolucion-celu', gruposDeAtributos))}${plegable('Lesiones', 'lesion-celu', false, panel('lesion-celu', parrafo(textoDeLesion)))}</div>`, 'solo-celu');
  return `<div class="columna media">${cabeza}${pedido}</div><div class="columna media solo-pc">${atributos}${plan}</div><div class="columna media">${lesion}${acciones}${ver}</div>`;
}
