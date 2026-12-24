// El paso al avance: la hoja gira sobre los anillos. En PC cae del lado izquierdo, con los días en el dorso, y abajo quedan las barras; en el celular pasa de largo y queda la de abajo. Lo que llevan esas hojas es provisorio.
import { ver } from '../cuaderno-01/servicio.js';
import { hojaQueGira } from '../comun/libro/hoja.js';
import { barras, dias } from '../giro-01/contenido.js';
import { capa, enPc } from './vista.js';

const DURA = { pc: 1250, celular: 950 };
const HASTA = 0.64; // en el celular, a esta altura del giro la hoja ya salió de la pantalla
const VOLVER = '<button class="goldbtn" data-a="cuaderno">Volver a armar</button>';
const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Gira la hoja hasta `hasta` (1: del otro lado). `raiz` recibe cuánto está levantada, para la sombra. */
async function mover(hoja, raiz, dura, hasta, curva) {
  await Promise.all([...hoja.pieza.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((listo) => {
    let inicio; const cuadro = (ahora) => { inicio ??= ahora; const t = Math.min(1, (ahora - inicio) / dura); const p = curva(t) * hasta; hoja.poner(p); raiz.style.setProperty('--levantada', Math.sin(Math.PI * p) * (hasta < 1 ? 1 - t ** 3 : 1)); if (t < 1) requestAnimationFrame(cuadro); else listo(); }; requestAnimationFrame(cuadro);
  });
  hoja.pieza.remove(); raiz.style.setProperty('--levantada', 0);
}

async function enElLibro(mesa, d) {
  const ficha = await ver('fichaJugador'); const atributos = ficha.grupos.flatMap((g) => g.atributos).slice(0, 12);
  const libro = mesa.querySelector('.libro'); const [izquierda, derecha] = ['izquierda', 'derecha'].map((l) => libro.querySelector(`.pagina.${l}`)); const papel = (lado) => `<div class="papel ${lado}">${capa('hoja-suelta')}</div>`;
  const deLosDias = `<section class="pagina izquierda del-avance">${dias(d)}</section>`;
  const hoja = hojaQueGira({ frente: papel('derecha') + derecha.outerHTML, dorso: papel('izquierda') + deLosDias });
  libro.querySelector('.giro').append(hoja.pieza); derecha.className = 'pagina derecha del-avance'; derecha.innerHTML = barras({ atributos }) + VOLVER;
  await mover(hoja, libro, DURA.pc, 1, suave); izquierda.outerHTML = deLosDias;
}

async function enUnaHoja(mesa, d) {
  const libreta = mesa.querySelector('.cuaderno'); const { width, height } = libreta.getBoundingClientRect(); const de = `<div class="capa">${capa('hoja-suelta')}</div>`;
  const hoja = hojaQueGira({ frente: `${de}<div class="capa"><div class="dibujado"></div><div class="cuaderno">${libreta.querySelector('.hoja').outerHTML}</div></div>`, dorso: de });
  libreta.insertAdjacentHTML('beforeend', `<div class="encima" style="--ancho:${width}px;--alto:${height}px"><div>${capa('hoja-suelta')}</div><section class="en-la-hoja del-avance">${dias(d)}</section><i class="sombra"></i><div class="giro"></div><div class="del-club">${capa('escudo')}</div><div>${capa('anillos')}</div></div>`);
  const encima = libreta.querySelector('.encima'); encima.querySelector('.giro').append(hoja.pieza); await Promise.all([...encima.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  libreta.classList.add('gira'); mesa.querySelector('.barra').innerHTML = VOLVER; await mover(hoja, encima, DURA.celular, HASTA, (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2));
}

export const girar = (mesa, d) => (enPc.matches ? enElLibro : enUnaHoja)(mesa, d);
