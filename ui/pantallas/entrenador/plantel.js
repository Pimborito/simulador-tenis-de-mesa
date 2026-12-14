// El plantel del entrenador (v0.46): cada alumno con lo que necesita. Toda la lista está en la página; en el celular se
// ven los primeros y el enlace "Ver los otros" abre el resto (el corte lo hace la hoja de estilo).

import { PLANTEL } from '../../../data/interfaz.js';
import { kick, titulo, parrafo, datos, esc, dato } from '../../kit/kit.js';

function dibujarAlumno(a) {
  const aviso = a.avisos[0];
  const avisoHtml = aviso ? `<div class="aviso${a.avisos.some((x) => x.urgente) ? ' urgente' : ''}">● ${esc(a.avisos.map((x) => x.texto).join(' · '))}</div>` : '';
  return `<button class="alumno" data-ir="ficha/${esc(a.id)}"><div class="nombre cd">${esc(a.completo)}</div><div class="quien">${esc(a.edad)} · ${esc(a.categoria)}</div>${avisoHtml}`
    + `<div class="mini">${dato('Nivel', a.nivel)}${dato('Estrés', a.estres)}${dato('Ánimo', a.animo)}</div></button>`;
}

export function dibujarPlantel(d) {
  const otros = Math.max(0, d.alumnos.length - PLANTEL.visiblesEnCelular);
  const rotulo = otros === 1 ? 'Ver al otro alumno' : `Ver los otros ${otros} alumnos`;
  const verOtros = otros ? `<button class="enlace" data-alternar="plantel-largo" data-rotulo="${rotulo}">${rotulo}</button>` : '';
  const izquierda = [
    kick(`Alumnos · ${d.club}`), titulo(['Tu', 'plantel']), parrafo('Tocá un alumno para ver su ficha: pedidos, plan del time-out, lesiones y qué hacer esta semana.'),
    datos([['Alumnos', `${d.cantidad} de ${d.cupo}`], ['Con aviso', d.conAviso]]),
  ].join('');
  return `<div class="columna media">${izquierda}</div><div class="columna ancha"><div class="plantel-largo" id="plantel-largo">${d.alumnos.map(dibujarAlumno).join('')}</div>${verOtros}</div>`;
}
