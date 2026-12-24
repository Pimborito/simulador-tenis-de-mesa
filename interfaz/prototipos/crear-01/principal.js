// Crear al jugador: primero cómo es y después quién es. Todo lo que se elige sale de `estado.opciones` del motor; `?paso=2` abre la planilla.

import { crearServicio } from '../comun/servicio.js';
import { limpio } from '../comun/objetos/piezas.js';
import { pintarPersona, preparar, ropaDe } from '../comun/persona/persona.js';
import { carnet, deJugar } from './vistas/carnet.js';
import { comoEs, marcar, pintarCopias } from './vistas/comoEs.js';
import { EDADES, quienEs } from './vistas/quienEs.js';

const PORTADA = '../portada-01/';
const $ = (que) => document.querySelector(que);
const servicio = crearServicio(new URL('./trabajador.js', import.meta.url));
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

async function empezar() {
  vida.nombre = vida.nombre.trim().replace(/\s+/g, ' ');
  if (!vida.nombre) { avisar('Falta el nombre.'); $('[name=nombre]').focus(); return; }
  const { estado } = await servicio.enviar('nuevaPartida', { ...vida, edad: edad() }); const p = estado.persona; const dialogo = $('#lista');
  dialogo.innerHTML = `<h2>${limpio(p.nombre)} ya tiene su carnet</h2><p>${p.edad} años, ${deJugar(p.sexo)} de ${limpio(p.club)}.</p><p class="nota">Es un prototipo: la vida se creó de verdad en el motor, pero la habitación todavía no está conectada.</p><a class="oro" href="${PORTADA}">Ir a la pantalla principal</a><button class="borde" data-a="cerrar">Seguir probando</button>`;
  dialogo.showModal();
}

const ACCIONES = {
  sexo: (cual) => { vida.sexo = cual; }, aspecto: (parte, valor) => { vida.aspecto = { ...vida.aspecto, [parte]: parte === 'anteojos' ? valor === 'true' : valor }; }, grupo: (cual) => { grupo = cual; },
  arranque: (cual) => { vida.arranque = cual; }, estilo: (cual) => { vida.estilo = cual; }, familia: (cual) => { vida.familia = cual; }, edad: (cuanto) => { vida.edad += Number(cuanto); }, azar: sortear,
};
async function atender([que, ...datos]) {
  if (que === 'cerrar') return $('#lista').close();
  if (que === 'volver') { if (paso === 1) { location.href = PORTADA; return undefined; } paso = 1; return dibujar(); }
  if (que === 'seguir') { if (paso === 2) return empezar(); paso = 2; return dibujar(); }
  const conFoco = document.activeElement?.dataset?.a; await ACCIONES[que](...datos); await actualizar(); if (conFoco) document.querySelector(`[data-a="${conFoco}"]`)?.focus({ preventScroll: true }); return undefined;
}
addEventListener('click', ({ target }) => { const b = target.closest('[data-a]'); if (b) atender(b.dataset.a.split(':')).catch((e) => avisar(e.message)); });
main.addEventListener('input', ({ target }) => { if (target.name === 'nombre') { vida.nombre = target.value; $('.datos h2').textContent = vida.nombre.trim() || 'Sin nombre'; } });
main.addEventListener('change', ({ target }) => { if (target.name === 'zona') { vida.zona = target.value; actualizar(); } });
main.addEventListener('keydown', ({ key, target }) => { if (key === 'Enter' && target.name === 'nombre') target.blur(); });
matchMedia('(max-aspect-ratio: 1/1)').addEventListener('change', () => retratar());

try {
  await Promise.all([servicio.iniciar(), preparar()]); ({ estado: { opciones } } = await servicio.enviar('estado'));
  const { persona } = await servicio.enviar('sortear'); vida = { sexo: persona.sexo, aspecto: persona.aspecto, nombre: '', zona: persona.zona, arranque: 'deChico', edad: EDADES.deGrande, estilo: persona.estilo, familia: 'media' };
  main.hidden = false; await dibujar(); $('#cargando').hidden = true;
} catch (error) { $('#cargando').textContent = error.message; }
