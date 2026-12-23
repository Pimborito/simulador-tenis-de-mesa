// Los pagarés: a la izquierda el papel que se firma, que cambia mientras se elige, y a la derecha quién presta, cuánto y lo que ya se debe.

import { ORIGENES, plata, plural, primeraCuota } from '../datos.js';
import { deCerca, limpio } from '../../comun/objetos/piezas.js';

const interes = ({ tasaAnual }) => (tasaAnual ? `con un interés del ${Math.round(tasaAnual * 100)} % anual` : 'sin interés');

/** El papel: en blanco, o con lo que se está por firmar. */
export function pagare({ ofertas, nombre, fecha, firmado }, elegido) {
  const { origen, monto } = firmado ?? elegido;
  const oferta = ofertas.find((o) => o.origen === origen);
  const texto = oferta ? `<p>Debo y pagaré a <b>${ORIGENES[origen].toLowerCase()}</b> la suma de</p><p class="suma">${plata(monto)}</p><p>en <b>${oferta.cuotas} cuotas</b> semanales de <b>${plata(primeraCuota(monto, oferta))}</b>${oferta.tasaAnual ? ' o menos' : ''}, ${interes(oferta)}.</p>`
    : '<p>Debo y pagaré a <span class="linea-vacia"></span> la suma de</p><p class="suma"><span class="linea-vacia"></span></p><p>Elegí quién te presta y cuánto.</p>';
  return `<div class="objeto pagare"><header><h2>Pagaré</h2><span>${limpio(fecha)}</span></header>${texto}<footer><span class="firma">${firmado ? limpio(nombre) : ''}</span><small>Firma</small></footer></div>`;
}

const prestamista = (o, elegido) => `<button class="prestamista ${o.origen}" data-a="origen:${o.origen}" aria-pressed="${o.origen === elegido}" ${o.maximo ? '' : 'disabled'}><b>${ORIGENES[o.origen]}</b><span>${o.maximo ? `Hasta ${plata(o.maximo)}` : limpio(o.porQueNo)}</span>${o.maximo ? `<small>${o.tasaAnual ? `${Math.round(o.tasaAnual * 100)} % anual` : 'Sin interés'}</small>` : ''}</button>`;

const deuda = (d) => `<li><b>${ORIGENES[d.origen]}</b><span>Faltan ${plata(d.resta)}</span><span class="barra"><span style="width:${Math.round((1 - d.resta / d.pedido) * 100)}%"></span></span><small>${plata(d.cuota)} por semana, ${plural(d.semanas, 'cuota', 'cuotas')} más</small></li>`;

/** Quién presta y cuánto, o lo ya firmado, que se puede romper hasta avanzar la semana. */
function pedir(d, estado) {
  if (d.firmado) return '<p class="nota">El pagaré está firmado. La plata entra cuando avances la semana; hasta entonces lo podés romper.</p><div class="botones"><button class="linea" data-a="romper">Romper el pagaré</button></div>';
  const oferta = d.ofertas.find((o) => o.origen === estado.origen);
  const cuanto = oferta ? `<h3><label for="monto">¿Cuánto?</label><output class="cuanto" for="monto">${plata(estado.monto)}</output></h3><input id="monto" name="monto" type="range" min="${oferta.paso}" max="${oferta.maximo}" step="${oferta.paso}" value="${estado.monto}">
    <p class="nota">La cuota se cobra sola todas las semanas, aunque la lata esté vacía.</p><div class="botones"><button class="tinta" data-a="firmar">Firmar y pedir</button></div>` : '';
  return `<div class="prestamistas">${d.ofertas.map((o) => prestamista(o, estado.origen)).join('')}</div>${cuanto}`;
}

export function vistaDeLosPagares(d, estado) {
  return deCerca(pagare(d, estado), `${d.deudas.length ? `<h2>Lo que debo</h2><ul class="deudas">${d.deudas.map(deuda).join('')}</ul>` : ''}<h2>Pedir prestado</h2>${pedir(d, estado)}`, 'cartulina');
}
