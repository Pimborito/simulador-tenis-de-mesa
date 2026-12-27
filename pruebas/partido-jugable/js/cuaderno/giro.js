// Dar vuelta la hoja, con la hoja que gira de interfaz/prototipos/comun/libro/. En PC cae del lado izquierdo con su dorso escrito; en el celular pasa de largo y queda la de abajo.

import { hojaQueGira } from '../../../../interfaz/prototipos/comun/libro/hoja.js';
import * as sonido from '../sonido.js';
import { apurado } from '../tiempo.js';

/** De la foto del cuaderno, qué pedazo es la hoja que gira y cuál el dorso: [izquierda, arriba, ancho, alto]. Las mismas medidas están en `.giro` (estilos.css). */
const PEDAZOS = { pc: { frente: [640, 28, 474, 656], dorso: [166, 28, 474, 656] }, celular: { frente: [0, 20, 404, 750], dorso: [0, 20, 404, 750] } };
const OP = {
  pc: { dura: 1150, hasta: 1, curva: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) },
  celular: { dura: 850, hasta: 0.64, curva: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) }, // a esa altura del giro ya salió de la pantalla
};
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const dibujado = () => new Promise((listo) => { requestAnimationFrame(() => requestAnimationFrame(listo)); });

/** Un pedazo de cuaderno con lo que tiene escrito. */
const cara = ([x, y], vista, escrito) => `<div class="pedazo ${vista}" style="left:${-x}px;top:${-y}px">${escrito}</div>`;

/**
 * Cambia lo que está escrito en las dos hojas de `libro` por `izquierda` y `derecha` (el HTML de cada una), girando la hoja.
 * @param {{ clase: string, gira?: boolean }} op `clase`: la de las hojas nuevas
 */
export async function pasarA(libro, vista, { izquierda, derecha }, { clase, gira = true }) {
  const [izq, der] = ['izquierda', 'derecha'].map((lado) => libro.querySelector(`:scope > .hoja.${lado}`));
  const poner = (hoja, html) => { hoja.innerHTML = html; hoja.className = `hoja ${hoja === izq ? 'izquierda' : 'derecha'} ${clase}`; };
  if (!gira || quieto.matches || apurado()) { poner(izq, izquierda); poner(der, derecha); return; }
  const { frente, dorso } = PEDAZOS[vista]; const unaSola = vista === 'celular'; const nueva = `<section class="hoja izquierda ${clase}">${izquierda}</section>`;
  const hoja = hojaQueGira({ frente: cara(frente, vista, (unaSola ? izq.outerHTML : '') + der.outerHTML), dorso: cara(dorso, vista, unaSola ? '' : nueva), tiras: unaSola ? 10 : 14 });
  libro.querySelector('.giro').append(hoja.pieza); await dibujado(); // recién con la hoja encima se cambia lo de abajo: si no, se ve antes de tiempo
  poner(der, derecha); if (unaSola) poner(izq, izquierda); await dibujado();
  sonido.hoja(); await hoja.girar(OP[vista]); if (!unaSola) poner(izq, izquierda); await dibujado(); hoja.pieza.remove();
}
