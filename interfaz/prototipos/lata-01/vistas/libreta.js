// La libreta: a la izquierda la curva del saldo dibujada a mano y a la derecha lo que entró y salió, con una solapa por hoja.

import { plata } from '../datos.js';
import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';

const ANCHO = 400; const ALTO = 270;

/** Los puntos de la curva y dónde cae el cero. */
function trazo(semanas, margen) {
  const saldos = semanas.map((x) => x.saldo); const [min, max] = [Math.min(0, ...saldos), Math.max(1000, ...saldos)];
  const y = (v) => margen + ((max - v) / (max - min)) * (ALTO - 2 * margen); const x = (i) => margen + (i / Math.max(1, saldos.length - 1)) * (ANCHO - 2 * margen);
  return { min, max, x, y, cero: y(0), camino: saldos.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), fin: [x(saldos.length - 1), y(saldos.at(-1))] };
}

/** La línea a lápiz: azul arriba del cero y roja abajo. */
const linea = ({ camino, cero, fin }, id) => `<clipPath id="${id}-si"><rect width="${ANCHO}" height="${cero}"/></clipPath><clipPath id="${id}-no"><rect y="${cero}" width="${ANCHO}" height="${ALTO}"/></clipPath>
  <path class="cero" d="M8 ${cero}H${ANCHO - 8}"/><path class="curva" clip-path="url(#${id}-si)" d="${camino}"/><path class="curva en-rojo" clip-path="url(#${id}-no)" d="${camino}"/><circle cx="${fin[0]}" cy="${fin[1]}" r="6"/>`;

export function curvaChica(semanas) {
  if (semanas.length < 2) return '<em>Cuando pasen unas semanas, acá se ve.</em>';
  return `<svg class="grafico" viewBox="0 0 ${ANCHO} ${ALTO}">${linea(trazo(semanas, 16), 'chica')}</svg>`;
}

function curva({ semanas, mejor, peor }) {
  if (semanas.length < 2) return '<p class="nota">Cuando pasen unas semanas, acá vas a ver cómo sube y baja tu plata.</p>';
  const t = trazo(semanas, 30);
  const anios = semanas.map((x, i) => ({ ...x, i })).filter((x, i) => i && x.anio !== semanas[i - 1].anio);
  const cuando = (x) => `semana ${x.semana} de ${x.anio}`;
  return `<svg class="grafico" viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Tu saldo en las últimas ${semanas.length} semanas: hoy ${plata(semanas.at(-1).saldo)}">
    ${anios.map((a) => `<path class="anio" d="M${t.x(a.i)} 22V${ALTO - 20}"/><text x="${t.x(a.i) + 4}" y="${ALTO - 8}">${a.anio}</text>`).join('')}${linea(t, 'grande')}
    <text x="8" y="16">${plata(t.max)}</text>${t.min < 0 ? `<text class="en-rojo" x="8" y="${ALTO - 24}">${plata(t.min)}</text>` : ''}</svg>
    ${datosAMano(aMano('Hoy', plata(semanas.at(-1).saldo)), aMano(`La mejor, ${cuando(mejor)}`, `${mejor.neto > 0 ? '+' : ''}${plata(mejor.neto)}`), aMano(`La peor, ${cuando(peor)}`, plata(peor.neto)))}`;
}

const SEMANAS_ANTERIORES = 8;

/** Cada renglón de la cuenta. Con `pesan`, cada uno lleva una raya tan larga como lo que pesa contra el más grande. */
function renglones(lineas, pesan) {
  const mayor = pesan && lineas.length > 1 ? lineas[0].valor : 0; // vienen de mayor a menor
  return lineas.map((l) => `<div${mayor ? ` class="pesa" style="--parte: ${(l.valor / mayor).toFixed(3)}"` : ''}><dt>${limpio(l.texto)}</dt><dd>${plata(l.valor)}</dd></div>`).join('');
}

const lista = (titulo, lineas, suma, clase, pesan) => `<h3>${titulo}</h3><dl class="cuentas ${clase}">${renglones(lineas, pesan) || '<div><dt>Nada</dt><dd></dd></div>'}${lineas.length > 1 ? `<div class="total"><dt>Total</dt><dd>${plata(suma)}</dd></div>` : ''}</dl>`;

function hoja({ ingresos, gastos, entro, salio, neto, cierre }) {
  if (!ingresos.length && !gastos.length) return `<p class="nota">Todavía no hay nada anotado.</p>`;
  return `${lista('Entró', ingresos, entro, 'entro')}${lista('Salió', gastos, salio, 'salio', true)}
    <p class="neto ${neto < 0 ? 'rojo' : ''}">${neto < 0 ? 'Faltaron' : 'Quedaron'} <b>${plata(Math.abs(neto))}</b></p>${cierre === undefined ? '' : `<p class="nota">El año cerró con ${plata(cierre)} en la lata.</p>`}`;
}

/** Lo que pasó en las semanas de antes de la última, de la más nueva a la más vieja. Sin el detalle: el motor guarda solo los totales. */
function anteriores(semanas) {
  const antes = semanas.slice(0, -1).slice(-SEMANAS_ANTERIORES).reverse();
  if (!antes.length) return '';
  return `<h3>Las semanas anteriores</h3><ol class="semanas">${antes.map((x) => `<li><span><b>Semana ${x.semana} de ${x.anio}</b><i>entró ${plata(x.entro)} · salió ${plata(x.salio)}</i></span><strong class="${x.neto < 0 ? 'rojo' : ''}">${x.neto < 0 ? '−' : '+'}${plata(Math.abs(x.neto))}</strong></li>`).join('')}</ol>`;
}

export function vistaDeLaLibreta(d, { hoja: elegida }) {
  const solapas = d.hojas.map((h) => `<button data-a="hoja:${h.clave}" aria-pressed="${h.clave === elegida}">${h.titulo}</button>`).join('');
  return deCerca(`<div class="objeto pagina izquierda"><h2>Cómo vengo</h2>${curva(d)}</div>`, `<nav class="solapas">${solapas}</nav>${hoja(d.hojas.find((h) => h.clave === elegida))}${elegida === 'semana' ? anteriores(d.semanas) : ''}`, 'pagina derecha');
}
