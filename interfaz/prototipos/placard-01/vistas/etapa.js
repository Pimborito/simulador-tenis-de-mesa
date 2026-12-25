// Las dos decisiones grandes de la carrera, en el dorso del carnet: pedir la recategorización y dejar de jugar. Las dos piden confirmar.

import { limpio } from '../../comun/objetos/piezas.js';

const renglon = (que, valor) => `<div><dt>${que}</dt><dd><b>${limpio(valor)}</b></dd></div>`;
const dosBotones = (no, si, accion) => `<div class="dos-caminos"><button class="linea" data-a="confirmar">${no}</button><button class="tinta" data-a="${accion}">${si}</button></div>`;

const FALTA_EL_ENTRENADOR = 'Todavía no está lista la etapa de entrenador'; // sin sus pantallas, la partida no se podría seguir: al hacerlas, va en null
const enLista = (cosas) => new Intl.ListFormat('es').format(cosas);

/** Solo aparece cuando se puede pedir: con años sin jugar los torneos de la federación. */
export function recategorizarse({ recategorizacion, division, puntos }, confirma) {
  if (!recategorizacion) return '';
  const pedido = confirma === 'recategorizar'
    ? `<div class="asi-quedaria"><h3>¿La pedís?</h3><dl>${renglon('Hoy estás en', division.completa)}${renglon('Con', `${puntos.toLocaleString('es-AR')} puntos`)}</dl><p>Te cambian la división y los puntos según tu nivel de hoy: podés bajar o subir.</p><p>Para pedirla de nuevo tienen que pasar otros 5 años sin jugar.</p>${dosBotones('No, sigo así', 'Sí, pedirla', 'recategorizar')}</div>`
    : '<div class="botones"><button class="tinta" data-a="confirmar:recategorizar">Pedir la recategorización</button></div>';
  return `<h3>Recategorización</h3><p class="nota">Hace 5 años o más que no jugás los torneos de la federación. Podés pedir que te ubiquen por tu nivel de hoy.</p>${pedido}`;
}

/** Dejar de jugar y seguir de entrenador: no tiene vuelta atrás. */
export function dejarDeJugar({ retiro, club, vida }, confirma) {
  if (retiro.desde) return `<h2>Dejar de jugar</h2><p class="nota">Desde los ${retiro.desde} años podés retirarte y seguir de entrenador.</p>`;
  if (confirma !== 'retirarse') return `<h2>Dejar de jugar</h2><p class="nota">Cuando quieras, cerrás tu carrera de jugador y seguís de entrenador.</p><div class="botones"><button class="linea" data-a="confirmar:retirarse" ${FALTA_EL_ENTRENADOR ? 'disabled' : ''}>Retirarme de jugador</button></div>${FALTA_EL_ENTRENADOR ? `<p class="nota">${FALTA_EL_ENTRENADOR}.</p>` : ''}`;
  const sigue = [`Empezás de ayudante en ${limpio(club)}, y puede llamarte otro club.`, `Te quedan ${enLista([!retiro.debe && 'tu plata', 'tus cursos', (vida.hoy.estudio !== 'nada' || vida.titulos.length) && 'lo que estudiaste'].filter(Boolean))}.`, retiro.debe ? 'Lo que debés lo seguís debiendo.' : '', vida.hoy.trabajo !== 'nada' ? 'Dejás el trabajo que tenés hoy.' : ''].filter(Boolean);
  return `<h2>Dejar de jugar</h2><div class="asi-quedaria"><h3>Así termina tu carrera</h3><dl>${retiro.resumen.map(([que, valor]) => renglon(que, valor)).join('')}</dl><h3>Y lo que sigue</h3><ul>${sigue.map((x) => `<li>${x}</li>`).join('')}</ul><p class="ojo"><b>No hay vuelta atrás: no vas a poder volver a jugar en esta vida.</b></p>${dosBotones('Sigo jugando', 'Sí, me retiro', 'retirarse')}</div>`;
}
