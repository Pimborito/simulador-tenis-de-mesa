// La casa y el auto: en qué se puede ir la plata grande. Cada uno con su miniatura y, al elegirlo, lo que cambia antes de comprarlo o venderlo.

import { plata } from '../datos.js';
import { bienDe } from '../imagenes.js';
import { cambio, dosBotones, limpio, renglon } from '../../comun/objetos/piezas.js';

const CON_ARTICULO = { departamento: 'el departamento', casa: 'la casa', auto: 'el auto' };
const esSuyo = ({ clave }) => (clave === 'casa' ? 'Es tuya' : 'Es tuyo');
const conSuFoto = (b) => `<img src="${bienDe(b.clave)}" alt="">`;

/** Lo que mueve cada semana: lo que ahorra, de dónde sale, lo que gasta y cómo queda la cuenta entre los dos. */
function porSemana({ ahorroSemanal: ahorra, ahorroTexto, gastoSemanal: gasta }) {
  const queda = ahorra - gasta;
  return `${renglon(`Ahorrás por semana<small>${limpio(ahorroTexto)}</small>`, plata(ahorra))}${renglon('Gastos por semana', plata(-gasta))}<div class="cuenta ${queda < 0 ? 'en-contra' : 'a-favor'}"><dt>Por semana</dt><dd><b>${plata(Math.abs(queda))} ${queda < 0 ? 'en contra' : 'a favor'}</b></dd></div>`;
}

/** Lo que cambia al comprarlo. Si ya tiene otra vivienda, la entrega y paga la diferencia: el alquiler ya no lo pagaba, así que solo cambian los gastos. */
function comprar(b, { saldo, bienes }) {
  const entrega = b.clave !== 'auto' && bienes.find((x) => x.esTuyo && x.clave !== 'auto'); const pone = b.hayQuePoner;
  return `<dl>${renglon('Precio', plata(b.precio))}${entrega ? renglon(`Entregás ${CON_ARTICULO[entrega.clave]}`, plata(-entrega.seVendeEn)) : ''}${b.falta ? '' : cambio('Te queda', plata(saldo), plata(saldo - pone))}${entrega ? cambio('Gastos por semana', plata(entrega.gastoSemanal), plata(b.gastoSemanal)) : porSemana(b)}${renglon('Si después vendés', plata(b.seVendeEn))}</dl>
    ${b.puedeComprarlo ? '' : `<p class="ojo">${b.falta ? `Te faltan ${plata(b.falta)}.` : `${limpio(b.motivo)}.`}</p>`}<button class="tinta" data-a="comprar:${b.clave}" ${b.puedeComprarlo ? '' : 'disabled'}>Comprar ${CON_ARTICULO[b.clave]}</button>`;
}
function suyo(b, { saldo }, confirma) {
  if (confirma !== 'vender') return `<dl>${porSemana(b)}${renglon('Hoy se vende en', plata(b.seVendeEn))}</dl><button class="linea" data-a="confirmar:vender">Vender ${CON_ARTICULO[b.clave]}</button>`;
  return `<h3>¿Vendés ${CON_ARTICULO[b.clave]}?</h3><dl>${cambio('Te queda', plata(saldo), plata(saldo + b.seVendeEn))}</dl><p>${b.clave === 'auto' ? 'Volvés a viajar como antes.' : 'Volvés a alquilar.'} Comprar otra vez sale ${plata(b.precio)}.</p>${dosBotones('Mejor no', 'Sí, vendo', `vender:${b.clave}`)}`;
}
const ficha = (b, d, { bien, confirma }) => `<button class="ficha-para-elegir bien ${b.esTuyo ? 'mio' : ''}" data-a="bien:${b.clave}" aria-pressed="${b.clave === bien}">${conSuFoto(b)}<span><b>${limpio(b.nombre.replace(' propio', '').replace(' propia', ''))}</b>${b.esTuyo ? `<em>${esSuyo(b)}</em>` : plata(b.precio)}</span></button>${b.clave === bien ? `<div class="asi-quedaria"><p>${limpio(b.efecto)}.</p>${(b.esTuyo ? suyo(b, d, confirma) : comprar(b, d))}</div>` : ''}`;

export function casaYAuto(d, estado) {
  const titulo = '<h3 data-parte="bienes">Mi casa y mi auto</h3>';
  if (d.faltaEdad) return `${titulo}<div class="de-grande">${d.bienes.map(conSuFoto).join('')}</div><p class="nota">Un departamento, una casa, un auto. ${limpio(d.faltaEdad)}.</p>`;
  return `${titulo}<div class="para-elegir">${d.bienes.map((b) => ficha(b, d, estado)).join('')}</div>`;
}
