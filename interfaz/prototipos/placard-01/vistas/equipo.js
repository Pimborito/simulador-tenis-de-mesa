// El equipo personal, en el papel de la camiseta: un entrenador y un sparring que paga él, en tres niveles, con lo que cambia cada uno antes de contratarlo.

import { aMano, cambio, datosAMano, dosBotones, limpio, renglon } from '../../comun/objetos/piezas.js';
import { plural } from '../datos.js';

const QUE_ES = 'Un entrenador y un sparring que trabajan solo para vos, además de la gente de tu club.';
const coma = (n) => String(n).replace('.', ',');
const alcanza = (semanas) => (semanas > 104 ? 'Más de dos años' : plural(semanas, 'semana', 'semanas'));

function asiCambia(o, { sinEquipo, opciones }) {
  const hoy = opciones.find((x) => x.esElTuyo); const conQuien = (que, cual) => { const nivel = (equipo) => String(Math.max(sinEquipo[cual], equipo?.[cual] ?? 0)); return cambio(que, nivel(hoy), nivel(o)); }; // si el del club es mejor, sigue ese
  return `<div class="asi-quedaria"><p>${limpio(o.efecto)}.</p><dl>${conQuien('Nivel del entrenador', 'entrenador')}${conQuien('Nivel del sparring', 'sparring')}${renglon('En cada partido', `+${coma(o.enPartido)} de nivel`)}${renglon('Tu límite, en dos años', `+${coma(o.hastaCuantoElTecho)} %`)}${renglon('Por año', o.sueldoPorAnio.texto)}${o.puedeContratarlo ? '' : renglon('Hoy te alcanza para', alcanza(o.semanas))}</dl>
    ${o.puedeContratarlo ? '' : `<p class="ojo">${limpio(o.motivo)}.</p>`}<button class="tinta" data-a="contratarEquipo:${o.clave}" ${o.puedeContratarlo ? '' : 'disabled'}>${hoy ? 'Cambiar a este equipo' : 'Contratarlo'}</button></div>`;
}
const opcion = (o, elegido, d) => `<button class="ficha-para-elegir equipo-personal" data-a="equipo:${o.clave}" aria-pressed="${o.clave === elegido}"><span><b>${limpio(o.nombre.replace('Equipo ', '').replace(/^./, (c) => c.toUpperCase()))}</b>${o.puedeContratarlo ? `Te alcanza para ${alcanza(o.semanas).toLowerCase()}` : 'Todavía no te alcanza'}</span><span><b>${limpio(o.sueldo.texto)}</b>por semana</span></button>${o.clave === elegido ? asiCambia(o, d) : ''}`;

/** El que tiene hoy: lo que cobra, para cuánto alcanza y lo que ya le dejó. */
function elSuyo(d, confirma) {
  const datos = datosAMano(aMano('Tengo', d.nombre), aMano('Desde', d.desde.texto), aMano('Cobra por semana', d.sueldoPorSemana.texto), aMano('Me alcanza para', alcanza(d.semanasQueAlcanza)), aMano('Mi límite ya subió', d.techoGanado ? `+${coma(d.techoGanado)} %` : null));
  if (confirma !== 'dejarEquipo') return `${datos}<div class="botones"><button class="linea" data-a="confirmar:dejarEquipo">Dejar el equipo</button></div>`;
  return `${datos}<div class="asi-quedaria"><h3>¿Dejás a tu equipo?</h3><p>Volvés a entrenar solo con la gente de tu club. Lo que ya ganaste te queda.</p>${dosBotones('Sigo con ellos', 'Sí, lo dejo', 'dejarEquipo')}</div>`;
}

export function equipoPersonal(d, { equipoElegido, confirma }) {
  const titulo = '<h3 data-parte="equipo">Mi equipo personal</h3>';
  if (d.faltaEdad) return `${titulo}<p class="nota">${QUE_ES} ${limpio(d.faltaEdad)}.</p>`;
  const otros = d.opciones.filter((o) => !o.esElTuyo);
  return `${titulo}${d.actual ? elSuyo(d, confirma) : `<p class="nota">${QUE_ES}</p>`}<div class="para-elegir">${otros.map((o) => opcion(o, equipoElegido, d)).join('')}</div>`;
}
