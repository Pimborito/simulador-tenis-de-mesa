// Torneos 01: el estado de la laptop y qué hace cada botón. Lo que se ve lo arman las vistas; acá no hay HTML de las pantallas.

import { enviar, iniciar, ver } from './servicio.js';
import { eleccionDe, idDe, jugadoALaVista, maximoDeCategorias, medallaDe, pideCategoria, torneosDeLaSemana } from './datos.js';
import { vistaDeLaSemana } from './vistas/semana.js';
import { vistaDeAfuera } from './vistas/afuera.js';
import { vistaDeMiPlan } from './vistas/plan.js';
import { vistaDeMisTorneos } from './vistas/jugados.js';
import { limpio } from './vistas/piezas.js';
import { escudoDe } from '../comun/escudo.js';
import { CASOS } from './prueba/casos.js';

const $ = (s) => document.querySelector(s);
const pagina = $('#pagina');
const aviso = $('#aviso');
const dialogo = $('#casos');
const VISTAS = { semana: vistaDeLaSemana, afuera: vistaDeAfuera, juego: vistaDeMiPlan, jugados: vistaDeMisTorneos };
const RITMO = { empieza: 650, set: 420, entrePartidos: 520, entreTorneos: 1100 };
const TORNEOS_POR_PAGINA = 20;
const TODOS_LOS_QUE_DA_LA_API = 200;
const CANDIDATOS_DE_ENTRADA = 5;

const s = {
  pestana: 'semana', enDetalle: false, elegido: {}, borrador: null, recien: false,
  torneos: [], saldo: 0, jugador: '', afuera: null, plan: null, pareja: null, jugados: null, tiposJugados: [], conMedalla: [], resumenDeSiempre: null,
  candidatosALaVista: CANDIDATOS_DE_ENTRADA, filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA,
  vivo: null, avisos: [], caso: CASOS[0].clave,
};
const corridas = { lista: 0, detalle: 0 }; // hasta dónde se corrió cada parte, para no perderlo al volver a dibujar
let ocupado = false;
let relojDelAviso; let relojDeLosResultados;

// Leer la API ---------------------------------------------------------------------------------------------------------------------

async function leerTodo() {
  const [inscripciones, afuera, plan, pareja, inicio, { estado }] = [await ver('inscripciones'), await ver('torneosDeAfuera'), await ver('planTactico'), await ver('parejaDeDobles'), await ver('inicioJugador'), await enviar('estado')];
  Object.assign(s, { torneos: torneosDeLaSemana(inscripciones), afuera, plan, pareja });
  s.saldo = Number(inicio.saldo.replace(/[^\d-]/g, ''));
  s.jugador = inicio.persona.completo;
  $('#club').innerHTML = estado.persona.clubId ? escudoDe(estado.persona.clubId, estado.persona.club) : '';
  $('#fecha').textContent = inicio.fecha;
  $('#saldo').textContent = inicio.saldo;
  await leerJugados();
  const { datos } = await enviar('ver', { pantalla: 'torneosJugados', porPagina: TODOS_LOS_QUE_DA_LA_API });
  Object.assign(s, { conMedalla: datos.torneos.filter(medallaDe).map(jugadoALaVista), resumenDeSiempre: datos.resumen });
  copiarEleccion();
}

async function leerJugados() {
  const { datos } = await enviar('ver', { pantalla: 'torneosJugados', porPagina: s.cuantosJugados, ...(s.filtroDeTipo ? { tipoDeTorneo: s.filtroDeTipo } : {}) });
  s.jugados = { ...datos, torneos: datos.torneos.map(jugadoALaVista) };
  if (!s.filtroDeTipo) s.tiposJugados = datos.resumen.porTipo.map((x) => x.tipo);
}

const torneoElegido = () => s.torneos.find((t) => t.clave === s.elegido.semana) ?? s.torneos[0];
function copiarEleccion() { const t = torneoElegido(); s.borrador = t && !t.equipo ? eleccionDe(t) : null; }
function hayCambios() {
  const t = torneoElegido();
  if (!s.borrador || !t.inscripto) return false;
  const antes = eleccionDe(t);
  return antes.dobles !== s.borrador.dobles || antes.categorias.length !== s.borrador.categorias.length || antes.categorias.some((c) => !s.borrador.categorias.includes(c));
}

// Dibujar -------------------------------------------------------------------------------------------------------------------------

/** @param {{ arriba?: boolean }} como `arriba` vuelve al principio la lista y el detalle */
function dibujar({ arriba = false } = {}) {
  for (const parte of Object.keys(corridas)) corridas[parte] = arriba ? 0 : pagina.querySelector(`.${parte}`)?.scrollTop ?? corridas[parte];
  pagina.innerHTML = VISTAS[s.pestana]({ ...s, elegido: s.elegido[s.pestana], cambio: s.pestana === 'semana' && hayCambios() });
  s.recien = false;
  $('#pantalla').dataset.seccion = s.pestana;
  for (const parte of Object.keys(corridas)) { const e = pagina.querySelector(`.${parte}`); if (e) e.scrollTop = corridas[parte]; }
  for (const b of document.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.a === `pestana:${s.pestana}`);
}

function decir(texto, error = false) {
  clearTimeout(relojDelAviso);
  aviso.textContent = texto;
  aviso.classList.toggle('error', error);
  if (texto) relojDelAviso = setTimeout(() => decir(''), 4500);
}

// Los resultados, de a uno --------------------------------------------------------------------------------------------------------

function mostrarResultados(cola) {
  Object.assign(s, { pestana: 'jugados', enDetalle: true, vivo: { cola, torneo: 0, partido: 0, sets: 0 } });
  s.elegido.jugados = idDe(cola[0]);
  dibujar({ arriba: true });
  relojDeLosResultados = setTimeout(siguienteResultado, RITMO.empieza);
}

/** Deja ver un momento cómo terminó el torneo y abre el que sigue. */
function pasarAlSiguiente() {
  s.recien = true;
  dibujar();
  relojDeLosResultados = setTimeout(() => {
    s.elegido.jugados = idDe(s.vivo.cola[s.vivo.torneo]);
    dibujar({ arriba: true });
    relojDeLosResultados = setTimeout(siguienteResultado, RITMO.empieza);
  }, RITMO.entreTorneos);
}

/** Un paso: el próximo set, el próximo partido o el próximo torneo. */
function siguienteResultado() {
  const { vivo } = s;
  const partidos = vivo.cola[vivo.torneo].partidos ?? [];
  const partido = partidos[vivo.partido];
  let espera = RITMO.set;
  if (partido && vivo.sets < partido.sets.length) vivo.sets++;
  else if (vivo.partido + 1 < partidos.length) { vivo.partido++; vivo.sets = 0; espera = RITMO.entrePartidos; } else {
    vivo.torneo++; vivo.partido = 0; vivo.sets = 0;
    if (vivo.torneo >= vivo.cola.length) { terminarResultados(); return; }
    pasarAlSiguiente(); return;
  }
  dibujar();
  const abajo = pagina.querySelector('tr.jugando');
  abajo?.scrollIntoView({ block: 'nearest' });
  relojDeLosResultados = setTimeout(siguienteResultado, espera);
}

function terminarResultados() { clearTimeout(relojDeLosResultados); Object.assign(s, { vivo: null, recien: true }); dibujar(); }

/** Muestra de una vez el torneo en juego y pasa al siguiente; en el último, termina. */
function verTodo() {
  clearTimeout(relojDeLosResultados);
  const { vivo } = s;
  vivo.torneo++; vivo.partido = 0; vivo.sets = 0;
  if (vivo.torneo >= vivo.cola.length) terminarResultados(); else pasarAlSiguiente();
}

// Qué hace cada botón -------------------------------------------------------------------------------------------------------------

async function anotar(anotado) {
  const t = torneoElegido();
  const { categorias, dobles } = s.borrador;
  if (anotado && pideCategoria(t) && !categorias.length) { decir('Elegí al menos una categoría.', true); return; }
  await enviar('inscribir', anotado ? { clave: t.clave, categorias, ...(t.dobles?.disponible ? { dobles } : {}) } : { clave: t.clave, anotado: false });
  s.elegido.semana = t.clave;
  await leerTodo();
  const recien = anotado && !t.inscripto;
  s.recien = recien;
  dibujar();
  if (recien) pagina.querySelector('.sello').scrollIntoView({ block: 'center' });
  else decir(anotado ? 'Cambios guardados.' : 'Te borraste del torneo.');
}

async function jugarSemana() {
  decir('');
  const { jugada, avisos } = await enviar('jugarSemana');
  Object.assign(s, { elegido: {}, avisos, filtroDeTipo: '', enDetalle: false });
  await leerTodo();
  const cola = s.jugados.torneos.filter((t) => t.anio === jugada.anio && t.semana === jugada.semana);
  if (cola.length) { mostrarResultados(cola); return; }
  s.pestana = avisos.length ? 'jugados' : 'semana';
  dibujar({ arriba: true });
  decir('Pasó la semana. No jugaste ningún torneo.');
}

async function abrirCaso(clave) {
  clearTimeout(relojDeLosResultados);
  Object.assign(s, { caso: clave, pestana: 'semana', enDetalle: false, elegido: {}, vivo: null, avisos: [], filtroDeTipo: '', cuantosJugados: TORNEOS_POR_PAGINA, candidatosALaVista: CANDIDATOS_DE_ENTRADA });
  dialogo.close();
  $('#cargando').hidden = false;
  await enviar('caso', { clave });
  await leerTodo();
  dibujar({ arriba: true });
  $('#cargando').hidden = true;
}

const ACCIONES = {
  pestana(cual) { decir(''); if (s.vivo) terminarResultados(); Object.assign(s, { pestana: cual, enDetalle: false }); if (cual !== 'jugados') s.avisos = []; dibujar({ arriba: true }); },
  elegir(cual) { s.elegido[s.pestana] = cual; s.enDetalle = true; if (s.pestana === 'semana') copiarEleccion(); dibujar(); pagina.querySelector('.detalle').scrollTop = 0; },
  volver() { s.enDetalle = false; dibujar(); },
  anotar: () => anotar(true),
  borrar: () => anotar(false),
  async pedirDobles(si) { await enviar('pedirDobles', { pedir: si === 'si' }); await leerTodo(); dibujar(); decir(si === 'si' ? 'Se lo pediste al capitán.' : 'Dejaste de pedirlo.'); },
  async afuera(si) {
    const id = s.elegido.afuera ?? s.afuera.torneos[0].id;
    await enviar('anotarseAfuera', { id, anotado: si === 'si' });
    s.elegido.afuera = id; await leerTodo(); s.recien = si === 'si'; dibujar(); decir(si === 'si' ? 'El viaje se paga solo si entrás.' : 'Te borraste del torneo.');
  },
  async plan(cual) { const { elegido } = s.plan; await enviar('elegirPlanTactico', { plan: cual === elegido ? null : cual }); s.plan = await ver('planTactico'); dibujar(); },
  async invitar(id) { const { respuesta } = await enviar('invitarPareja', { id }); await leerTodo(); dibujar(); decir(respuesta.texto, !respuesta.acepto); },
  async cortar() { await enviar('cortarPareja'); await leerTodo(); dibujar(); decir('Terminaste la pareja.'); },
  masCandidatos() { s.candidatosALaVista = Infinity; dibujar(); },
  async tipo(cual) { s.filtroDeTipo = cual; s.cuantosJugados = TORNEOS_POR_PAGINA; await leerJugados(); dibujar(); },
  async masTorneos() { s.cuantosJugados += TORNEOS_POR_PAGINA; await leerJugados(); dibujar(); },
  verTodo,
  jugarSemana,
  casos() { $('#lista-de-casos').innerHTML = CASOS.map((c) => `<button class="caso" data-a="caso:${c.clave}" aria-current="${c.clave === s.caso}"><b>${limpio(c.nombre)}</b><small>${limpio(c.texto)}</small></button>`).join(''); dialogo.showModal(); },
  caso: abrirCaso,
  cerrar: () => dialogo.close(),
};

/** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
async function hacer(tarea) {
  if (ocupado) return;
  ocupado = true;
  document.body.classList.add('ocupado');
  try { await tarea(); } catch (error) { $('#cargando').hidden = true; decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
}

document.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-a]');
  if (!boton) return;
  const [accion, ...resto] = boton.dataset.a.split(':');
  hacer(() => ACCIONES[accion](resto.join(':')));
});

document.addEventListener('change', ({ target }) => {
  if (!s.borrador) return;
  if (target.name === 'dobles') s.borrador.dobles = target.checked;
  if (target.name === 'categoria') {
    const maximo = maximoDeCategorias(torneoElegido());
    if (target.checked && s.borrador.categorias.length >= maximo) { target.checked = false; decir(`Podés elegir hasta ${maximo}.`, true); return; }
    s.borrador.categorias = target.checked ? [...s.borrador.categorias, target.value] : s.borrador.categorias.filter((c) => c !== target.value);
  }
  dibujar();
});

hacer(async () => {
  await iniciar();
  await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso);
});
