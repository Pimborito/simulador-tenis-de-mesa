// Cómo se ve la semana: en PC, el cuaderno abierto en dos páginas; en el celular, el de una hoja con los papeles de Cuaderno 01.
import { cuaderno, pie } from '../cuaderno-01/cuaderno.js';
import { actividad, catalogo } from '../cuaderno-01/editor.js';
import { hojaDelProfe, partesDelProfe } from '../cuaderno-01/nota.js';
import { enElPie, enLaLista, sobreLaGrilla } from './campamento.js';
import { deLaConcentracion } from './concentracion.js';
import { deLaEscuela } from './escuela.js';
import { nombreDelProfe, nombresDelTurno } from './profe.js';
import { enElCatalogo, franjaDe } from '../cuaderno-01/semana.js';
import { limpio } from '../cuaderno-01/dibujos.js';
import { comparada, DONDE_PONERLO, fotoDelEditor, propuesta, resumen, semana } from './paginas.js';

export const enPc = matchMedia('(min-width: 861px) and (min-height: 540px)');
export const capa = (nombre) => `<img src="../comun/libro/imagenes/${nombre}.webp" alt="" decoding="sync">`;
const LADOS = ['izquierda', 'derecha'];

// El señalador y la tuerquita con que se elige qué lo frena.
const senalador = `<button class="senalador" data-a="saltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg><span>Hasta que pase algo</span></button>
  <button class="engranaje" data-a="frenos" aria-label="Qué te frena"><svg viewBox="-1 0 26 24" aria-hidden="true"><path fill-rule="evenodd" d="M10 1h4l.6 3 2 .9 2.6-1.7 2.8 2.8-1.7 2.6.9 2 3 .6v4l-3 .6-.9 2 1.7 2.6-2.8 2.8-2.6-1.7-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.7L2 18.4l1.7-2.6-.9-2-3-.6v-4l3-.6.9-2L2 5.9l2.8-2.8 2.6 1.7 2-.9zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg></button>`;
const libro = () => `<div class="libro">${LADOS.map((l) => `<div class="lado ${l} hojas">${capa('hojas')}</div>`).join('')}<i class="sombra"></i>
  ${senalador}
  <section class="pagina izquierda"></section><section class="pagina derecha" aria-live="polite"></section><div class="giro"></div>${LADOS.map((l) => `<div class="lado ${l} anillos">${capa('anillos')}</div>`).join('')}</div>`;

/** Los dos botones del celular. El del profe dice cuántas cosas tiene para decir; sin profe o en un campamento, no está. */
function barra({ plan, propuesta: p, consejos, campamento }) {
  const dice = consejos.length + Boolean(plan.avisoDelPlan);
  return `<nav class="barra">${p.disponible && !campamento ? `<button class="del-profe" data-a="profe" ${dice ? `data-dice="${dice}"` : ''}>${nombreDelProfe(p)}</button>` : ''}<button class="goldbtn" data-a="avanzar">Avanzar semana</button>${senalador}</nav>`;
}
/** Lo que se cuenta de la casilla elegida en el celular, con lo que va a dar el profe si es un turno del club. */
const pieDelCelular = (d) => pie(d, nombresDelTurno(franjaDe(d.dias, d.elegida)));
/** Lo que se suma o cambia en la hoja del celular. */
function escritoEnLaHoja(d) {
  const { campamento: c, poniendo } = d; if (d.vista !== 'semana') return {};
  const elegirHorario = () => `<section><strong>Elegí un horario</strong><b>${limpio(enElCatalogo(d.plan.catalogo, poniendo).nombre)}</b><small>${DONDE_PONERLO[d.queSePinta]}</small></section><button class="goldbtn" data-a="dejarDePoner">Cancelar</button>`;
  return { bajoLaFecha: deLaConcentracion(d) + deLaEscuela(d), ...(c ? { sobreLaGrilla: sobreLaGrilla(c), pie: enElPie(c), gasto: c.texto } : { pie: poniendo ? elegirHorario() : pieDelCelular(d) }) };
}

/** La propuesta en el celular: lo que se decide queda siempre a la vista; los motivos y los extras se abren con un botón. */
function papelDelProfe(d) {
  const p = partesDelProfe(d); const n = d.propuesta.sugerencias.length; const que = d.porQue ? 'Cerrar' : `Por qué${n ? ` y ${n} ${n === 1 ? 'extra' : 'extras'}` : ''}`;
  return `<aside class="nota papel-del-profe"><div class="arriba">${p.saludo}<button class="por-que" data-a="porQue" aria-expanded="${d.porQue}">${que}<svg viewBox="0 0 20 14" aria-hidden="true"><path d="M3 11l7-7 7 7"/></svg></button></div>${d.porQue ? `<div class="detalle"><div class="carta">${p.motivos}</div>${p.sugerencias}</div>` : ''}${p.repetir}${p.acciones}</aside>`;
}

/** Dibuja lo que toca. Devuelve dónde quedó el formulario de la actividad, si hay. */
export function dibujar(mesa, d) {
  const derecha = { semana: () => resumen(d), propuesta: () => comparada(d) + hojaDelProfe(d), catalogo: () => catalogo(d, enLaLista(d.plan)), actividad: () => actividad(d, d.editando, fotoDelEditor) };
  if (enPc.matches) {
    if (!mesa.querySelector('.libro')) { mesa.className = ''; mesa.innerHTML = libro(); }
    mesa.dataset.vista = d.vista; const [izq, der] = LADOS.map((l) => mesa.querySelector(`.pagina.${l}`)); izq.innerHTML = d.vista === 'propuesta' ? propuesta(d) : semana(d); der.dataset.vista = d.vista; der.innerHTML = derecha[d.vista](); return der;
  }
  mesa.className = 'mesa'; mesa.dataset.vista = d.vista; const enLibro = d.vista === 'propuesta' ? d : { ...d, distintas: new Set(), escrito: escritoEnLaHoja(d) }; // en la semana propia no se pinta nada
  mesa.innerHTML = cuaderno(enLibro) + { ...derecha, semana: () => barra(d), propuesta: () => papelDelProfe(d) }[d.vista](); return mesa;
}

/** Elegir una casilla no rehace la grilla: mueve el círculo y cambia lo que se cuenta de ella. */
export function marcar(mesa, d) {
  mesa.querySelector('.casilla[aria-pressed=true]').setAttribute('aria-pressed', 'false'); mesa.querySelector(`[data-a="casilla:${d.elegida}"]`).setAttribute('aria-pressed', 'true');
  if (!enPc.matches) mesa.querySelector('.pie').innerHTML = pieDelCelular(d);
  else if (d.vista === 'propuesta') mesa.querySelector('.comparada').outerHTML = comparada(d); else mesa.querySelector('.pagina.derecha').innerHTML = resumen(d);
}
