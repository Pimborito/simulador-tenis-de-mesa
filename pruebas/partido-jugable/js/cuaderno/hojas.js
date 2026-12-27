// Lo que se escribe en las hojas que no son de un punto: la de antes del partido, la de cada set y la del final. Cada una son dos mitades: en PC, las dos páginas; en el celular, una arriba
// de la otra.

import { diferencias, tramoClave } from '../momentos.js';
import { COLORES, texto } from './mano.js';
import { dibujito } from './plano.js';

const [ANCHO, ALTO, MARGEN] = [360, 150, 14];
/** Cómo fue la diferencia punto a punto, con un círculo donde se definió. `cortes`: después de qué puntos terminó cada set. */
function curva(puntos, gano, cortes = []) {
  const van = diferencias(puntos); const tope = Math.max(4, ...van.map(Math.abs)); const paso = (ANCHO - 2 * MARGEN) / Math.max(1, van.length - 1); const medio = ALTO / 2 - 6; const alto = Math.min(12, (medio - 16) / tope);
  const p = van.map((v, i) => [MARGEN + i * paso, medio - v * alto]); const chicos = puntos.length > 30; const clave = tramoClave(puntos, gano); let marca = '';
  if (clave) {
    const [a, b] = [p[clave.desde], p[clave.hasta]]; const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const largo = Math.hypot(b[0] - a[0], b[1] - a[1]); const giro = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; const color = gano ? COLORES.verde : COLORES.roja;
    marca = `<ellipse cx="${cx}" cy="${cy}" rx="${largo / 2 + 15}" ry="21" stroke="${color}" stroke-width="2.6" transform="rotate(${giro} ${cx} ${cy})"/>${texto([Math.max(62, Math.min(ANCHO - 62, cx + (cx > ANCHO / 2 ? -46 : 46))), cy > medio ? Math.max(18, a[1] - 34) : Math.min(ALTO - 2, Math.max(a[1], b[1]) + 46)], gano ? 'acá lo ganaste' : 'acá se te fue', color, 18)}`;
  }
  return `<svg class="curva" viewBox="0 0 ${ANCHO} ${ALTO}"><path d="M6 ${medio}H${ANCHO - 6}" stroke="${COLORES.tinta}" stroke-width="1.4" stroke-dasharray="4 6" opacity=".5"/>${cortes.map((c) => `<path d="M${(MARGEN + (c - 0.5) * paso).toFixed(1)} 8V${ALTO - 18}" stroke="${COLORES.lapiz}" stroke-width="1.6" stroke-dasharray="2 5"/>`).join('')}
    <path d="M${p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}" stroke="${COLORES.tinta}" stroke-width="${chicos ? 2.4 : 3}"/>${p.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${chicos ? 2.6 : 5.6}" fill="${puntos[i].ganoElUsuario ? COLORES.verde : COLORES.roja}"/>`).join('')}${marca}</svg>`;
}
const todos = (puntos) => `<div class="dibujitos">${puntos.map(dibujito).join('')}</div>`;
const papelDelProfe = (nombre, renglones) => `<div class="papel profe"><i class="cinta"></i>${renglones.map((r) => `<p>${r}</p>`).join('')}<b>— ${nombre}, el profe</b></div>`;
const planes = (titulo, lista) => `<h2>${titulo}</h2><div class="planes">${lista.map((p) => `<button data-sigue="${p.clave}">${p.nombre}</button>`).join('')}</div>`;
const NUMERO = ['', 'el primero', 'el segundo', 'el tercero', 'el cuarto', 'el quinto'];

/** Antes de salir a jugar. */
export const antesDelPartido = ({ tablero, profe, consejo, opciones }) => ({
  izquierda: `<div class="portada"><h1>La final</h1><p>Súper Serie, 3ra · al mejor de cinco</p></div>${papelDelProfe(profe, consejo)}`, derecha: `${tablero}<div class="resto">${planes('¿Cómo salís a jugarlo?', opciones)}</div>`,
});
/** Cuando el profe pide minuto, encima de la hoja: lo que vio y si le hace caso. Si dice que siga igual, solo se lee. */
export const elMinuto = ({ profe, renglones, plan }) => `<h2>¡Minuto!</h2>${papelDelProfe(profe, renglones)}${plan ? `<button class="grande" data-sigue="${plan.clave}">Le hago caso</button><button class="grande otro" data-sigue="igual">Sigo como venía</button>` : '<button class="grande" data-sigue="igual">A jugar</button>'}`;
/** Cómo sale del minuto. */
export const comoSale = ({ sale }) => `<img src="imagenes/nico-${sale.clave === 'tranquilo' ? 'sonriente' : sale.clave === 'igual' ? 'neutral' : 'concentrado'}.webp" alt=""><h2 class="${['apretado', 'frio'].includes(sale.clave) ? 'pierde' : 'gana'}">${sale.texto}</h2>`;
export const elMinutoDelRival = () => '<img src="imagenes/medina-concentrado.webp" alt=""><h2>El profe de Medina pide minuto</h2>';

/** Al terminar un set que no es el último. Sin `opciones` se sigue con el mismo plan. */
export const finDelSet = ({ tablero, puntos, gano, set, profe, consejo, opciones }) => ({
  izquierda: `<h2 class="titulo">El set, punto por punto</h2>${curva(puntos, gano)}${todos(puntos)}`,
  derecha: `${tablero}<div class="resto">${papelDelProfe(profe, consejo)}${opciones ? planes(`¿Cómo jugás ${NUMERO[set + 1]}?`, opciones) : `<button class="grande" data-sigue="igual">A jugar ${NUMERO[set + 1]}</button>`}</div>`,
});
/** El partido entero. */
export function finDelPartido({ tablero, porSet, gano, sets }) {
  const puntos = porSet.flat(); let van = 0; const cortes = porSet.slice(0, -1).map((s) => (van += s.length));
  return {
    izquierda: `<h2 class="titulo">El partido entero</h2>${curva(puntos, gano, cortes)}<div class="por-set">${porSet.map((s, i) => `<div><b>${sets[i].join('-')}</b>${todos(s)}</div>`).join('')}</div>`,
    derecha: `${tablero}<div class="resto"><h1 class="${gano ? 'gana' : 'pierde'}">${gano ? '¡Ganaste!' : 'Ganó Medina'}</h1><button class="grande" data-sigue="otra">Jugarlo otra vez</button><button class="grande" data-sigue="menu">Volver al menú</button></div>`,
  };
}
