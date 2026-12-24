// Crear al jugador: primero cómo es y después quién es. Todo lo que se elige sale de `estado.opciones` del motor; `?paso=2` abre la planilla.

import { pintarPersona, preparar, ropaDe } from '../comun/persona/persona.js';
import { crearVidas, PANTALLAS } from '../comun/vidas/vidas.js';
import { carnet } from './vistas/carnet.js';
import { comoEs, marcar, pintarCopias } from './vistas/comoEs.js';
import { EDADES, quienEs } from './vistas/quienEs.js';

const $ = (que) => document.querySelector(que);
const vidas = crearVidas(new URL('./trabajador.js', import.meta.url)); const { servicio } = vidas;
const main = $('main'); let opciones; let vida; let grupo = 'pelo'; let paso = new URLSearchParams(location.search).get('paso') === '2' ? 2 : 1;

const club = () => opciones.zonas.find((z) => z.clave === vida.zona).club;
const edad = () => (vida.arranque === 'deGrande' ? vida.edad : EDADES[vida.arranque]);
const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)].clave;
const quien = async () => ({ aspecto: vida.aspecto, sexo: vida.sexo, ropa: await ropaDe(club()) });

function avisar(texto) { const a = $('#aviso'); a.textContent = texto; a.className = 'error'; clearTimeout(avisar.reloj); avisar.reloj = setTimeout(() => { a.textContent = ''; }, 3500); }

async function dibujar() {
  document.body.dataset.paso = paso;
  main.innerHTML = `<h1>${paso === 1 ? '¿Cómo es?' : '¿Quién es?'}</h1><section class="carnet"></section><section class="${paso === 1 ? 'copias' : 'planilla'}"></section>
    <footer><button class="chico" data-a="volver">Volver</button><button class="chico" data-a="azar">Al azar</button><button class="oro" data-a="seguir">${paso === 1 ? 'Seguir' : 'Empezar'}</button></footer>`;
  if (paso === 1) $('.copias').innerHTML = comoEs(opciones);
  await actualizar();
}

/** Vuelve a poner el carnet y lo elegido, sin tocar lo que se está escribiendo. */
async function actualizar({ planilla = true } = {}) {
  const viejo = $('.retrato canvas'); $('.carnet').innerHTML = carnet({ paso, vida, opciones, club: club(), edad: edad() }); if (viejo) $('.retrato canvas').replaceWith(viejo); // el mismo lienzo: no parpadea
  if (paso === 1) marcar($('.copias'), vida.aspecto, grupo); else if (planilla) $('.planilla').innerHTML = quienEs({ vida, opciones, club: club() });
  await retratar();
}

async function retratar() {
  const persona = await quien(); const lienzo = $('.retrato canvas'); const encuadre = paso === 1 ? 'busto' : 'cara';
  if (paso === 1) pintarCopias($('.copias'), persona);
  try { await pintarPersona(lienzo, persona, { encuadre }); } catch { await pintarPersona(lienzo, persona, { encuadre, enChico: true }); avisar('No se pudo bajar una de las fotos: se ve en chico.'); }
}

async function sortear() {
  const { persona } = await servicio.enviar('sortear');
  if (paso === 1) Object.assign(vida, { sexo: persona.sexo, aspecto: persona.aspecto });
  else { while (true) { const { persona: otra } = await servicio.enviar('sortear'); if (otra.sexo === vida.sexo) { vida.nombre = otra.nombre; break; } } Object.assign(vida, { zona: persona.zona, estilo: persona.estilo, arranque: alAzar(opciones.arranques), familia: alAzar(opciones.familias) }); }
}

/** Crea la vida, la guarda en el primer lugar libre de la mesa y entra a su habitación. */
async function empezar() {
  vida.nombre = vida.nombre.trim().replace(/\s+/g, ' ');
  if (!vida.nombre) { avisar('Falta el nombre.'); $('[name=nombre]').focus(); return; }
  const boton = $('[data-a=seguir]'); if (boton.disabled) return; boton.disabled = true;
  try {
    const lugar = await vidas.lugarLibre(); if (!lugar) { sinLugar(); return; }
    await servicio.enviar('nuevaPartida', { ...vida, edad: edad() }); await vidas.guardar(lugar);
    location.replace(PANTALLAS.habitacion(lugar)); // reemplaza a esta pantalla: volver atrás no puede crear la misma vida otra vez
  } finally { boton.disabled = false; }
}
function sinLugar() {
  $('#lista').innerHTML = `<h2>No queda lugar en la mesa</h2><p>Ya hay tres vidas guardadas. Para empezar otra, borrá una desde la pantalla principal.</p><a class="oro" href="${PANTALLAS.portada}">Ir a la pantalla principal</a>`;
  $('#lista').showModal();
}

const ACCIONES = {
  sexo: (cual) => { vida.sexo = cual; }, aspecto: (parte, valor) => { vida.aspecto = { ...vida.aspecto, [parte]: parte === 'anteojos' ? valor === 'true' : valor }; }, grupo: (cual) => { grupo = cual; },
  arranque: (cual) => { vida.arranque = cual; }, estilo: (cual) => { vida.estilo = cual; }, familia: (cual) => { vida.familia = cual; }, edad: (cuanto) => { vida.edad += Number(cuanto); }, azar: sortear,
};
async function atender([que, ...datos]) {
  if (que === 'volver') { if (paso === 1) { location.href = PANTALLAS.portada; return undefined; } paso = 1; return dibujar(); }
  if (que === 'seguir') { if (paso === 2) return empezar(); paso = 2; return dibujar(); }
  const conFoco = document.activeElement?.dataset?.a; await ACCIONES[que](...datos); await actualizar(); if (conFoco) document.querySelector(`[data-a="${conFoco}"]`)?.focus({ preventScroll: true }); return undefined;
}
addEventListener('click', ({ target }) => { const b = target.closest('[data-a]'); if (b) atender(b.dataset.a.split(':')).catch((e) => avisar(e.message)); });
main.addEventListener('input', ({ target }) => { if (target.name === 'nombre') { vida.nombre = target.value; $('.datos h2').textContent = vida.nombre.trim() || 'Sin nombre'; } });
main.addEventListener('change', ({ target }) => { if (target.name === 'zona') { vida.zona = target.value; actualizar(); } });
main.addEventListener('keydown', ({ key, target }) => { if (key === 'Enter' && target.name === 'nombre') target.blur(); });
matchMedia('(max-aspect-ratio: 1/1)').addEventListener('change', () => retratar());

try {
  await Promise.all([vidas.iniciar(), preparar()]); ({ estado: { opciones } } = await servicio.enviar('estado'));
  const { persona } = await servicio.enviar('sortear'); vida = { sexo: persona.sexo, aspecto: persona.aspecto, nombre: '', zona: persona.zona, arranque: 'deChico', edad: EDADES.deGrande, estilo: persona.estilo, familia: 'media' };
  main.hidden = false; await dibujar(); $('#cargando').hidden = true; if (!await vidas.lugarLibre()) sinLugar();
} catch (error) { $('#cargando').textContent = error.message; }
