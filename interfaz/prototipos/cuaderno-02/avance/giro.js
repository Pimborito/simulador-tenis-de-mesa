// El cambio de hoja: gira sobre los anillos. En PC cae del lado izquierdo con su dorso escrito; en el celular pasa de largo y queda la de abajo.

import { hojaQueGira } from '../../comun/libro/hoja.js';
import { capa, enPc } from '../vista.js';

const DURA = { pc: 1250, celular: 950 };
const HASTA = 0.64; // en el celular, a esta altura del giro la hoja ya salió de la pantalla
const CURVAS = { pc: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), celular: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) };

/** Mueve la hoja hasta `hasta` (1: del otro lado). `raiz` recibe cuánto está levantada, para la sombra. */
async function mover(hoja, raiz, dura, hasta, curva) {
  await Promise.all([...raiz.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((listo) => {
    let inicio; const cuadro = (ahora) => { inicio ??= ahora; const t = Math.min(1, (ahora - inicio) / dura); const p = curva(t) * hasta; hoja.poner(p); raiz.style.setProperty('--levantada', Math.sin(Math.PI * p) * (hasta < 1 ? 1 - t ** 3 : 1)); if (t < 1) requestAnimationFrame(cuadro); else listo(); }; requestAnimationFrame(cuadro);
  });
  hoja.pieza.remove(); raiz.style.setProperty('--levantada', 0);
}

const pagina = (lado, html) => `<section class="pagina ${lado} del-avance">${html}</section>`;
async function enElLibro(mesa, { izquierda, derecha, boton }, gira) {
  const libro = mesa.querySelector('.libro'); const actual = (lado) => libro.querySelector(`:scope > .pagina.${lado}`); const lisa = (lado) => `<div class="lisa ${lado}">${capa('hoja-suelta')}</div>`;
  const nueva = pagina('izquierda', izquierda); const hoja = gira && hojaQueGira({ frente: lisa('derecha') + actual('derecha').outerHTML, dorso: lisa('izquierda') + nueva });
  if (gira) libro.querySelector('.giro').append(hoja.pieza);
  actual('derecha').outerHTML = pagina('derecha', derecha + boton);
  if (gira) await mover(hoja, libro, DURA.pc, 1, CURVAS.pc);
  actual('izquierda').outerHTML = nueva;
}

async function enUnaHoja(mesa, { izquierda, derecha, boton }, gira) {
  const libreta = mesa.querySelector('.cuaderno'); const vieja = libreta.querySelector('.encima'); const lisa = `<div class="capa">${capa('hoja-suelta')}</div>`;
  const escrito = vieja?.querySelector('.en-la-hoja').outerHTML ?? `<div class="capa"><div class="dibujado"></div><div class="cuaderno">${libreta.querySelector('.hoja').outerHTML}</div></div>`;
  const encima = document.createElement('div'); encima.className = 'encima'; encima.innerHTML = `<div>${capa('hoja-suelta')}</div><section class="en-la-hoja del-avance">${izquierda}${derecha}</section><i class="sombra"></i><div class="giro"></div><div class="del-club">${capa('escudo')}</div><div>${capa('anillos')}</div>`;
  const hoja = gira && hojaQueGira({ frente: lisa + escrito, dorso: lisa }); if (gira) encima.querySelector('.giro').append(hoja.pieza);
  await Promise.all([...encima.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  libreta.append(encima); vieja?.remove(); libreta.classList.add('gira'); mesa.querySelector('.barra').innerHTML = boton;
  if (gira) await mover(hoja, encima, DURA.celular, HASTA, CURVAS.celular);
}

/** Pasa a otra hoja. `hojas`: `izquierda` y `derecha` (en el celular, una debajo de la otra) y el `boton` del pie. */
export async function pasarA(mesa, hojas, { gira = true } = {}) { mesa.classList.add('avanza'); await (enPc.matches ? enElLibro : enUnaHoja)(mesa, hojas, gira); }
