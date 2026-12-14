// "A dónde vas" (v0.48): elegir a qué competencias de los alumnos va el entrenador esta semana. Cada una cuesta una acción y el
// viaje. Solo dibuja los datos de ui/vistas/presencia.js; el toque le manda { tipo: 'presencia', clave } a la sesión.

import { kick, titulo, parrafo, datos, enlace, esc } from '../../kit/kit.js';

function dibujarCompetencia(c, enVivoPorEvento) {
  const cuando = `${c.cuando}${c.importante ? ' · IMPORTANTE' : ''}`;
  // Como en el boceto, lo que cambia ir se explica una vez que vas: en las importantes seguís los partidos; en las otras, no.
  const enVivo = !c.vas ? '' : c.importante ? `<div class="cuando">Seguís partidos en vivo: hasta ${esc(enVivoPorEvento)}, uno por ronda.</div>`
    : '<div class="cuando">No se sigue en vivo: tus alumnos juegan con el plan previo.</div>';
  const eleccion = c.vas
    ? `<span class="estado vas">● Vas</span>${enlace('No ir', { mensaje: { tipo: 'presencia', clave: c.clave } })}`
    : `${enlace('Ir', c.motivoDeNo ? null : { mensaje: { tipo: 'presencia', clave: c.clave } }, { clase: 'cd' })}${c.motivoDeNo ? `<span class="motivo">${esc(c.motivoDeNo)}</span>` : ''}`;
  return `<section class="evento"><div class="ir-cuerpo"><div class="ir-datos"><div class="kick cd">${esc(c.nombre)}</div><h2 class="nombre cd">${esc(c.texto)}</h2><div class="cuando">${esc(cuando)}</div>${enVivo}</div>`
    + `<div class="costo mono">${esc(c.costo)}</div><div class="eleccion">${eleccion}</div></div></section>`;
}

export function dibujarPresencia(d) {
  const izquierda = [
    kick(`Entrenar · Semana ${d.semana}`),
    titulo(['A dónde', 'vas']),
    `<div class="solo-pc">${parrafo('Cada competencia a la que vas cuesta una acción y el viaje, que pagás vos. Si no vas, tus alumnos juegan con el plan previo, lo cumplen menos y no hay time-out ni coucheo.')}</div>`,
    `<div class="solo-celu">${parrafo('Ir cuesta una acción y el viaje, que pagás vos. Sin vos, tus alumnos cumplen menos el plan y no hay time-out ni coucheo.')}</div>`,
    datos([['Acciones que te quedan', `${d.acciones.quedan} de ${d.acciones.total}`], ['Viajes de esta semana', d.viajes]]),
    datos([['Saldo', d.saldo]], 'solo-pc'),
  ].join('');
  const eventos = d.competencias.length ? d.competencias.map((c) => dibujarCompetencia(c, d.enVivoPorEvento)).join('') : parrafo('Esta semana no juegan tus alumnos.');
  const nota = '<p class="par nota solo-pc">Las competencias marcadas como importantes son las únicas donde podés sentarte en el banco y seguir los partidos de tus alumnos.</p>';
  return `<div class="columna ancha-ir">${izquierda}</div><div class="columna libre eventos">${eventos}${d.competencias.length ? nota : ''}</div>`;
}
