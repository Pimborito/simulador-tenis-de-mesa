// Lo que está escrito en las hojas mientras pasa la semana y al terminar.

import { figurita, limpio } from '../../cuaderno-01/dibujos.js';
import { pesos } from '../../cuaderno-01/semana.js';
import { medalla } from '../../comun/avisos/planilla.js';
import { loQueContesto } from '../profe.js';
import { porTorneo } from './resultados.js';

const SELLOS = { malo: 'Malo', normal: 'Normal', inspirado: 'Inspirado' };
const MEJORAS_CON_BARRA = 7;
const NOMBRADAS = { mejoras: 6, bajas: 3, limites: 4 };
const enLista = (nombres) => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]);
/** Los primeros con su nombre y del resto, cuántos son. */
const resumidos = (nombres, cuantos) => enLista([...nombres.slice(0, cuantos), ...(nombres.length > cuantos ? [`${nombres.length - cuantos} más`] : [])]);
const semanas = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;

// La semana ------------------------------------------------------------------------------------------------------------------------

export const franjas = (d, escudo) => d.franjas.map((f) => `<span title="${limpio(f.texto)}">${f.actividad.tipo === 'libre' ? '' : figurita(f.actividad, escudo)}</span>`).join('');
const dia = (d, escudo) => `<div class="dia" data-dia="${d.dia}"><b>${d.nombre.slice(0, 3)}</b><div class="franjas">${franjas(d, escudo)}</div><i class="lugar"></i></div>`;
export const dias = ({ titulo, dias: lista, escudo }) => `<h2 class="titulo">${limpio(titulo)}</h2><div class="dias">${lista.map((d) => dia(d, escudo)).join('')}</div>`;

const ancho = (n) => `--n:${Math.round(n * 1000) / 10}%`;
/** Una barra: en petróleo lo que ya tenía y en naranja lo que sumó. Si pasó de número, lo que se ve es todo nuevo. */
export function barra({ clave, nombre, antes, despues = antes }) {
  const paso = despues.valor > antes.valor;
  return `<div class="barra-de ${paso || despues.progreso > antes.progreso ? 'sumo' : ''}" data-clave="${clave}"><span>${limpio(nombre)}</span><div class="pista-de"><i class="suma" style="${ancho(despues.progreso)}"></i><i class="tenia" style="${ancho(paso ? 0 : Math.min(antes.progreso, despues.progreso))}"></i></div><b>${despues.valor}</b></div>`;
}
export const cabeza = ({ titulo, texto = '', sello = '' }) => `<div><h2>${limpio(titulo)}</h2><p>${limpio(texto)}</p></div>${sello ? `<em class="sello ${sello}">${SELLOS[sello] ?? limpio(sello)}</em>` : ''}`;
/** Lo que pasa hoy. En PC lleva todas las barras; en el celular, solo las del entrenamiento que toca. */
export const hoy = ({ titulo, texto, atributos = [] }) => `<section class="hoy-pasa" aria-live="polite"><header>${cabeza({ titulo, texto })}</header><div class="barras">${atributos.map((a) => barra({ clave: a.clave, nombre: a.nombre, antes: a })).join('')}</div></section>`;

export const foto = ({ urls, texto }, i) => `<button class="foto-chica" data-a="foto:${i}" aria-label="${limpio(texto)}"><img src="${urls.chica}" alt="" decoding="sync"></button>`;
export const fotoGrande = ({ urls, texto }) => `<figure class="foto-grande"><img src="${urls.grande}" alt="" decoding="sync"><figcaption>${limpio(texto)}</figcaption></figure>`;

// El balance -----------------------------------------------------------------------------------------------------------------------

function destacada({ nombre, antes, despues }) {
  const paso = despues.valor > antes.valor;
  return `<div class="destacada sumo"><strong>${limpio(nombre)}</strong><em>${paso ? `<s>${antes.valor} <i></i></s>` : ''}${despues.valor}</em><div class="pista-de"><i class="suma" style="${ancho(despues.progreso)}"></i><i class="tenia" style="${ancho(paso ? 0 : antes.progreso)}"></i></div></div>`;
}
/** Los que ya no suben, en una frase cada tipo de límite. */
function deLosLimites(limites) {
  const frase = (lista, como) => (lista.length ? `En su límite ${como}: ${resumidos(lista.map((l) => l.nombre.toLowerCase()), NOMBRADAS.limites)}.` : '');
  return [frase(limites.filter((l) => !l.conLoDeHoy), 'por ahora'), frase(limites.filter((l) => l.conLoDeHoy), 'con el entrenamiento de hoy')];
}
const SIN_MEJORAS = 'Esta semana no mejoraste nada. Con más entrenamientos empieza a subir.'; const TODO_EN_SU_LIMITE = 'Esta semana no mejoraste nada: lo que entrenaste está en su límite.';
export function mejoras({ cuantas, mejoras: lista, bajas, limites, pedido }) {
  const [primera, ...otras] = lista;
  const notas = [loQueContesto(pedido), bajas.length ? `Bajó un poco: ${resumidos(bajas.map((b) => b.nombre.toLowerCase()), NOMBRADAS.bajas)}.` : '', ...deLosLimites(limites)].filter(Boolean);
  return `<div class="lo-mejor">${cuantas > 1 ? `<p class="pasaron">Pasaron ${semanas(cuantas)}</p>` : ''}<h2>Lo que más mejoró</h2>${primera ? destacada(primera) : `<p class="nada">${limites.length ? TODO_EN_SU_LIMITE : SIN_MEJORAS}</p>`}
    ${otras.length ? `<p class="tambien">También sumaste en ${resumidos(otras.map((o) => `<b>${limpio(o.nombre.toLowerCase())}</b>`), NOMBRADAS.mejoras)}.</p><div class="otras"><h2>También sumaste</h2>${otras.slice(0, MEJORAS_CON_BARRA).map(barra).join('')}</div>` : ''}${notas.length ? `<p class="notas">${notas.map(limpio).join(' ')}</p>` : ''}</div>`;
}

const abre = (r) => `data-a="torneo:${r.i}"`;
/** Un torneo con una sola categoría entra en un papelito; con varias, cada una es un renglón que abre su planilla. */
const papelito = ({ nombre, renglones: [r] }) => `<button class="papelito" ${abre(r)}><span><b>${limpio(nombre)}</b>${limpio([r.que, r.ganados && `Gané ${r.ganados}`].filter(Boolean).join(' · '))}</span><em>${limpio(r.resultado)}</em>${medalla(r.torneo)}</button>`;
const renglon = (r) => `<button ${abre(r)}><span>${limpio(r.que)}</span><small>${r.ganados ? `<i>Gané </i>${r.ganados}` : ''}</small><em>${limpio(r.resultado.replace(/^Serie (.)/, (_, letra) => letra.toUpperCase()))}</em>${medalla(r.torneo)}</button>`;
const tarjeta = ({ nombre, detalle, general, renglones }) => `<section class="papelito varios"><header><b>${limpio(nombre)}</b><span>${limpio(detalle)}</span>${general ? `<em>${limpio(general.resultado)}</em>${medalla(general.torneo)}` : ''}</header>${renglones.map(renglon).join('')}</section>`;
export const competencias = ({ torneos, motivos }) => `<div class="papelitos">${porTorneo(torneos).map((g) => (g.renglones.length === 1 && !g.general && !g.renglones[0].torneo.serie ? papelito(g) : tarjeta(g))).join('')}${motivos.length ? `<p class="papelito dicho"><span><b>${motivos.map(limpio).join('<br>')}</b></span></p>` : ''}</div>`;

/** Un estado, de 0 a 100: el color dice si está bien y lo rayado, lo que cambió. */
const medida = ({ nombre, valor, tenia, tono, ...e }) => `<div><dt>${nombre}</dt><dd class="pista-de"><i class="${tono}" style="width:${valor}%"></i><i class="cambio" style="left:${Math.min(valor, tenia)}%;width:${Math.abs(valor - tenia)}%"></i></dd><dd class="valor">${valor}${flecha(e)}</dd></div>`;
const flecha = ({ cambio, bueno }) => (cambio ? `<i class="${cambio > 0 ? 'sube' : 'baja'} ${bueno ? 'bueno' : 'peor'}" aria-label="${cambio > 0 ? 'subió' : 'bajó'}"></i>` : '');
export const cierre = ({ estado, plata, saldo }) => `<div class="final"><h2>Cómo quedé</h2><dl class="como-quede">${estado.map(medida).join('')}</dl>
  <h2>La plata</h2><div class="plata"><span>Entró<b>${pesos(plata.entro)}</b></span><span>Salió<b>${pesos(plata.salio)}</b></span><span class="queda">Me queda<b>${limpio(saldo)}</b></span></div></div>`;
