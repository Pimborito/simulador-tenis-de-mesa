// El menú de la prueba y el ir y venir entre las dos maneras de jugar el mismo partido.

import { crearVistaDeMesa } from './mesa/vista.js';
import { crearVistaDelCuaderno } from './cuaderno/vista.js';
import { jugar } from './juego.js';
import { crearLectura, NIVELES } from './lectura.js';
import { queVista } from './pagina.js';
import * as sonido from './sonido.js';
import { saltear } from './tiempo.js';

const VISTAS = { mesa: crearVistaDeMesa, cuaderno: crearVistaDelCuaderno };
const menu = document.querySelector('.menu'); const opciones = { desde: 'final', cuanto: 'todo', lectura: 'normal', sonido: 'si' }; let numero = 0;

function pintar() { for (const b of menu.querySelectorAll('[data-que]')) b.classList.toggle('si', opciones[b.dataset.que] === b.dataset.valor); menu.querySelector('.queVe').textContent = NIVELES[opciones.lectura].texto; }
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; sonido.arrancar();
  if (b.dataset.que) { opciones[b.dataset.que] = b.dataset.valor; pintar(); return; }
  empezar(b.dataset.juego);
});
pintar();

async function empezar(donde) {
  menu.hidden = true; const lectura = crearLectura(opciones.lectura); sonido.prender(opciones.sonido === 'si'); await document.fonts.ready;
  for (let sigue = donde; sigue;) {
    saltear(false); const vista = await VISTAS[sigue](queVista());
    const que = await jugar(vista, { ...opciones, lectura, numero }); vista.cerrar();
    if (que === 'menu') { sigue = null; numero += 1; } else if (que === 'cambiar') sigue = sigue === 'mesa' ? 'cuaderno' : 'mesa';
  }
  opciones.lectura = lectura.clave; pintar(); menu.hidden = false;
}
