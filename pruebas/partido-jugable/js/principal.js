// El menú de la prueba.

import { crearVistaDelCuaderno } from './cuaderno/vista.js';
import { jugar } from './juego.js';
import { crearLectura, NIVELES } from './lectura.js';
import { queVista } from './pagina.js';
import { NIVELES_DEL_PROFE, PROFES } from './profe.js';
import { crearRitmo } from './ritmo.js';
import * as sonido from './sonido.js';
import { saltear } from './tiempo.js';

const menu = document.querySelector('.menu'); const opciones = { desde: 'quinto', cuanto: 'todo', lectura: 'normal', profe: 'contenedor', cualProfe: 'bueno', sonido: 'si' }; const ritmo = crearRitmo(); let numero = 0;
const DICHO = { lectura: NIVELES, profe: PROFES, cualProfe: NIVELES_DEL_PROFE }; // lo que se explica debajo de cada opción

function pintar() {
  for (const b of menu.querySelectorAll('[data-que]')) b.classList.toggle('si', opciones[b.dataset.que] === b.dataset.valor);
  for (const p of menu.querySelectorAll('[data-dice]')) p.textContent = DICHO[p.dataset.dice][opciones[p.dataset.dice]].texto;
}
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; sonido.arrancar();
  if (b.dataset.que) { opciones[b.dataset.que] = b.dataset.valor; pintar(); } else empezar();
});
pintar();

async function empezar() {
  menu.hidden = true; const lectura = crearLectura(opciones.lectura); sonido.prender(opciones.sonido === 'si'); await document.fonts.ready;
  for (let que = 'otra'; que === 'otra';) { saltear(false); const vista = await crearVistaDelCuaderno(queVista()); que = await jugar(vista, { ...opciones, lectura, ritmo, numero }); vista.cerrar(); }
  numero += 1; opciones.lectura = lectura.clave; pintar(); menu.hidden = false;
}
