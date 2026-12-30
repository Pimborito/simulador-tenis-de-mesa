// Lo que se escribe en las hojas que no son de un punto: la de antes del partido, la de cada set y la del final. Cada una son dos mitades: en PC, las dos páginas; en el celular, una arriba
// de la otra.

import { diferencias, tramoClave } from '../momentos.js';
import { COLORES, texto } from './mano.js';
import { dibujito } from './plano.js';

const [ANCHO, ALTO, MARGEN] = [360, 150, 14];
/** Cómo fue la diferencia punto a punto, con un círculo donde se definió. `cortes`: después de qué puntos terminó cada set. */
function curva(puntos, gano, dobles, cortes = []) {
  const van = diferencias(puntos); const tope = Math.max(4, ...van.map(Math.abs)); const paso = (ANCHO - 2 * MARGEN) / Math.max(1, van.length - 1); const medio = ALTO / 2 - 6; const alto = Math.min(12, (medio - 16) / tope);
  const p = van.map((v, i) => [MARGEN + i * paso, medio - v * alto]); const chicos = puntos.length > 30; const clave = tramoClave(puntos, gano); let marca = '';
  if (clave) {
    const [a, b] = [p[clave.desde], p[clave.hasta]]; const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const largo = Math.hypot(b[0] - a[0], b[1] - a[1]); const giro = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; const color = gano ? COLORES.verde : COLORES.roja;
    marca = `<ellipse cx="${cx}" cy="${cy}" rx="${largo / 2 + 15}" ry="21" stroke="${color}" stroke-width="2.6" transform="rotate(${giro} ${cx} ${cy})"/>${texto([Math.max(62, Math.min(ANCHO - 62, cx + (cx > ANCHO / 2 ? -46 : 46))), cy > medio ? Math.max(18, a[1] - 34) : Math.min(ALTO - 2, Math.max(a[1], b[1]) + 46)], gano ? (dobles ? 'acá lo ganaron' : 'acá lo ganaste') : (dobles ? 'acá se les fue' : 'acá se te fue'), color, 18)}`;
  }
  return `<svg class="curva" viewBox="0 0 ${ANCHO} ${ALTO}"><path d="M6 ${medio}H${ANCHO - 6}" stroke="${COLORES.tinta}" stroke-width="1.4" stroke-dasharray="4 6" opacity=".5"/>${cortes.map((c) => `<path d="M${(MARGEN + (c - 0.5) * paso).toFixed(1)} 8V${ALTO - 18}" stroke="${COLORES.lapiz}" stroke-width="1.6" stroke-dasharray="2 5"/>`).join('')}
    <path d="M${p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}" stroke="${COLORES.tinta}" stroke-width="${chicos ? 2.4 : 3}"/>${p.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${chicos ? 2.6 : 5.6}" fill="${puntos[i].ganoElUsuario ? COLORES.verde : COLORES.roja}"/>`).join('')}${marca}</svg>`;
}
const todos = (puntos) => `<div class="dibujitos">${puntos.map(dibujito).join('')}</div>`;
const MUCHO = 110; // con más letras que esto, la letra del papel va más chica
const papelDelProfe = (nombre, renglones) => `<div class="papel profe ${renglones.join('').length > MUCHO ? 'largo' : ''}"><i class="cinta"></i>${renglones.map((r) => `<p>${r}</p>`).join('')}<b>— ${nombre ? `${nombre}, el profe` : 'El cuerpo técnico'}</b></div>`;
const planes = (titulo, lista, sugerida) => `<h2>${titulo}</h2><div class="planes">${lista.map((p) => `<button data-sigue="${p.clave}" class="${p.clave === sugerida ? 'del-profe' : ''}">${p.nombre}</button>`).join('')}</div>`;
const NUMERO = ['', 'el primero', 'el segundo', 'el tercero', 'el cuarto', 'el quinto', 'el sexto', 'el séptimo'];

/** Antes de salir a jugar. `profe`: su nombre y lo que dice, o null si no tiene. */
export const antesDelPartido = ({ tablero, titulo, bajada, profe, opciones, sugerida }) => ({
  izquierda: `<div class="portada"><h1>${titulo}</h1><p>${bajada}</p></div>${profe ? papelDelProfe(profe.nombre, profe.renglones) : ''}`,
  derecha: `${tablero}<div class="resto">${planes('¿Cómo salís a jugarlo?', opciones, sugerida)}<button class="simular" data-sigue="simular">Simular este partido</button></div>`,
});
/** Cuando el profe pide minuto, encima de la hoja: lo que vio y si le hace caso. Si dice que siga igual, solo se lee. */
export const elMinuto = ({ profe, renglones, plan }) => `<h2>¡Minuto!</h2>${papelDelProfe(profe, renglones)}${plan ? `<button class="grande" data-sigue="${plan.clave}">Le hago caso</button><button class="grande otro" data-sigue="igual">Sigo como venía</button>` : '<button class="grande" data-sigue="igual">A jugar</button>'}`;
/** Cómo sale del minuto, con su cara. */
export const comoSale = ({ sale }, fotos) => `<img src="${fotos[sale.clave === 'tranquilo' ? 'sonriente' : sale.clave === 'igual' ? 'neutral' : 'concentrado']}" alt=""><h2 class="${['apretado', 'frio'].includes(sale.clave) ? 'pierde' : 'gana'}">${sale.texto}</h2>`;
export const elMinutoDelRival = (rival) => `<img src="${rival.fotos.concentrado}" alt=""><h2>El profe de ${rival.nombre} pide minuto</h2>`;
/** Un papel con una pregunta: entrar a jugarlo, o abandonar. */
export const pregunta = ({ titulo, texto, opciones }) => `<h2>${titulo}</h2><p class="dice">${texto}</p>${opciones.map((o, i) => `<button class="grande ${i ? 'otro' : ''}" data-sigue="${o.clave}">${o.texto}</button>`).join('')}`;

/** Al terminar un set que no es el último. */
export const finDelSet = ({ tablero, puntos, gano, set, profe, dobles }) => ({
  izquierda: `<h2 class="titulo">El set, punto por punto</h2>${curva(puntos, gano, dobles)}${todos(puntos)}`,
  derecha: `${tablero}<div class="resto">${profe ? papelDelProfe(profe.nombre, profe.renglones) : ''}<button class="grande" data-sigue="igual">A jugar ${NUMERO[set + 1]}</button></div>`,
});
/** El partido entero. `sets`: cómo salió cada uno, desde el lado del usuario; `ellos`: cómo se nombra a los de enfrente. */
export function finDelPartido({ tablero, porSet, gano, sets, ellos, dobles, abandono }) {
  const puntos = porSet.flat(); let van = 0; const cortes = porSet.slice(0, -1).map((s) => (van += s.length));
  return {
    izquierda: `<h2 class="titulo">El partido entero</h2>${curva(puntos, gano, dobles, cortes)}<div class="por-set">${porSet.map((s, i) => `<div><b>${sets[i]?.join('-') ?? ''}</b>${todos(s)}</div>`).join('')}</div>`,
    derecha: `${tablero}<div class="resto"><h1 class="${gano ? 'gana' : 'pierde'}">${gano ? (dobles ? '¡Ganaron!' : '¡Ganaste!') : `${dobles ? 'Ganaron' : 'Ganó'} ${ellos}`}</h1>${abandono ? `<p class="dice">${abandono.elUsuario ? 'Abandonaste.' : `${ellos} ${dobles ? 'abandonaron' : 'abandonó'}.`}</p>` : ''}<button class="grande" data-sigue="seguir">Seguir</button></div>`,
  };
}

/** Una persona en la planilla: la inicial y el apellido, o "vos". */
const enPlanilla = (j) => { if (j.esVos) return 'vos'; const [nombre, ...apellido] = j.nombre.split(' '); return apellido.length ? `${nombre[0]}. ${apellido.join(' ')}` : nombre; };
const losDos = (lista) => lista.map(enPlanilla).join(' y ').replace(/^./, (l) => l.toUpperCase());
const setsDe = ({ sets, wo }) => (wo ? 'W.O.' : sets ? `${sets.filter(([a, b]) => a > b).length} a ${sets.filter(([a, b]) => b > a).length}` : '—');
function renglon(p) {
  const jugado = p.estado === 'jugado';
  return `<li class="${jugado ? (p.ganado ? 'gano' : 'perdio') : p.estado}${p.esTuyo ? ' tuyo' : ''}"><i>${jugado ? (p.ganado ? 'G' : 'P') : p.numero}</i><em>${p.modalidad === 'dobles' ? 'Dobles' : 'Singles'}</em>
    <span>${losDos(p.propios)}</span><b>${jugado ? setsDe(p) : p.estado === 'ahora' ? 'ahora' : p.estado === 'sinDato' ? '—' : ''}</b><small>contra ${losDos(p.rivales)}</small></li>`;
}
/** La planilla de la serie por equipos: cómo va, quién juega con quién y qué se juega. `serie`: la de `datos.partido.serie`; `escudos`: el de cada equipo. */
export const planillaDeLaSerie = (serie, escudos) => `<article class="planilla de-la-serie"><header>
    <div>${escudos.propio}<h3>${serie.propio.nombre}</h3></div><p>${serie.marcador.join(' a ')}</p><div>${escudos.rival}<h3>${serie.rival.nombre}</h3></div></header>
  <h4>Gana la serie el que llega a ${serie.aGanar}</h4><ol>${serie.partidos.map(renglon).join('')}</ol>
  ${serie.define.texto ? `<p class="resultado">${serie.define.texto}</p>` : ''}${serie.respuestaDelCapitan ? `<p class="capitan">${serie.respuestaDelCapitan.texto}</p>` : ''}
  <button class="grande" data-sigue="seguir">Seguir</button></article>`;
