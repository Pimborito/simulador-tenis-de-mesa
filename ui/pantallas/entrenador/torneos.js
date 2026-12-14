// "Torneos de la semana" (v0.48): las competencias de los alumnos con si el entrenador va, y las que vienen. Solo dibuja los datos de
// ui/vistas/torneos.js. En celular el boceto es más corto: título "Torneos", texto breve y las que vienen detrás de un enlace.

import { kick, titulo, parrafo, datos, enlace, bloque, abrirPanel, panel, esc } from '../../kit/kit.js';

const juegan = (n) => (n === 0 ? 'Ninguno de tus alumnos puede jugar' : `${n === 1 ? 'Puede' : 'Pueden'} jugar ${n} de tus alumnos`);

function dibujarCompetencia(c) {
  const cuando = [c.cuando, c.importante ? 'importante: seguís en vivo' : ''].filter(Boolean).join(' · ');
  return `<section class="evento"><div class="kick cd">${esc(c.nombre)}</div>`
    + `<div class="cabeza"><h2 class="nombre cd">${esc(c.texto)}</h2><span class="estado${c.vas ? ' vas' : ''}">${c.vas ? '● Vas' : 'No vas'}</span></div>`
    + `<div class="cuando">${esc(cuando)}</div>${c.puedenJugar === null ? '' : `<div class="juegan">${esc(juegan(c.puedenJugar))}</div>`}</section>`;
}

const listaDeProximas = (masAdelante) => masAdelante.map((p) => `<div class="competencia"><span>${esc(p.nombre)}</span><span class="aparte">Semana ${esc(p.semana)}</span></div>`).join('');

export function dibujarTorneos(d) {
  const izquierda = [
    kick(`Entrenar · Semana ${d.semana}`),
    `<div class="grupo solo-pc">${titulo(['Torneos', 'de la semana'])}${parrafo('Lo que juegan tus alumnos esta semana. Para ir a una competencia usás una acción y pagás el viaje.')}</div>`,
    `<div class="grupo solo-celu">${titulo('Torneos')}${parrafo('Lo que juegan tus alumnos esta semana.')}</div>`,
    datos([['Competencias', d.competencias.length], ['Vas a', d.vas]]),
    enlace('A dónde vas', { ir: 'presencia' }, { clase: 'cd ancho' }),
  ].join('');
  const eventos = d.competencias.length ? d.competencias.map(dibujarCompetencia).join('') : parrafo('Esta semana no juegan tus alumnos.');
  const celuProximas = d.masAdelante.length ? `<div class="plegable solo-celu">${abrirPanel('Ver las que vienen', 'proximas', false)}${panel('proximas', listaDeProximas(d.masAdelante))}</div>` : '';
  const pcProximas = d.masAdelante.length ? `<div class="columna chica solo-pc">${bloque('Más adelante', listaDeProximas(d.masAdelante))}</div>` : '';
  return `<div class="columna media">${izquierda}</div><div class="columna eventos">${eventos}${celuProximas}</div>${pcProximas}`;
}
