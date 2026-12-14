// La ficha de un alumno (v0.46): su estado, el pedido, los atributos, el plan del time-out, la lesión y lo que se puede
// hacer esta semana. Los toques le piden al motor alternar una decisión (la charla, el psicólogo...).

import { kick, titulo, parrafo, datos, barrita, enlace, bloque, esc } from '../../kit/kit.js';

const decidir = (clave, id) => ({ mensaje: { tipo: 'decidir', clave, id } });

export function dibujarFicha(d) {
  const colorEstres = d.estres >= 75 ? 'rojo' : d.estres >= 60 ? 'naranja' : 'menta';
  const cabeza = [
    kick(`${d.esAlumna ? 'Alumna' : 'Alumno'} · ${d.categoria}`),
    titulo([d.nombre, d.apellido], { chico: true }),
    parrafo(`${d.edad} años. ${d.avisos.length ? d.avisos.map((a) => a.texto).join(' · ') + '.' : 'Sin novedades.'}`),
    datos([['Nivel', d.nivel], ['Relación', d.relacion], ['Estrés', d.estres], ['Ánimo', d.animo]]),
    barrita('Estrés', d.estres, colorEstres),
  ].join('');
  const pedido = d.pedido
    ? bloque('Pidió un ejercicio', `${parrafo(`Quiere trabajar: ${d.pedido.ejercicio}.`)}<div class="dos">${enlace('Aceptar', decidir('aceptarPedidos', d.id), { clase: `cd${d.pedido.aceptado ? ' sel' : ''}` })}${enlace('Rechazar', decidir('aceptarPedidos', d.id), { clase: `cd${d.pedido.aceptado ? '' : ' sel'}` })}</div>`)
    : '';
  const atributos = bloque('Atributos', `<div style="width:100%;display:flex;flex-direction:column;gap:12px">${d.atributos.map((a) => barrita(a.nombre, a.valor)).join('')}</div>`);
  const plan = d.plan
    ? bloque('Plan del time-out', `<div class="datos">${[['Al empezar', d.plan.inicial], ['Si pierde', d.plan.siPierde], ['Lectura', d.plan.lectura]].map(([r, v]) => `<div class="dato"><div class="cap">${esc(r)}</div><div class="valor">${esc(v)}</div></div>`).join('')}</div>`)
    : '';
  const lesion = bloque('Lesiones', parrafo(d.lesion ? `${d.lesion.texto}.` : d.volviendo ? 'Sin lesión, pero está volviendo de una.' : 'Sin lesión.'));
  const acciones = bloque(`Esta semana · quedan ${d.acciones.quedan} de ${d.acciones.total}`,
    `<div class="acciones">${d.haceres.map((h) => `<div>${enlace(h.hecho ? `${h.texto} ✓` : h.texto, h.disponible ? decidir(h.clave, d.id) : null, { clase: `cd${h.hecho ? ' sel' : ''}` })}${h.costo ? ` <span class="costo">${esc(h.costo)}</span>` : ''}</div>`).join('')}</div>`);
  return `<div class="columna media">${cabeza}${pedido}</div><div class="columna ancha">${atributos}${plan}${lesion}${acciones}</div>`;
}
