// La hoja de la derecha: las barras de los atributos, cómo termina el jugador y la plata.

import { enNumeros } from '../datos.js';
import { enPesos } from '../../torneos-01/datos.js';
import { limpio } from '../../cuaderno-01/dibujos.js';

const CANDADO = '<svg class="candado" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10h14v11H5zM8 10V7a4 4 0 018 0v3"/></svg>';
const LIMITES = { limiteTemporal: 'En su límite', limiteDefinitivo: 'Llegó a su límite' };
const CUANTO = [[0.08, 'Subió bien'], [0.02, 'Un poco'], [0, 'Casi nada']];
/** `mejor`: si que suba es bueno (en el cansancio y el estrés, no). */
const flecha = (cambio, mejor = true) => (cambio ? `<i class="${cambio > 0 ? 'sube' : 'baja'} ${cambio > 0 === mejor ? 'bueno' : 'peor'}" aria-label="${cambio > 0 ? 'subió' : 'bajó'}"></i>` : '');

export function barra(a) {
  const { numero, progreso } = enNumeros(a.antes ?? a.valor);
  return `<div class="barra" data-clave="${a.clave}"><span class="nombre">${limpio(a.nombre)}</span><span class="pista"><i class="previa" style="width:${progreso * 100}%"></i><i class="nueva" style="left:${progreso * 100}%;width:0"></i><i class="ajena" style="width:0"></i></span><b class="numero">${numero}</b><small class="cuanto">${a.limite ? `${CANDADO}<span>${LIMITES[a.limite] ?? LIMITES.limiteTemporal}</span>` : ''}</small></div>`;
}

export const cuantoSubio = ({ antes, despues, ganado }) => (enNumeros(despues).numero > enNumeros(antes).numero ? '¡Subió!' : CUANTO.find(([desde]) => ganado >= desde)?.[1] ?? '');

/** Antes de avanzar: todos los atributos y cuánto le falta a cada uno. */
export const hojaDeAtributos = ({ atributos }) => `<h2>Cómo vengo</h2><div class="barras todas">${atributos.map(barra).join('')}</div>`;

export const hojaDelBalance = ({ entrenados }) => `<h2>Entrenamiento</h2><div class="barras">${entrenados.length ? entrenados.map(barra).join('') : '<p class="nada">Esta semana no entrenaste.</p>'}</div><div class="cierre"></div>`;

/** Lo que se movió por fuera del entrenamiento. */
const aparte = (lista) => (lista.length ? `<p class="aparte"><b>Además</b>${lista.map(({ nombre, antes, despues, cambio }) => { const [a, b] = [enNumeros(antes).numero, enNumeros(despues).numero]; return `<span>${limpio(nombre)}${a === b ? '' : ` ${a} a ${b}`}${flecha(cambio)}</span>`; }).join('')}</p>` : '');

export const cierre = ({ aparte: otros, estado, plata }) => `${aparte(otros)}<dl class="estado">${estado.map((e) => `<div class="${e.tono}"><dt>${e.nombre}</dt><dd>${e.texto}${flecha(e.cambio, !['cansancio', 'estres'].includes(e.clave))}</dd></div>`).join('')}</dl>
  <dl class="plata"><div><dt>Entró</dt><dd>${enPesos(plata.entro)}</dd></div><div><dt>Salió</dt><dd>${enPesos(plata.salio)}</dd></div><div class="queda"><dt>Me queda</dt><dd>${plata.saldo}</dd></div></dl>`;
