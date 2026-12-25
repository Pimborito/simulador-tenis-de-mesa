// "Rankings": las planillas de la federación, de la Carrera de Campeones y del mundo. La fila propia queda siempre a la vista.

import { escudoDe } from '../../comun/escudo.js';
import { limpio } from './piezas.js';

const CUALES = [['federacion', 'Federación', 'rojo'], ['carrera', 'Campeones', 'azul'], ['mundial', 'Mundial', 'verde']];
const CATEGORIAS = { mayores: 'Mayores', sub15: 'Sub-15', sub17: 'Sub-17', sub19: 'Sub-19' };
const enMiles = (n) => Math.round(n).toLocaleString('es-AR');

const elegir = (que, opciones, elegida, texto) => `<label class="elegir"><span>${texto}</span><select data-elige="${que}">${opciones.map(([clave, nombre]) => `<option value="${clave}" ${clave === elegida ? 'selected' : ''}>${limpio(nombre)}</option>`).join('')}</select></label>`;
const dePar = (que, opciones, elegida) => `<div class="de-par" role="group">${opciones.map(([clave, nombre]) => `<button data-a="ranking:${que}:${clave}" aria-pressed="${clave === elegida}">${limpio(nombre)}</button>`).join('')}</div>`;

/** @param {{ puesto: number, nombre: string, abajo?: string, escudo?: string, puntos: number, esVos: boolean, esArgentino?: boolean }} f */
const fila = (f) => `<li class="${f.esVos ? 'vos' : ''} ${f.esArgentino ? 'argentino' : ''}"><b class="puesto p${f.puesto}">${f.puesto}</b>${f.escudo ?? ''}<span class="quien">${limpio(f.nombre)}${f.abajo ? `<small>${limpio(f.abajo)}</small>` : ''}</span><b class="puntos">${enMiles(f.puntos)}</b></li>`;
const tabla = (filas, clase = '') => `<ol class="tabla ${clase}">${filas.join('')}</ol>`;
const titulo = (texto, abajo) => `<header><h2>${limpio(texto)}</h2><p>${limpio(abajo)}</p></header>`;

function federacion({ sexo, mundo }) {
  const { rankingDeLaFederacion: r, opciones } = mundo; const nombre = r.division === 'honor' ? 'División de Honor' : `${r.nombreDeLaDivision} división`;
  return `<div class="filtros">${elegir('division', opciones.divisiones.map((d) => [d.clave, d.clave === 'honor' ? d.texto : `${d.texto} división`]), r.division, 'División')}${dePar('sexo', opciones.sexos.map((x) => [x.clave, x.texto]), sexo)}</div>
    ${titulo(nombre, `${r.cantidad} ${r.sexo === 'f' ? 'jugadoras' : 'jugadores'}`)}${tabla(r.filas.map((f) => fila({ ...f, puesto: f.posicion, abajo: `${f.edad} años · ${f.club}`, escudo: escudoDe(f.clubId, f.club, f.identidadDelClub) })))}`;
}

/** Una tabla con su puesto, si ya sumó: "Sub-15, vas 1°". La rama se elige al lado. */
const nombreDeTabla = ({ texto, tuPuesto }) => `${texto.replace(' (damas)', '')}${tuPuesto ? `, vas ${tuPuesto}°` : ''}`;
const verPuesto = (f) => fila({ ...f, abajo: f.club, escudo: escudoDe(f.clubId, f.club, f.identidadDelClub) });

function carrera({ carrera: { temporada, tablas, tabla: t }, ramas }) {
  const rama = tablas.find((x) => x.clave === t.clave).rama.clave; const cuantos = t.filas.filter((f) => f.clasifica).length;
  const filas = t.filas.map((f) => `${verPuesto(f)}${f.puesto === cuantos ? `<li class="corte"><span>${cuantos === 1 ? 'El primero va' : `Los ${cuantos} primeros van`} al Nacional</span></li>` : ''}`);
  if (t.vos && !t.filas.some((f) => f.esVos)) filas.push(`<li class="salto">···</li>${verPuesto(t.vos)}`);
  return `<div class="filtros">${elegir('carrera', tablas.filter((x) => x.rama.clave === rama).map((x) => [x.clave, nombreDeTabla(x)]), t.clave, 'Categoría')}${dePar('rama', ramas, rama)}</div>
    ${titulo(`Carrera de Campeones, ${t.texto.replace(' (damas)', '')}`, `Temporada ${temporada} · ${t.torneos} ${t.torneos === 1 ? 'torneo' : 'torneos'} · ${t.deCuantos} con puntos`)}
    ${tablas.some((x) => x.tuPuesto) ? '' : '<p class="al-margen">Todavía no sumaste puntos. Los dan las Súper Series y el Grand Slam.</p>'}
    ${filas.length ? `${tabla(filas)}<p class="al-margen">${limpio(t.clasifican.texto)}</p>` : '<p class="al-margen">En esta categoría todavía no sumó nadie.</p>'}`;
}

function mundial({ sexo, categoria, mundo }) {
  const { rankingMundial: r, opciones } = mundo; const { posicionDelUsuario: puesto } = r;
  return `<div class="filtros">${elegir('categoria', opciones.categoriasMundiales.map((c) => [c, CATEGORIAS[c]]), categoria, 'Categoría')}${dePar('sexo', opciones.sexos.map((x) => [x.clave, x.texto]), sexo)}</div>
    ${titulo(`Mundial, ${CATEGORIAS[categoria].toLowerCase()}`, `${r.rankeados} rankeados · ${puesto ? `Vos: ${puesto}°` : 'Todavía no figurás'}`)}
    ${tabla(r.filas.map((f) => fila({ ...f, puesto: f.posicion, abajo: f.paisTexto })))}`;
}

const VISTAS = { federacion, carrera, mundial };
export function vistaDeRankings({ ranking }) {
  return `<div class="lista rankings"><div class="solapas">${CUALES.map(([clave, texto, color]) => `<button class="solapa ${color}" data-a="ranking:cual:${clave}" aria-pressed="${clave === ranking.cual}">${texto}</button>`).join('')}</div>
    <section class="planilla-oficial de-${ranking.cual}">${VISTAS[ranking.cual]({ ...ranking, ramas: ranking.mundo.opciones.sexos.map((x) => [x.clave, x.texto]) })}</section></div>`;
}
