// "Rankings": las planillas de la federación, de la Carrera de Campeones, del Ranking Nacional, del mundo y del TMT y, viviendo en Europa, la tabla de su liga. La fila propia queda siempre a la vista.

import { escudoDe } from '../../comun/escudo.js';
import { equipoDe, fechaEscrita } from '../../comun/europa/equipos.js';
import { limpio } from './piezas.js';

const CUALES = [['federacion', 'Federación', 'rojo'], ['carrera', 'Campeones', 'azul'], ['nacional', 'Nacional', 'celeste'], ['mundial', 'Mundial', 'verde'], ['tmt', 'TMT', 'violeta']];
const MI_LIGA = ['liga', 'Mi liga', 'naranja'];
const CATEGORIAS = { mayores: 'Mayores', sub15: 'Sub-15', sub17: 'Sub-17', sub19: 'Sub-19' };
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const enMiles = (n) => Math.round(n).toLocaleString('es-AR');

/** @param {Array<[string, string, string?]>} opciones clave, nombre y, si van agrupadas, el grupo */
function elegir(que, opciones, elegida, texto) {
  const lista = (cuales) => cuales.map(([clave, nombre]) => `<option value="${clave}" ${clave === elegida ? 'selected' : ''}>${limpio(nombre)}</option>`).join('');
  const grupos = [...new Set(opciones.map(([, , grupo]) => grupo))];
  return `<label class="elegir"><span>${texto}</span><select data-elige="${que}">${grupos.map((g) => (g ? `<optgroup label="${limpio(g)}">${lista(opciones.filter((o) => o[2] === g))}</optgroup>` : lista(opciones))).join('')}</select></label>`;
}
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
/** Los de otras federaciones no tienen club: su lugar queda libre, así los nombres siguen en fila. */
const verPuesto = (f, abajo = f.club) => fila({ ...f, abajo, escudo: f.club ? escudoDe(f.clubId, f.club, f.identidadDelClub) : '<i></i>' });
/** Las filas de una tabla y, si el jugador quedó debajo de las que entran, la suya al final. */
const conElSuyo = ({ filas, vos }, dibujar = verPuesto) => [...filas.map(dibujar), ...(vos && !filas.some((f) => f.esVos) ? [`<li class="salto">···</li>${dibujar(vos)}`] : [])];
const conSuPuesto = (texto, { vos }) => `${texto}${vos ? ` · Vos: ${vos.puesto}°` : ''}`;

function carrera({ carrera: { temporada, tablas, tabla: t }, ramas }) {
  const rama = tablas.find((x) => x.clave === t.clave).rama.clave; const cuantos = t.filas.filter((f) => f.clasifica).length;
  const filas = conElSuyo(t, (f) => `${verPuesto(f)}${f.puesto === cuantos ? corte(`${cuantos === 1 ? 'El primero va' : `Los ${cuantos} primeros van`} al Nacional`) : ''}`);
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

/** El Ranking Nacional por categoría, con las que tienen a alguien. */
function nacional({ nacional: { tablas, tabla: t }, ramas }) {
  const conGente = tablas.filter((x) => x.rama.clave === t.rama.clave && (x.participantes || x.clave === t.clave));
  const abajo = (f) => [f.yaNoLaJuega ? 'Ya pasó de categoría' : null, f.afiliada, f.club].filter(Boolean).join(' · ');
  return `<div class="filtros">${elegir('nacional', conGente.map((x) => [x.clave, nombreDeTabla(x), x.grupo.texto]), t.clave, 'Categoría')}${dePar('rama', ramas, t.rama.clave)}</div>
    ${titulo(`Nacional, ${t.texto.replace(' (damas)', '')}`, conSuPuesto(`${t.deCuantos} con puntos`, t))}
    ${tablas.some((x) => x.tuPuesto) ? '' : '<p class="al-margen">Todavía no tenés puesto. Los puntos los dan los torneos nacionales.</p>'}
    ${t.filas.length ? tabla(conElSuyo(t, (f) => verPuesto(f, abajo(f)))) : '<p class="al-margen">En esta categoría todavía no sumó nadie.</p>'}`;
}
/** El TMT por división: juegan juntos caballeros y damas, y el rating dice en cuál está cada uno. */
function tmt({ tmt: { divisiones, tabla: t } }) {
  return `<div class="filtros">${elegir('tmt', divisiones.map((d) => [d.clave, `${d.texto} división${d.esLaTuya ? ', la tuya' : ''}`]), t.clave, 'División')}</div>
    ${titulo(`TMT, ${t.texto} división`, conSuPuesto(`Rating: ${t.rating.texto.toLowerCase()} · ${plural(t.deCuantos, 'jugador', 'jugadores')}`, t))}
    ${divisiones.some((d) => d.esLaTuya) ? '' : '<p class="al-margen">Todavía no jugaste ningún TMT. El rating aparece con el primero.</p>'}
    ${tabla(conElSuyo(t, (f) => verPuesto({ ...f, puntos: f.rating }, `${f.puestoGeneral}° entre todos${f.club ? ` · ${f.club}` : ''}`)))}`;
}

const VISTAS = { federacion, carrera, nacional, mundial, tmt, liga };
export function vistaDeRankings({ ranking, europa }) {
  return `<div class="lista rankings"><div class="solapas">${(europa ? [MI_LIGA, ...CUALES] : CUALES).map(([clave, texto, color]) => `<button class="solapa ${color}" data-a="ranking:cual:${clave}" aria-pressed="${clave === ranking.cual}">${texto}</button>`).join('')}</div>
    <section class="planilla-oficial de-${ranking.cual}">${VISTAS[ranking.cual]({ ...ranking, europa, ramas: ranking.mundo.opciones.sexos.map((x) => [x.clave, x.texto]) })}</section></div>`;
}
