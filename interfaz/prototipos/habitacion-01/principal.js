// La habitación del jugador, provisoria: el cuarto de Inicio 04 en una foto quieta, los datos de la vida que se abrió (`?vida=1|2|3`) y los seis objetos, que todavía no abren.
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { crearVidas, etapaDe, PANTALLAS } from '../comun/vidas/vidas.js';
import { OBJETOS } from './medidas.js';

const CARTELES = { placard: 'Placard', celular: 'Celular', album: 'Álbum', lata: 'Ahorros', laptop: 'Laptop', cuaderno: 'Cuaderno' };
const $ = (que) => document.querySelector(que);
const parada = matchMedia('(max-aspect-ratio: 1/1)'); const vidas = crearVidas(); const lugar = Number(new URLSearchParams(location.search).get('vida'));

function avisar(texto) { const a = $('#aviso'); a.textContent = texto; clearTimeout(avisar.reloj); avisar.reloj = setTimeout(() => { a.textContent = ''; }, 3000); }

function objetos() {
  const donde = OBJETOS[parada.matches ? 'celular' : 'pc'];
  $('#escena').innerHTML = Object.entries(CARTELES).map(([cual, texto]) => { const [x, y, x2, y2] = donde[cual]; return `<button class="cosa ${cual}" data-a="${cual}" style="--x:${x};--y:${y};--w:${x2 - x};--h:${y2 - y}"><span class="cartel">${texto}</span></button>`; }).join('');
}
const cabecera = ({ persona, club, clubId, identidadDelClub, fecha, saldo }) => `<div class="persona">${clubId ? escudoDe(clubId, club, identidadDelClub) : ''}<div><h1>${limpio(persona.completo)}</h1><p>${persona.edad} años</p><p>${limpio(club ?? 'Sin club')}</p></div></div><p class="hoy"><span>${limpio(fecha)}</span><b id="saldo">${limpio(saldo)}</b></p>`;

addEventListener('click', ({ target }) => {
  const que = target.closest('[data-a]')?.dataset.a; if (!que) return;
  if (que === 'salir') location.href = PANTALLAS.portada; else avisar(`${CARTELES[que]}: todavía no está conectado.`);
});
parada.addEventListener('change', objetos);

try {
  if (!lugar) location.replace(PANTALLAS.portada);
  await vidas.iniciar(); if (!(await vidas.listar())[lugar - 1]) throw new Error('No hay ninguna vida guardada en ese lugar de la mesa.');
  const { estado } = await vidas.abrir(lugar);
  if (estado.etapa !== 'jugador') throw new Error(`${etapaDe({ etapa: estado.etapa, sexo: estado.persona.sexo })}: por ahora solo está la habitación del jugador.`);
  $('body > header').innerHTML = cabecera(await vidas.servicio.ver('inicioJugador')); objetos(); $('#cargando').hidden = true;
} catch (error) { $('#cargando').innerHTML = `<div><p>${limpio(error.message)}</p><button class="oro" data-a="salir">Ir a la pantalla principal</button></div>`; }
