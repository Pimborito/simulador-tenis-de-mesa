// La laptop, del jugador y del entrenador: el escritorio con las secciones de cada uno y qué hace cada botón. Los datos están en modelo.js (y entrenador/modelo.js) y lo que se ve lo arman las vistas.

import { bajarFotos } from '../comun/pantalla/fotos.js';
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { botonDeVolver, HOJA_DE_VOLVER } from '../comun/volver/volver.js';
import { cartelDe } from './carteles.js';
import { destinoDe, maximoDeCategorias, medallaDe, pideCategoria } from './datos.js';
import { COPAS, imagen, TODAS } from './imagenes.js';
import { cambiarDeRama, copiarEleccion, empezar, hayCambios, leerClubes, leerJugados, leerRanking, leerTodo, masJugados, s, torneoElegido } from './modelo.js';
import { conectar, enviar } from './servicio.js';
import { leerAlumno, leerTodoDelEntrenador } from './entrenador/modelo.js';
import { actuarEnEquipos, leerEquipos } from './equipos/modelo.js';
import { vistaDeEquipos } from './equipos/vista.js';
import { vistaDeLaSemana } from './vistas/semana.js';
import { vistaDeAfuera } from './vistas/afuera.js';
import { vistaDeMiPlan } from './vistas/plan.js';
import { vistaDeMisTorneos } from './vistas/jugados.js';
import { vistaDeRankings } from './vistas/rankings.js';
import { vistaDeClubes } from './vistas/clubes.js';
import { vistaDeMisAlumnos } from './vistas/alumnos.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const PESTANAS = { alumnos: ['Mis alumnos', 'alumnos'], semana: ['Esta semana', 'semana'], afuera: ['De afuera', 'afuera'], juego: ['Mi plan', 'plan'], jugados: ['Mis torneos', 'medallas'], equipos: ['Equipos', 'equipos'], rankings: ['Rankings', 'rankings'], clubes: ['Clubes', 'clubes'] };
const VISTAS = { alumnos: vistaDeMisAlumnos, semana: vistaDeLaSemana, afuera: vistaDeAfuera, juego: vistaDeMiPlan, jugados: vistaDeMisTorneos, equipos: vistaDeEquipos, rankings: vistaDeRankings, clubes: vistaDeClubes };
/** Las fotos de cada sección: se abren antes de mostrarla. */
const FOTOS = {
  alumnos: () => [...new Set((s.alumno?.torneos ?? []).flatMap((t) => [...(medallaDe(t) ? [imagen(`medalla-${medallaDe(t)}`)] : []), cartelDe(t).imagen]))],
  semana: () => s.torneos.flatMap((t) => [cartelDe(t).imagen, ...(t.afuera ? [imagen(`destino-${destinoDe(t.afuera)}`)] : [])]), afuera: () => s.afuera.torneos.map((t) => imagen(`destino-${destinoDe(t)}`)), juego: () => TODAS.filter((f) => f.includes('/jugada-')),
  jugados: () => [...s.conMedalla.map((t) => imagen(`medalla-${medallaDe(t)}`)), ...[...s.jugados.torneos, ...s.conMedalla].map((t) => cartelDe(t).imagen)], equipos: () => [imagen('sitio-equipos')], rankings: () => [], clubes: () => Object.values(COPAS),
};
/** Lo que se lee recién al entrar a la sección. */
const LEER = { equipos: leerEquipos, rankings: leerRanking, clubes: leerClubes };

/** Lo que cambia según quién la use: sus secciones (la primera es la que abre), cómo se lee y adónde se vuelve. */
const ETAPAS = {
  jugador: { secciones: ['semana', 'afuera', 'juego', 'jugados', 'equipos', 'rankings', 'clubes'], leer: leerTodo, casa: 'habitacion', lugar: 'Habitación', despues: ['habitacion', 'cuaderno', 'celular'] },
  entrenador: { secciones: ['alumnos', 'equipos', 'rankings', 'clubes'], leer: leerTodoDelEntrenador, casa: 'oficina', lugar: 'Oficina', despues: ['oficina', 'pizarra', 'planilla'] },
};

const adelantar = ({ secciones }) => bajarFotos(secciones.map((clave) => imagen(`icono-${PESTANAS[clave][1]}`)));

const preparar = (etapa) => async ({ vidas, datos: { vida } }) => {
  await Promise.all([vidas.abrir(Number(vida)), adelantar(etapa)]); conectar(vidas.servicio);
  const [primera] = etapa.secciones; empezar(primera); await etapa.leer(); if (s.europa) s.ranking.cual = 'liga'; await bajarFotos(FOTOS[primera]());
  return { vida: Number(vida) };
};

/** @returns {{ alVolver: () => boolean }} si el botón de volver del celular se resuelve acá adentro */
const montar = (etapa) => ({ vida }, { vidas, ir, volver, senal }) => {
  const $ = (que) => document.querySelector(que); const pagina = $('#pagina'); const aviso = $('#aviso');
  const corridas = { lista: 0, detalle: 0 }; // hasta dónde se corrió cada parte, para no perderlo al volver a dibujar
  let ocupado = false; let reloj;

  /** @param {{ arriba?: boolean }} como `arriba` vuelve al principio la lista y el detalle */
  function dibujar({ arriba = false } = {}) {
    for (const parte of Object.keys(corridas)) corridas[parte] = arriba ? 0 : pagina.querySelector(`.${parte}`)?.scrollTop ?? corridas[parte];
    for (const lugar of ['#club', '#escudo-del-icono']) $(lugar).innerHTML = s.escudo; $('#fecha').textContent = s.fecha; $('#saldo').textContent = s.saldoTexto;
    pagina.innerHTML = VISTAS[s.pestana]({ ...s, elegido: s.elegido[s.pestana], cambio: s.pestana === 'semana' && hayCambios() });
    s.recien = false; $('#pantalla').dataset.seccion = s.pestana;
    for (const parte of Object.keys(corridas)) { const e = pagina.querySelector(`.${parte}`); if (e) e.scrollTop = corridas[parte]; }
    pagina.querySelector('.solapas [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); acomodarSolapas();
    for (const b of document.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.a === `pestana:${s.pestana}`);
  }
  /** Las solapas que no entran se esfuman del lado por donde siguen. */
  function acomodarSolapas() { const e = pagina.querySelector('.solapas'); if (!e) return; e.classList.toggle('antes', e.scrollLeft > 4); e.classList.toggle('sigue', e.scrollLeft + e.clientWidth < e.scrollWidth - 4); }
  pagina.addEventListener('scroll', ({ target }) => { if (target.matches('.solapas')) acomodarSolapas(); }, { capture: true, passive: true }); addEventListener('resize', acomodarSolapas, { signal: senal });
  function decir(texto, error = false) { clearTimeout(reloj); aviso.textContent = texto; aviso.classList.toggle('error', error); if (texto) reloj = setTimeout(() => decir(''), 4500); }
  /** Después de cambiar algo en la partida: se anota que está sin guardar y se vuelve a leer. */
  async function cambio() { vidas.cambio(); await leerTodo(); }
  function alaLista() { s.enDetalle = false; dibujar(); }
  /** El sitio de equipos ocupa toda la pantalla: se vuelve a la sección de donde se vino. */
  const salirDelSitio = () => ACCIONES.pestana(s.antesDelSitio);

  async function anotar(anotado) {
    const t = torneoElegido();
    const { categorias, dobles } = s.borrador;
    if (anotado && pideCategoria(t) && !categorias.length) { decir('Elegí al menos una categoría.', true); return; }
    await enviar('inscribir', anotado ? { clave: t.clave, categorias, ...(t.dobles?.disponible ? { dobles } : {}) } : { clave: t.clave, anotado: false });
    s.elegido.semana = t.clave;
    await cambio();
    const recien = anotado && !t.inscripto;
    s.recien = recien;
    dibujar();
    if (recien) pagina.querySelector('.sello').scrollIntoView({ block: 'center' });
    else decir(anotado ? 'Cambios guardados.' : 'Te borraste del torneo.');
  }

  const ACCIONES = {
    async pestana(cual) { decir(''); await Promise.all([LEER[cual]?.(), bajarFotos(FOTOS[cual]())]); if (cual === 'equipos') s.antesDelSitio = s.pestana; Object.assign(s, { pestana: cual, enDetalle: false }); dibujar({ arriba: true }); },
    elegir(cual) { s.confirmaFalta = false; s.elegido[s.pestana] = cual; s.enDetalle = true; if (s.pestana === 'semana') copiarEleccion(); dibujar(); pagina.querySelector('.detalle').scrollTop = 0; },
    async ranking(que) { const [cosa, valor] = que.split(':'); if (cosa === 'rama') cambiarDeRama(valor); else if (cosa in s.ranking.tablas) s.ranking.tablas[cosa] = valor; else s.ranking[cosa] = valor; if (cosa !== 'cual') await leerRanking(); dibujar({ arriba: true }); },
    async equipos(que) { dibujar({ arriba: await actuarEnEquipos(que) }); },
    salirDeEquipos: salirDelSitio,
    async alumno(id) { await leerAlumno(id); await bajarFotos(FOTOS.alumnos()); s.elegido.alumnos = id; s.enDetalle = true; dibujar(); pagina.querySelector('.detalle').scrollTop = 0; },
    async anio(anio) { await leerAlumno(s.elegido.alumnos, Number(anio)); await bajarFotos(FOTOS.alumnos()); dibujar(); },
    async miLiga() { s.ranking.cual = 'liga'; await ACCIONES.pestana('rankings'); },
    confirmarFalta(si) { s.confirmaFalta = si === 'si'; dibujar(); },
    async faltar(si) { await enviar('faltarAlEquipo', { faltar: si === 'si' }); s.confirmaFalta = false; await cambio(); dibujar(); decir(si === 'si' ? 'Le avisaste al capitán que no vas.' : 'Jugás con tu equipo.'); },
    async jugarLesionado(si) { await enviar('jugarLesionado', { jugar: si === 'si' }); await cambio(); dibujar(); decir(si === 'si' ? 'Vas a ir con tu equipo.' : 'Tu equipo juega sin vos.'); },
    loQueViene() { pagina.querySelector('.viene').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); },
    aLaSeleccion: () => ir('celular', { vida, app: 'seleccion' }),
    volver: alaLista,
    anotar: () => anotar(true),
    borrar: () => anotar(false),
    async pedirDobles(si) { await enviar('pedirDobles', { pedir: si === 'si' }); await cambio(); dibujar(); decir(si === 'si' ? 'Se lo pediste al capitán.' : 'Dejaste de pedirlo.'); },
    async afuera(si) {
      const id = s.pestana === 'semana' ? torneoElegido().afuera.id : s.elegido.afuera ?? s.afuera.torneos[0].id;
      await enviar('anotarseAfuera', { id, anotado: si === 'si' });
      if (s.pestana === 'afuera') s.elegido.afuera = id; await cambio(); s.recien = si === 'si'; dibujar(); decir(si === 'si' ? 'El viaje se paga solo si entrás.' : 'Te borraste del torneo.');
    },
    async plan(cual) { const { elegido } = s.plan; await enviar('elegirPlanTactico', { plan: cual === elegido ? null : cual }); await cambio(); dibujar(); },
    async invitar(id) { const { respuesta } = await enviar('invitarPareja', { id }); await cambio(); dibujar(); decir(respuesta.texto, !respuesta.acepto); },
    async cortar() { await enviar('cortarPareja'); await cambio(); dibujar(); decir('Terminaste la pareja.'); },
    masCandidatos() { s.candidatosALaVista = Infinity; dibujar(); },
    async tipo(cual) { await leerJugados(cual); await bajarFotos(FOTOS.jugados()); dibujar(); },
    async masTorneos() { await masJugados(); await bajarFotos(FOTOS.jugados()); dibujar(); },
    salir: () => volver(etapa.casa, { vida }),
  };

  /** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
  async function hacer(que = '') {
    const [accion, ...resto] = que.split(':'); if (!ACCIONES[accion] || ocupado) return;
    ocupado = true; document.body.classList.add('ocupado');
    try { await ACCIONES[accion](resto.join(':')); } catch (error) { decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
  }
  addEventListener('click', ({ target }) => hacer(target.closest('[data-a]')?.dataset.a), { signal: senal });

  pagina.addEventListener('change', ({ target }) => {
    if (target.dataset.elige) { hacer(`${target.dataset.de}:${target.dataset.elige}:${target.value}`); return; }
    if (!s.borrador) return;
    if (target.name === 'dobles') s.borrador.dobles = target.checked;
    if (target.name === 'categoria') {
      const maximo = maximoDeCategorias(torneoElegido());
      if (target.checked && s.borrador.categorias.length >= maximo) { target.checked = false; decir(`Podés elegir hasta ${maximo}.`, true); return; }
      s.borrador.categorias = target.checked ? [...s.borrador.categorias, target.value] : s.borrador.categorias.filter((c) => c !== target.value);
    }
    dibujar();
  });

  dibujar({ arriba: true });
  return { alVolver() { if (s.pestana === 'equipos') { hacer('salirDeEquipos'); return true; } if (!s.enDetalle) return false; alaLista(); return true; } };
};

const HOJAS = ['laptop', 'escritorio', 'afiches', 'viene', 'pasajes', 'pizarra', 'medallas', 'rankings', 'clubes', 'alumnos'];
const solapas = (secciones) => secciones.map((clave) => { const [nombre, icono] = PESTANAS[clave]; return `<button role="tab" data-a="pestana:${clave}"><img src="${imagen(`icono-${icono}`)}" alt="">${clave === 'equipos' ? '<i id="escudo-del-icono"></i>' : ''}${nombre}</button>`; }).join('');

function armar(quien) {
  const etapa = ETAPAS[quien];
  return {
    etapa: quien,
    letras: [aca('estilos/letras.css')],
    hojas: [HOJA_DE_VOLVER, ...HOJAS_DEL_BOTON, ...HOJAS.map((h) => aca(`estilos/${h}.css`)), aca('equipos/equipos.css')].map((href) => ({ href })),
    cuerpo: `${BOTON_DEL_MENU}<div id="laptop" aria-hidden="true"></div>
      <main id="pantalla"><header class="barra"><span id="club"></span><h1>Torneos</h1><p><span id="fecha"></span><b id="saldo"></b></p></header>
        <nav role="tablist">${solapas(etapa.secciones)}</nav>
        <section id="pagina"></section><p id="aviso" role="status"></p></main>
      <footer>${botonDeVolver(etapa.lugar)}</footer>`,
    despues: etapa.despues, fotos: () => TODAS,
    adelantar: () => adelantar(etapa), preparar: preparar(etapa), montar: montar(etapa),
  };
}

export const pantalla = armar('jugador');
export const pantallaDelEntrenador = armar('entrenador');
