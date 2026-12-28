// "Mis torneos": la pared con las medallas y la carpeta con las planillas de todo lo jugado.

import { cartelDe } from '../carteles.js';
import { categoriaALaVista, companerosDe, idDe, instanciaDe, medallaDe, planDeTodos, plural, rivalesDe } from '../datos.js';
import { imagen } from '../imagenes.js';
import { aMano, afiche, datosAMano, deCerca, limpio, vacio } from './piezas.js';

const imagenDeMedalla = (metal, clase = '') => `<img class="${clase}" src="${imagen(`medalla-${metal}`)}" alt="Medalla de ${metal}">`;

function pared(conMedalla, { jugados, finales, titulos }) {
  const medallas = conMedalla.map((t) => `<button data-a="elegir:${limpio(idDe(t))}">${imagenDeMedalla(medallaDe(t))}<small>${limpio(t.nombre.replace('TMT en', 'TMT'))}<br>${t.anio}</small></button>`);
  return `<div class="placas"><p><b>${jugados}</b>Jugados</p><p><b>${finales}</b>Finales</p><p><b>${titulos}</b>Títulos</p></div>
    <div class="barral" tabindex="0" aria-label="Medallas">${medallas.length ? medallas.join('') : '<p>Acá van a colgar tus medallas: las dan la final y las semifinales.</p>'}</div>`;
}

const COLORES_DE_SOLAPA = ['rojo', 'azul', 'verde', 'violeta', 'naranja', 'celeste'];
const solapa = ({ clave, texto }, i, elegida) => `<button class="solapa ${clave ? COLORES_DE_SOLAPA[i % COLORES_DE_SOLAPA.length] : ''}" data-a="tipo:${clave}" aria-pressed="${clave === elegida}">${limpio(texto)}</button>`;

/** Un torneo en la carpeta: su afiche en un papel con clip, los datos a mano y el resultado como sello. */
function hoja(t) {
  const tinta = medallaDe(t) ?? (t.serie?.ganada ? 'gano' : '');
  return `<button class="hoja" data-a="elegir:${limpio(idDe(t))}">${afiche({ ...cartelDe(t), cuando: '' }, { etiqueta: 'span' })}
    <span class="a-mano"><b>${limpio(t.serie ? `Contra ${t.serie.rival}` : t.nombre)}</b>${limpio(t.serie ? t.tipoTexto : categoriaALaVista(t))}<br>Semana ${t.semana}</span><span class="estampa ${tinta}">${limpio(t.resultado)}</span></button>`;
}

/** Las hojas, con un separador cada vez que cambia el año. */
const porAnio = (torneos) => torneos.map((t, i) => `${t.anio === torneos[i - 1]?.anio ? '' : `<h3 class="separador">${t.anio}</h3>`}${hoja(t)}`).join('');

function carpeta({ jugados: { torneos, tipos, filtro, pagina, paginas }, tiposJugados }) {
  const solapas = [{ clave: '', texto: 'Todos' }, ...tipos.filter((x) => tiposJugados.includes(x.clave))];
  return `<section class="carpeta" aria-label="Planillas"><div class="solapas">${solapas.map((x, i) => solapa(x, i - 1, filtro.tipo ?? '')).join('')}</div>
    <div class="hojas">${porAnio(torneos)}${pagina < paginas ? '<button class="mas" data-a="masTorneos">Ver más</button>' : ''}</div></section>`;
}

/** Una fila de la planilla. `conPlan`: con qué plan táctico salió, si no fue el mismo en todos. */
function fila(p, conPlan) {
  const fin = p.wo ? 'W.O.' : p.abandono ? 'Abandono' : '';
  return `<tr class="${p.gano ? 'gano' : 'perdio'}"><td class="ronda">${limpio(instanciaDe(p))}</td>
    <td class="rival">${limpio(rivalesDe(p))}${conPlan && p.plan ? `<small>Plan: ${limpio(p.plan.nombre)}</small>` : ''}</td><td class="sets">${p.sets.map(([a, b]) => `<i class="${a > b ? 'gano' : ''}">${a}-${b}</i>`).join('')}${limpio(fin)}</td>
    <td class="fin">${p.gano ? 'Ganado' : 'Perdido'}</td></tr>`;
}

/** Las series de su equipo en un torneo por equipos, también las que no jugó. */
const delEquipo = (equipo) => `<h3>Las series del equipo</h3><p>${limpio(companerosDe(equipo))}</p><table class="planilla"><tbody>${equipo.series.map((s) => `<tr class="${s.gano ? 'gano' : 'perdio'}"><td class="ronda">${limpio(s.ronda)}</td><td class="rival">${limpio(s.rival)}</td><td class="sets"><i class="${s.gano ? 'gano' : ''}">${s.partidos.join('-')}</i>${s.jugasteVos ? '' : 'No jugaste'}</td><td class="fin">${s.gano ? 'Ganada' : 'Perdida'}</td></tr>`).join('')}</tbody></table>`;

function planilla(t) {
  const partidos = t.partidos ?? []; const plan = planDeTodos(partidos);
  return `<h2>Planilla</h2>${datosAMano(aMano(t.serie ? 'Serie' : 'Torneo', t.nombre), aMano(t.serie ? 'Torneo' : 'Categoría', t.serie ? t.tipoTexto : categoriaALaVista(t)), aMano('Fecha', t.fecha ?? `Semana ${t.semana}, ${t.anio}`), aMano('Sede', t.tipo !== 'tmt' && t.sede), aMano('Plan', plan))}
    ${t.equipo ? delEquipo(t.equipo) : ''}${t.equipo && partidos.length ? '<h3>Tus partidos</h3>' : ''}
    ${partidos.length ? `<table class="planilla"><tbody>${partidos.map((p) => fila(p, !plan)).join('')}</tbody></table>` : t.wo ? '<p>No te presentaste.</p>' : t.equipo ? '<p>No jugaste ningún partido.</p>' : '<p>De este torneo quedó solo el resultado final.</p>'}
    <div class="talon"><p>${partidos.length ? `<small>${plural(t.ganados, 'ganado', 'ganados')} y ${plural(t.perdidos, 'perdido', 'perdidos')}</small>` : ''}<b>${limpio(t.resultado)}</b></p></div>`;
}

export function vistaDeMisTorneos(d) {
  const total = d.resumenDeSiempre;
  if (d.enDetalle) {
    const t = [...d.jugados.torneos, ...d.conMedalla].find((x) => idDe(x) === d.elegido) ?? d.jugados.torneos[0]; const metal = medallaDe(t);
    return deCerca('La pared', afiche(cartelDe(t), { clase: 'pieza', pie: String(t.anio), encima: metal ? imagenDeMedalla(metal, 'colgada') : '' }), planilla(t));
  }
  if (!total.jugados) return `<div class="lista pared">${pared([], total)}${vacio('Todavía no jugaste ningún torneo', 'Anotate a uno en "Esta semana". Acá van a quedar todos, con sus partidos.')}</div>`;
  return `<div class="lista pared">${pared(d.conMedalla, total)}${carpeta(d)}</div>`;
}
