// El cambio de hoja: gira sobre los anillos. En PC cae del lado izquierdo con su dorso escrito; en el celular pasa de largo y queda la de abajo.

import { aliviar, hojaQueGira } from '../../comun/libro/hoja.js';
import { capa, enPc } from '../vista.js';

const TIRAS = { pc: 14, celular: 10 };
const DURA = { pc: 1250, celular: 950 };
const HASTA = 0.64; // en el celular, a esta altura del giro la hoja ya salió de la pantalla
const CURVAS = { pc: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), celular: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) };

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const PASOS_DE_LA_SOMBRA = 16;

/** Lo que está puesto, ya dibujado en la pantalla: las imágenes abiertas y dos cuadros pasados. */
async function dibujado(raiz) {
  await Promise.all([...raiz.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  await new Promise((listo) => { requestAnimationFrame(() => requestAnimationFrame(listo)); });
}
/** La sombra que deja la hoja levantada sobre la de abajo. */
function sombrear(sombra, dura, hasta, curva) {
  sombra.animate(Array.from({ length: PASOS_DE_LA_SOMBRA + 1 }, (_, n) => { const t = n / PASOS_DE_LA_SOMBRA; return { opacity: 0.72 * Math.sin(Math.PI * curva(t) * hasta) * (hasta < 1 ? 1 - t ** 3 : 1) }; }), { duration: dura });
}

const pagina = (lado, html) => `<section class="pagina ${lado} del-avance">${html}</section>`;
async function enElLibro(mesa, { izquierda, derecha, boton }, gira) {
  const libro = mesa.querySelector('.libro'); const actual = (lado) => libro.querySelector(`:scope > .pagina.${lado}`); const lisa = (lado) => `<div class="lisa ${lado}">${capa('hoja-suelta')}</div>`;
  const nueva = pagina('izquierda', izquierda); const abajo = pagina('derecha', derecha + boton);
  if (!gira) { actual('derecha').outerHTML = abajo; actual('izquierda').outerHTML = nueva; return; }
  const hoja = hojaQueGira({ frente: lisa('derecha') + aliviar(actual('derecha').outerHTML), dorso: lisa('izquierda') + aliviar(nueva), tiras: TIRAS.pc });
  libro.querySelector('.giro').append(hoja.pieza); await dibujado(hoja.pieza); // recién con la hoja encima se cambia lo de abajo: si no, se ve antes de tiempo
  actual('derecha').outerHTML = abajo; await dibujado(actual('derecha'));
  sombrear(libro.querySelector('.sombra'), DURA.pc, 1, CURVAS.pc); await hoja.girar({ dura: DURA.pc, curva: CURVAS.pc });
  actual('izquierda').outerHTML = nueva; await dibujado(actual('izquierda')); hoja.pieza.remove();
}

async function enUnaHoja(mesa, { izquierda, derecha, boton }, gira) {
  const libreta = mesa.querySelector('.cuaderno'); const vieja = libreta.querySelector('.encima'); const lisa = `<div class="capa">${capa('hoja-suelta')}</div>`;
  const escrito = vieja?.querySelector('.en-la-hoja').outerHTML ?? `<div class="capa"><div class="dibujado"></div><div class="cuaderno">${libreta.querySelector('.hoja').outerHTML}</div></div>`;
  const encima = document.createElement('div'); encima.className = 'encima'; encima.innerHTML = `<div>${capa('hoja-suelta')}</div><section class="en-la-hoja del-avance">${izquierda}${derecha}</section><i class="sombra"></i><div class="giro"></div><div class="del-club">${capa('escudo')}</div><div>${capa('anillos')}</div>`;
  const hoja = gira && hojaQueGira({ frente: lisa + aliviar(escrito), dorso: lisa, tiras: TIRAS.celular });
  if (gira) { encima.querySelector('.giro').append(hoja.pieza); encima.style.opacity = 0; libreta.append(encima); await dibujado(encima); encima.style.opacity = ''; } else libreta.append(encima);
  vieja?.remove(); libreta.classList.add('gira'); mesa.querySelector('.barra').innerHTML = boton;
  if (gira) { sombrear(encima.querySelector('.sombra'), DURA.celular, HASTA, CURVAS.celular); await hoja.girar({ dura: DURA.celular, hasta: HASTA, curva: CURVAS.celular }); hoja.pieza.remove(); }
}

/** Pasa a otra hoja. `hojas`: `izquierda` y `derecha` (en el celular, una debajo de la otra) y el `boton` del pie. */
export async function pasarA(mesa, hojas, { gira = true } = {}) { gira &&= !quieto.matches; mesa.classList.add('avanza'); await (enPc.matches ? enElLibro : enUnaHoja)(mesa, hojas, gira); }
