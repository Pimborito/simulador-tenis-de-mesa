// "Rankings": las planillas de la federación, de la Carrera de Campeones y del mundo, lo suyo en el Ranking Nacional y en el TMT (las tablas enteras todavía no llegan del motor) y, viviendo en Europa, la tabla de su liga. La fila propia queda siempre a la vista.

import { escudoDe } from '../../comun/escudo.js';
import { equipoDe, fechaEscrita } from '../../comun/europa/equipos.js';
import { limpio } from './piezas.js';

const CUALES = [['federacion', 'Federación', 'rojo'], ['carrera', 'Campeones', 'azul'], ['nacional', 'Nacional', 'celeste'], ['mundial', 'Mundial', 'verde'], ['tmt', 'TMT', 'violeta']];
const MI_LIGA = ['liga', 'Mi liga', 'naranja'];
const CATEGORIAS = { mayores: 'Mayores', sub15: 'Sub-15', sub17: 'Sub-17', sub19: 'Sub-19' };
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const enMiles = (n) => Math.round(n).toLocaleString('es-AR');

const elegir = (que, opciones, elegida, texto) => `<label class="elegir"><span>${texto}</span><select data-elige="${que}">${opciones.map(([clave, nombre]) => `<option value="${clave}" ${clave === elegida ? 'selected' : ''}>${limpio(nombre)}</option>`).join('')}</select></label>`;
const dePar = (que, opciones, elegida) => `<div class="de-par" role="group">${opciones.map(([clave, nombre]) => `<button data-a="ranking:${que}:${clave}" aria-pressed="${clave === elegida}">${limpio(nombre)}</button>`).join('')}</div>`;

/** @param {{ puesto: number, nombre: string, abajo?: string, escudo?: string, puntos: number, esVos: boolean, esArgentino?: boolean }} f */
const fila = (f) => `<li class="${f.esVos ? 'vos' : ''} ${f.esArgentino ? 'argentino' : ''}"><b class="puesto p${f.puesto}">${f.puesto}</b>${f.escudo ?? ''}<span class="quien">${limpio(f.nombre)}${f.abajo ? `<small>${limpio(f.abajo)}</small>` : ''}</span><b class="puntos">${enMiles(f.puntos)}</b></li>`;
const corte = (texto, clase = '') => `<li class="corte ${clase}"><span>${texto}</span></li>`;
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
  const filas = t.filas.map((f) => `${verPuesto(f)}${f.puesto === cuantos ? corte(`${cuantos === 1 ? 'El primero va' : `Los ${cuantos} primeros van`} al Nacional`) : ''}`);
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

/** La tabla de la liga de Europa donde juega, con quiénes pasan y quiénes bajan. */
function liga({ europa: { division, equipo, tabla: t, proximaFecha } }) {
  const proxima = proximaFecha ? `<p class="al-margen">${limpio(fechaEscrita(proximaFecha))}.</p>` : '';
  if (!t) return `${titulo(division, equipo)}<p class="al-margen">La temporada todavía no empezó: la tabla aparece con la primera fecha.</p>${proxima}`;
  const { equipos, pasanASemifinales: pasan, bajan } = t; const arriba = pasan || 1;
  const filas = equipos.map((e) => { const { id, nombre, identidad } = equipoDe(e.equipo);
    return `${e.puesto === equipos.length - bajan + 1 ? corte(bajan === 1 ? 'El último baja' : `Los ${bajan} últimos bajan`, 'baja') : ''}${fila({ puesto: e.puesto, nombre, abajo: `${plural(e.ganados, 'ganado', 'ganados')} · ${plural(e.perdidos, 'perdido', 'perdidos')}`, escudo: escudoDe(id, nombre, identidad), puntos: e.puntos, esVos: e.esElSuyo })}${e.puesto === arriba ? corte(pasan ? `Los ${pasan} primeros van a semifinales` : 'El primero es el campeón') : ''}`; });
  return `${titulo(division, `Temporada ${t.temporada} · ${t.cerrada ? 'Fase regular terminada' : `${t.jugadas} de ${t.fechas} fechas`}`)}${tabla(filas)}${proxima}`;
}

const loSuyo = (que, valor, abajo) => `<li class="lo-suyo"><span class="quien">${limpio(que)}<small>${limpio(abajo)}</small></span><b class="puntos">${valor}</b></li>`;
/** Su puesto en cada categoría del Ranking Nacional. */
function nacional({ suyo: { nacional: categorias } }) {
  const con = categorias.filter((c) => c.puesto);
  return `${titulo('Ranking Nacional', 'Tu puesto en cada categoría')}${con.length ? tabla(con.map((c) => loSuyo(c.texto, `${c.puesto}°`, `${enMiles(c.total)} puntos · entre ${enMiles(c.deCuantos)}`))) : '<p class="al-margen">Todavía no tenés puesto. Los puntos los dan los torneos nacionales.</p>'}`;
}
/** Su rating y su división del TMT. */
function tmt({ suyo: { tmt: t } }) {
  return `${titulo('TMT', 'Tu rating')}${t?.torneos ? tabla([loSuyo(`${t.divisionTexto} división`, enMiles(t.rating), plural(t.torneos, 'torneo jugado', 'torneos jugados'))]) : '<p class="al-margen">Todavía no jugaste ningún TMT. El rating aparece con el primero.</p>'}`;
}

const VISTAS = { federacion, carrera, nacional, mundial, tmt, liga };
/** `suyo`: lo del jugador en los rankings que no llegan enteros. */
export function vistaDeRankings({ ranking, europa }) {
  return `<div class="lista rankings"><div class="solapas">${(europa ? [MI_LIGA, ...CUALES] : CUALES).map(([clave, texto, color]) => `<button class="solapa ${color}" data-a="ranking:cual:${clave}" aria-pressed="${clave === ranking.cual}">${texto}</button>`).join('')}</div>
    <section class="planilla-oficial de-${ranking.cual}">${VISTAS[ranking.cual]({ ...ranking, europa, ramas: ranking.mundo.opciones.sexos.map((x) => [x.clave, x.texto]) })}</section></div>`;
}
