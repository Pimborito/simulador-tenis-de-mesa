// Las tres partes: las fichas de los tres tipos, el detalle de uno con sus 9 atributos y el comparador.

import { limpio } from '../../comun/objetos/piezas.js';
import { renglones } from '../../perfil-01/vistas/juego.js';

const sello = (t) => (t.natural ? '<i class="sello">Lo tuyo</i>' : '');

const ficha = (t) => `<button class="tipo papel" data-a="ver:${t.clave}"><span class="nombre-del-tipo">${limpio(t.nombre)}</span>${sello(t)}<span class="destacados">${t.destacados.map(limpio).join(' · ')}</span></button>`;

const lista = ({ titulo, porQue, lotuyo, tipos }) => `<div class="pregunta"><h2>${limpio(titulo)}</h2><p>Por ${porQue}, lo tuyo es ser <b>${limpio(lotuyo)}</b>. Tocá uno para ver hasta dónde llegarías.</p></div>
  <div class="tipos">${tipos.map(ficha).join('')}</div>`;

const grupoDelTipo = (g) => `<section class="${g.suyo ? 'suyo' : ''}"><h3>${limpio(g.nombre)}${g.suyo ? '<i>llegan más alto</i>' : ''}</h3>${renglones(g.atributos.map((a) => ({ ...a, marca: a.limite, de: a.limite })))}</section>`;

const detalle = (t) => `<article class="detalle-del-tipo papel"><header><h2>${limpio(t.nombre)}</h2>${sello(t)}</header>
  <p class="referencia">Lo que tenés hoy y <i class="raya"></i> hasta dónde llega cada uno. Se elige una sola vez.</p><div class="grupos">${t.grupos.map(grupoDelTipo).join('')}</div></article>`;

/** Una fila por atributo: lo de hoy y el límite con cada tipo. */
const comparador = ({ tipos }) => `<article class="comparador papel"><h2>Comparar los tres</h2>
  <table><thead><tr><th scope="col">Límites</th><th scope="col">Hoy</th>${tipos.map((t) => `<th scope="col">${limpio(t.nombre)}${t.natural ? '<i title="Lo tuyo">★</i>' : ''}</th>`).join('')}</tr></thead>
  ${tipos[0].grupos.map((g, i) => `<tbody><tr class="grupo"><th colspan="${tipos.length + 2}" scope="colgroup">${limpio(g.nombre)}</th></tr>${g.atributos.map((a, j) => `<tr><th scope="row">${limpio(a.nombre)}</th><td class="hoy">${a.valor}</td>${tipos.map((t) => `<td class="${t.grupos[i].suyo ? 'alto' : ''}">${t.grupos[i].atributos[j].limite}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table>
  <p class="referencia"><b>★</b> lo tuyo. Resaltados, los que llegan más alto.</p></article>`;

/** @param {string} donde `lista`, `comparar` o la clave de un tipo. Devuelve lo que va en la escena y abajo. */
export function vistaDe(datos, donde) {
  const tipo = datos.tipos.find((t) => t.clave === donde);
  const volver = '<button class="claro" data-a="ver:lista">Volver</button>';
  if (tipo) return { escena: detalle(tipo), pie: `${volver}<button class="oro" data-a="elegir:${tipo.clave}">Ser ${limpio(tipo.nombre)}</button>` };
  if (donde === 'comparar') return { escena: comparador(datos), pie: volver };
  return { escena: lista(datos), pie: '<button class="claro" data-a="ver:comparar">Comparar los tres</button>' };
}
