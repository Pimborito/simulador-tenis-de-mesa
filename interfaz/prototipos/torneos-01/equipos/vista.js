// El sitio de la Liga de Equipos y la Copa de Clubes, abierto dentro de la laptop: Inicio, Resultados, Próximos, Competencias y Mi equipo.
// Está organizado como el de la federación en la realidad; el dibujo es del juego.

import { imagen } from '../imagenes.js';
import { dePar, elegir } from '../vistas/planilla.js';
import { limpio, vacio } from '../vistas/piezas.js';
import { etapaElegida, partesDe, porFecha } from './modelo.js';
import { escudoDelEquipo, fecha, llave, plural, podio, posiciones, serie } from './piezas.js';

const SECCIONES = { inicio: 'Inicio', resultados: 'Resultados', proximos: 'Próximos', competencias: 'Competencias', equipo: 'Mi equipo' };
/** El entrenador mira los de su club, que pueden ser varios. */
const seccionesDe = ({ alumnos }) => ({ ...SECCIONES, ...(alumnos && { equipo: 'Mis equipos' }) });
const NOMBRES = { liga: 'Liga de Equipos', copa: 'Copa de Clubes' };
const TORNEOS = Object.entries(NOMBRES);
const division = (texto) => (/^Divisi/.test(texto) ? texto : `${texto} división`);
const sinCortar = (texto) => limpio(texto).replaceAll(' ', '\u00a0');

const alumnosDe = ({ plantel }, alumnos) => plantel.filter((j) => alumnos.has(j.id)).length;
/** Un torneo con cómo le va a cada uno de sus equipos (el jugador tiene uno solo). */
function suTorneo(clave, { tusEquipos, motivo }, alumnos) {
  if (!tusEquipos.length) return `<article class="tarjeta"><h3>${NOMBRES[clave]}</h3><p class="motivo">${limpio(motivo)}.</p><button class="ir" data-a="equipos:suZona:${clave}">Ver la competencia</button></article>`;
  return tusEquipos.map((suyo) => tarjetaDe(clave, suyo, alumnos)).join('');
}
function tarjetaDe(clave, suyo, alumnos) {
  const rival = suyo.proxima?.rivales[0];
  return `<article class="tarjeta"><h3>${NOMBRES[clave]}${suyo.parte ? `<span>${limpio(division(suyo.parte.texto))}</span>` : ''}</h3>
    <div class="como-va">${escudoDelEquipo(suyo)}<p><b>${limpio(suyo.lugar.texto)}</b>${limpio(suyo.nombre)}</p></div>
    <dl><div><dt>Series</dt><dd>${suyo.jugadas}</dd></div><div><dt>Ganadas</dt><dd>${suyo.ganadas}</dd></div><div><dt>${alumnos ? 'Alumnos' : 'Con vos'}</dt><dd>${alumnos ? alumnosDe(suyo, alumnos) : suyo.conVos}</dd></div></dl>
    <div class="proxima">${rival ? escudoDelEquipo(rival) : ''}<p><small>Próxima</small>${suyo.proxima ? limpio(suyo.proxima.texto) : 'No le quedan fechas'}</p></div>
    <button class="ir" data-a="equipos:suZona:${clave}:${suyo.parte?.clave ?? ''}">Ver ${suyo.lugar.clave === 'zona' ? 'su zona' : 'la competencia'}</button></article>`;
}
/** Los clubes que juegan la Copa, en una tira que pasa sola. */
function tiraDeClubes({ etapas }) {
  const clubes = [...new Map(etapas.flatMap((x) => x.zonas.flatMap((z) => z.tabla.map((f) => [f.equipo.clubId, f.equipo])))).values()]; if (!clubes.length) return '';
  const una = clubes.map((c) => `<span>${escudoDelEquipo(c)}</span>`).join(''); return `<div class="tira-de-clubes" aria-hidden="true"><div style="--clubes:${clubes.length}">${una}${una}</div></div>`;
}
/** Lo primero que se juega entre los dos torneos: la serie de su equipo y las que entren. */
function loQueViene(hoy) {
  const primeras = TORNEOS.flatMap(([clave]) => porFecha(hoy[clave], false).slice(0, 1).map((f) => ({ ...f, torneo: clave }))).sort((a, b) => (a.cuando?.semana ?? 99) - (b.cuando?.semana ?? 99)); if (!primeras.length) return '';
  const { torneo, cuando, series } = primeras[0];
  return `<section class="fecha"><h4>Próximos partidos<span>${NOMBRES[torneo]}${cuando ? ` · ${limpio(cuando.texto)}` : ''}</span></h4><ol>${series.slice(0, 4).map((s) => serie(s)).join('')}</ol><button class="ir" data-a="equipos:seccion:proximos">Ver todos</button></section>`;
}
const inicio = ({ hoy, alumnos }) => `<div class="hoja-del-sitio"><div class="tarjetas">${TORNEOS.map(([clave]) => suTorneo(clave, hoy[clave], alumnos)).join('')}</div>${loQueViene(hoy)}</div>${tiraDeClubes(hoy.copa)}`;

const filtros = ({ torneo, vista: { categorias, categoria } }) => `<div class="filtros">${dePar('equipos:torneo', TORNEOS, torneo)}${categorias.length ? elegir('categoria', categorias.map((c) => [c.clave, `${division(c.texto)}${c.esLaTuya ? ', la tuya' : ''}`]), categoria, 'División', 'equipos') : ''}</div>`;
/** Las series de un torneo por fecha: las jugadas o las que vienen. */
function porFechas(e, jugada) {
  const fechas = porFecha(e.vista, jugada); const { edicion, motivo } = e.vista;
  const nada = !edicion ? `${motivo}.` : jugada ? 'Todavía no se jugó ninguna serie.' : edicion.terminada ? 'Esta edición ya terminó. Las fechas de la próxima aparecen cuando se arman los equipos.' : 'Las próximas series aparecen cuando termine la etapa que se está jugando.';
  return `<div class="hoja-del-sitio angosta">${filtros(e)}${fechas.slice(0, e.gruposALaVista).map((f) => fecha(f, e.abierta)).join('') || `<p class="motivo">${limpio(nada)}</p>`}${fechas.length > e.gruposALaVista ? '<button class="ir" data-a="equipos:mas">Ver más</button>' : ''}</div>`;
}

/** La lista de competencias: la que se mira está abierta, con sus divisiones y sus etapas. */
function arbol({ hoy, torneo, edicion, etapa, arbol: abierto, vista }) {
  const etapas = `<ul>${vista.etapas.map((x) => `<li><button data-a="equipos:etapa:${x.clave}" aria-current="${x.clave === etapa}">${limpio(x.texto.split(',')[0])}<small>${limpio(x.estadoTexto)}</small></button></li>`).join('')}</ul>`;
  const adentro = vista.categorias.length ? `<ul>${vista.categorias.map((c) => `<li><button data-a="equipos:categoria:${c.clave}" aria-expanded="${c.clave === vista.categoria}">${limpio(division(c.texto))}${c.esLaTuya ? '<small>La tuya</small>' : ''}</button>${c.clave === vista.categoria ? etapas : ''}</li>`).join('')}</ul>` : etapas;
  const ediciones = TORNEOS.flatMap(([clave, nombre]) => hoy[clave].ediciones.map((x) => ({ clave, nombre, x }))).sort((a, b) => (a.x.clave !== 'actual') - (b.x.clave !== 'actual')); // primero las de hoy
  const competencias = ediciones.map(({ clave, nombre, x }) => { const esta = clave === torneo && x.clave === edicion; return `<li><button data-a="equipos:competencia:${clave}:${x.clave}" aria-expanded="${esta}">${nombre}<small>${limpio(x.texto)}</small></button>${esta ? adentro : ''}</li>`; });
  const camino = [NOMBRES[torneo], vista.categoria && division(vista.categorias.find((c) => c.clave === vista.categoria).texto), etapaElegida()?.texto.split(',')[0]].filter(Boolean).join(' / ');
  return `<aside class="arbol ${abierto ? 'abierto' : ''}"><button class="camino" data-a="equipos:arbol" aria-expanded="${abierto}">${limpio(camino)}</button><ul>${competencias.join('')}</ul></aside>`;
}
/** Una zona: la tabla y, abajo, las fechas; las que faltan van primero. */
const zona = (z, abierta) => `${posiciones(z)}${[...z.fechas.filter((f) => !f.jugada).slice(0, 1), ...z.fechas.filter((f) => f.jugada).reverse(), ...z.fechas.filter((f) => !f.jugada).slice(1)].map((f) => fecha(f, abierta)).join('')}`;
function competencias(e) {
  const { vista } = e; const etapa = etapaElegida(); if (!etapa) return `<div class="hoja-del-sitio">${vacio('Todavía no empezó', `${limpio(vista.motivo)}.`)}</div>`;
  const partes = partesDe(etapa); const esta = partes.find((p) => p.clave === e.zona) ?? partes[0]; const terminada = etapa.clave === 'playoff' ? vista.podios : [];
  return `<div class="hoja-del-sitio con-arbol">${arbol(e)}<div class="contenido"><header><h3>${limpio(etapa.texto)}</h3><p>${limpio(vista.edicion.texto)} · ${limpio(etapa.estadoTexto)}</p></header>
    ${partes.length > 1 ? `<div class="zonas" role="group" aria-label="Zonas">${partes.map((p) => `<button data-a="equipos:zona:${limpio(p.clave)}" aria-pressed="${p === esta}">${limpio(p.texto)}${p.esLaTuya ? '<small>La tuya</small>' : ''}</button>`).join('')}</div>` : ''}
    ${terminada.filter((p) => p.llave === (esta?.texto ?? null)).map(podio).join('')}${!esta ? '<p class="motivo">Los cruces aparecen cuando termine la etapa anterior.</p>' : esta.tabla ? zona(esta, e.abierta) : llave(esta, e.abierta)}</div></div>`;
}

/** Cuál de sus equipos se mira, si hay más de uno. */
function cualDeSusEquipos(equipos, elegido) {
  if (equipos.length < 2) return '';
  const nombre = (x) => (x.parte ? division(x.parte.texto) : x.nombre);
  return dePar('equipos:elEquipo', equipos.map((x) => [x.id, nombre(x)]), elegido.id);
}
/** Quiénes son y cuántas series jugó cada uno, y todas las series del equipo. Van resaltados el jugador o los alumnos del entrenador. */
function suEquipo(e) {
  const { tusEquipos, motivo } = e.hoy[e.torneo]; const suyo = tusEquipos.find((x) => x.id === e.cual) ?? tusEquipos[0];
  const eleccion = `<div class="filtros">${dePar('equipos:torneo', TORNEOS, e.torneo)}${suyo ? cualDeSusEquipos(tusEquipos, suyo) : ''}</div>`;
  if (!suyo) return `<div class="hoja-del-sitio angosta">${eleccion}<p class="motivo">${limpio(motivo)}.</p></div>`;
  const mas = Math.max(1, ...suyo.plantel.map((j) => j.series)); const resaltado = (j) => (j.sosVos || e.alumnos?.has(j.id) ? 'vos' : '');
  return `<div class="hoja-del-sitio">${eleccion}<div class="el-equipo"><section class="plantel"><header>${escudoDelEquipo(suyo)}<div><h3>${limpio(suyo.nombre)}</h3><p>${limpio([suyo.parte && division(suyo.parte.texto), suyo.lugar.texto].filter(Boolean).join(' · '))}</p></div></header>
      <ol>${suyo.plantel.map((j) => `<li class="${resaltado(j)}"><b>${limpio(j.nombre)}</b><i style="--cuanto:${j.series / mas}"></i><span>${sinCortar(plural(j.series, 'serie', 'series'))}</span></li>`).join('') || '<li><b>Los nombres aparecen con la primera serie.</b></li>'}</ol>
      ${e.alumnos ? `<p class="motivo">${alumnosDe(suyo, e.alumnos) ? 'Resaltados, tus alumnos.' : 'En este equipo no juega ningún alumno tuyo.'}</p>` : ''}</section>
    <section class="fecha"><h4>Sus series<span>${plural(suyo.ganadas, 'ganada', 'ganadas')} de ${suyo.jugadas}</span></h4><ol>${[...suyo.series].reverse().map((s) => serie(s, e.abierta)).join('') || '<li class="motivo">Todavía no jugó ninguna.</li>'}</ol></section></div></div>`;
}

const VISTAS = { inicio, resultados: (e) => porFechas(e, true), proximos: (e) => porFechas(e, false), competencias, equipo: suEquipo };
/** @param {{ equipos: object, fecha: string }} d `equipos`: lo de `equipos/modelo.js` */
export function vistaDeEquipos({ equipos: e, fecha: hoy }) {
  return `<div class="lista sitio" data-en="${e.seccion}"><div class="tapa" style="background-image:linear-gradient(90deg, #071a2cd9, #071a2c40 55%, #0000), url(${imagen('sitio-equipos')})"><button class="volver" data-a="salirDeEquipos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Escritorio</button><h2>FeTeMBA Equipos</h2><p>Temporada ${limpio(hoy.match(/\d{4}/)?.[0] ?? '')}</p></div>
    <div class="secciones" role="group" aria-label="Secciones">${Object.entries(seccionesDe(e)).map(([clave, texto]) => `<button data-a="equipos:seccion:${clave}" aria-pressed="${clave === e.seccion}">${texto}</button>`).join('')}</div>${VISTAS[e.seccion](e)}</div>`;
}
