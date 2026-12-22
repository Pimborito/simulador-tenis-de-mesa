// Placard 01: el estado de la pantalla y qué hace cada botón. Lo que se ve lo arman las vistas; acá no hay HTML de los objetos.

import { enviar, iniciar, ver } from './servicio.js';
import { placardALaVista } from './datos.js';
import { OBJETOS, vistaDelPlacard } from './vistas/placard.js';
import { limpio } from './vistas/piezas.js';
import { CASOS } from './prueba/casos.js';

const $ = (s) => document.querySelector(s);
const deCerca = $('#de-cerca'); const placard = $('#placard'); const aviso = $('#aviso'); const dialogo = $('#casos');

const s = { datos: null, objeto: null, clubElegido: null, caso: CASOS[0].clave };
let ocupado = false; let relojDelAviso;

async function leerTodo() {
  const [ficha, inicio, ranking, consejos, entrenamiento, { estado }] = [await ver('fichaJugador'), await ver('inicioJugador'), await ver('ranking'), await ver('consejos'), await ver('entrenamientoDeLaSemana'), await enviar('estado')];
  s.datos = placardALaVista({ ficha, inicio, ranking, consejos, entrenamiento, acciones: estado.acciones ?? [] });
}

function decir(texto, error = false) {
  clearTimeout(relojDelAviso);
  aviso.textContent = texto;
  aviso.classList.toggle('error', error);
  if (texto) relojDelAviso = setTimeout(() => decir(''), 4500);
}

/** @param {{ entra?: boolean }} como `entra`: el objeto recién se saca del placard */
function dibujar({ entra = false } = {}) {
  $('#fecha').textContent = s.datos.fecha;
  $('#saldo').textContent = s.datos.saldo;
  placard.innerHTML = vistaDelPlacard(s.datos);
  placard.inert = Boolean(s.objeto);
  document.body.classList.toggle('mirando', Boolean(s.objeto));
  deCerca.hidden = !s.objeto;
  if (!s.objeto) { deCerca.innerHTML = ''; return; }
  const corrido = entra ? [0, 0] : [deCerca.scrollTop, deCerca.querySelector('.papel')?.scrollTop ?? 0];
  deCerca.innerHTML = OBJETOS[s.objeto].vista(s.datos[s.objeto], s);
  deCerca.dataset.objeto = s.objeto;
  [deCerca.scrollTop, deCerca.querySelector('.papel').scrollTop] = corrido;
  if (entra) sacar();
}

/** El objeto sale de su lugar en el placard y se agranda. */
function sacar() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const desde = placard.querySelector(`[data-a="abrir:${s.objeto}"]`).getBoundingClientRect();
  const pieza = deCerca.querySelector('.objeto'); const hasta = pieza.getBoundingClientRect();
  const corre = [desde.x + desde.width / 2 - hasta.x - hasta.width / 2, desde.y + desde.height / 2 - hasta.y - hasta.height / 2];
  pieza.animate([{ transform: `translate(${corre[0]}px, ${corre[1]}px) scale(${Math.min(1, desde.width / hasta.width)})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
  deCerca.querySelector('.papel').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 140, fill: 'backwards', easing: 'ease-out' });
}

function volver() {
  const era = s.objeto;
  Object.assign(s, { objeto: null, clubElegido: null });
  dibujar();
  placard.querySelector(`[data-a="abrir:${era}"]`)?.focus({ preventScroll: true });
}

/** Una acción de la carrera; después se vuelve a leer todo. */
async function accion(id, parametros, texto) {
  await enviar('accion', { id, parametros });
  s.clubElegido = null;
  await leerTodo(); dibujar(); decir(texto);
}

async function abrirCaso(clave) {
  Object.assign(s, { caso: clave, objeto: null, clubElegido: null });
  dialogo.close();
  $('#cargando').hidden = false;
  await enviar('caso', { clave });
  await leerTodo(); dibujar();
  $('#cargando').hidden = true;
}

const ACCIONES = {
  abrir(objeto) { decir(''); Object.assign(s, { objeto, clubElegido: null }); dibujar({ entra: true }); deCerca.querySelector('.volver').focus({ preventScroll: true }); },
  volver,
  material: (calidad) => accion('material', { calidad }, 'Listo: desde esta semana usás ese material.'),
  pedirClases: () => accion('pedirClases', {}, 'Tu profe aceptó darte clases particulares.'),
  dejarClases: () => accion('dejarClases', {}, 'Dejaste las clases particulares.'),
  federarse: (sigueEnTmt) => accion('pasarAFetemba', { sigueEnTmt }, 'Ya sos jugador federado.'),
  club(id) { s.clubElegido = s.clubElegido === id ? null : id; dibujar(); },
  pedirPase: () => accion('pedirPase', { clubId: s.clubElegido }, 'Cambiaste de club.'),
  async jugarSemana() { decir(''); await enviar('jugarSemana'); s.objeto = null; await leerTodo(); dibujar(); decir('Pasó una semana.'); },
  casos() { $('#lista-de-casos').innerHTML = CASOS.map((c) => `<button class="caso" data-a="caso:${c.clave}" aria-current="${c.clave === s.caso}"><b>${limpio(c.nombre)}</b><small>${limpio(c.texto)}</small></button>`).join(''); dialogo.showModal(); },
  caso: abrirCaso,
  cerrar: () => dialogo.close(),
};

/** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
async function hacer(tarea) {
  if (ocupado) return;
  ocupado = true;
  document.body.classList.add('ocupado');
  try { await tarea(); } catch (error) { $('#cargando').hidden = true; decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
}

document.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-a]');
  if (!boton) { if (e.target === deCerca || e.target.matches('.vitrina')) volver(); return; }
  const [que, ...resto] = boton.dataset.a.split(':');
  hacer(() => ACCIONES[que](resto.join(':')));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && s.objeto && !dialogo.open) volver(); });

hacer(async () => {
  await iniciar();
  await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso);
});
