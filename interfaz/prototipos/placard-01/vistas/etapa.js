// Las dos decisiones grandes de la carrera, en el dorso del carnet: pedir la recategorización y dejar de jugar. Las dos piden confirmar.

import { limpio } from '../../comun/objetos/piezas.js';

export const renglon = (que, valor) => `<div><dt>${que}</dt><dd><b>${limpio(valor)}</b></dd></div>`;
export const dosBotones = (no, si, accion) => `<div class="dos-caminos"><button class="linea" data-a="confirmar">${no}</button><button class="tinta" data-a="${accion}">${si}</button></div>`;

const FALTA_EL_ENTRENADOR = 'Todavía no está lista la etapa de entrenador'; // sin sus pantallas, la partida no se podría seguir: al hacerlas, va en null
const enLista = (cosas) => new Intl.ListFormat('es').format(cosas);

const anios = (n) => (n === 1 ? '1 año' : `${n} años`);
const enPuntos = (n) => `${n.toLocaleString('es-AR')} puntos`;

/** Solo aparece si dejó de jugar los torneos de la federación: cuánto le falta para pedirla o dónde quedaría. */
export function recategorizarse({ recategorizacion: r, division, puntos }, confirma) {
  if (!r) return '';
  const hace = r.anios ? `Hace ${anios(r.anios)} que no jugás los torneos de la federación.` : 'Hace menos de un año que no jugás los torneos de la federación.';
  if (!r.disponible) return `<h3>Recategorización</h3><p class="nota">${hace} A los ${r.hacenFalta} podés pedir que te ubiquen por tu nivel de ese momento.</p>`;
  const pedido = confirma === 'recategorizar'
    ? `<div class="asi-quedaria"><h3>¿La pedís?</h3><dl>${renglon('Hoy estás en', `${division.completa}, ${enPuntos(puntos)}`)}</dl><h3>Por tu nivel, quedarías en</h3><ol class="chances">${r.quedaria.map((q) => `<li style="--chance:${q.chance}%"><b>${limpio(q.divisionTexto)}</b><span>${enPuntos(q.puntos)}</span><em>${q.chance} %</em></li>`).join('')}</ol><p>Para pedirla de nuevo tienen que pasar otros ${r.hacenFalta} años sin jugar.</p>${dosBotones('No, sigo así', 'Sí, pedirla', 'recategorizar')}</div>`
    : '<div class="botones"><button class="tinta" data-a="confirmar:recategorizar">Pedir la recategorización</button></div>';
  return `<h3>Recategorización</h3><p class="nota">${hace} Podés pedir que te ubiquen por tu nivel de hoy.</p>${pedido}`;
}

/** Dejar de jugar y seguir de entrenador: no tiene vuelta atrás. */
export function dejarDeJugar({ retiro, club, vida }, confirma) {
  if (retiro.desde) return `<h2>Dejar de jugar</h2><p class="nota">Desde los ${retiro.desde} años podés retirarte y seguir de entrenador.</p>`;
  if (confirma !== 'retirarse') return `<h2>Dejar de jugar</h2><p class="nota">Cuando quieras, cerrás tu carrera de jugador y seguís de entrenador.</p><div class="botones"><button class="linea" data-a="confirmar:retirarse" ${FALTA_EL_ENTRENADOR ? 'disabled' : ''}>Retirarme de jugador</button></div>${FALTA_EL_ENTRENADOR ? `<p class="nota">${FALTA_EL_ENTRENADOR}.</p>` : ''}`;
  const sigue = [`Empezás de ayudante en ${limpio(club)}, y puede llamarte otro club.`, `Te quedan ${enLista([!retiro.debe && 'tu plata', 'tus cursos', (vida.hoy.estudio !== 'nada' || vida.titulos.length) && 'lo que estudiaste'].filter(Boolean))}.`, retiro.debe ? 'Lo que debés lo seguís debiendo.' : '', vida.hoy.trabajo !== 'nada' ? 'Dejás el trabajo que tenés hoy.' : ''].filter(Boolean);
  return `<h2>Dejar de jugar</h2><div class="asi-quedaria"><h3>Así termina tu carrera</h3><dl>${retiro.resumen.map(([que, valor]) => renglon(que, valor)).join('')}</dl><h3>Y lo que sigue</h3><ul>${sigue.map((x) => `<li>${x}</li>`).join('')}</ul><p class="ojo"><b>No hay vuelta atrás: no vas a poder volver a jugar en esta vida.</b></p>${dosBotones('Sigo jugando', 'Sí, me retiro', 'retirarse')}</div>`;
}
