// Partido 01: el orden de las cosas. Pide las novedades a la marcha, las muestra de a una y espera la decisión del usuario.

import { enviar, iniciar } from './servicio.js';
import { crearMarcha } from './marcha.js';
import { crearEscena } from './escena.js';
import { derechaDe, lugarDe, recorridoDe } from './lugar.js';
import { comoTermino, golpesVisibles, limpio, pesoDelPunto } from './relato.js';
import * as vistas from './vistas.js';
import { CASOS } from './prueba/casos.js';

const $ = (id) => document.getElementById(id);
const RITMO = { normal: 1, rapido: 0.5, quieto: 0 };
const ESPERA = { punto: 1500, puntoRapido: 420, set: 1300, golpeQuieto: 260 };
const HASTA_DONDE_LLEGA = 0.84; // la pelota se frena justo antes de que le pegues
const LIBRE = 0.6; // desde cuánto se avisa que un lado quedó descubierto
const CLAVE_RITMO = 'unaVidaDeMesa.ritmoDePelota';

const marcha = crearMarcha();
const s = {
  vista: 'cargando', freno: null, elegido: null, profe: {}, ultimo: null, manos: { usuario: 'diestra', rival: 'diestra' },
  nombre: '', ajustes: null, textos: {}, nombres: {}, ritmo: leerRitmo(), caso: CASOS[0].clave, elegidos: {}, saltear: false, ocupado: false,
};
let escena;
let continuar = null; // lo que espera el botón "Seguir"
let turno = 0; // cambia al abrir otro caso: lo que quedaba a medias se abandona

function leerRitmo() {
  try { const guardado = localStorage.getItem(CLAVE_RITMO); if (guardado in RITMO) return guardado; } catch { /* sin almacenamiento, vale el de siempre */ }
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'quieto' : 'normal';
}

// Mostrar -----------------------------------------------------------------------------------------------------------------------

function cambiarVista(vista) { s.vista = vista; document.body.dataset.vista = vista; $('panel').inert = ['jugando', 'repeticion'].includes(vista); }
const panel = (html) => { $('panel').innerHTML = html; $('panel').scrollTop = 0; };

/** `tantos`: para dejar a la vista el último marcador de un set que ya cerró. */
function dibujarMarcador(situacion = null, tantos = marcha.marcador) {
  const { partido, sets } = marcha;
  const peso = situacion?.marcador ? pesoDelPunto(situacion, partido.mejorDe) : null;
  document.body.dataset.peso = peso?.clave ?? '';
  $('marcador').innerHTML = vistas.marcador({ partido, tantos, sets, nombre: s.nombre, peso, saca: situacion?.marcador ? (situacion.sacaElUsuario ? 'usuario' : 'rival') : null });
}

const dibujarRelato = (golpes, punto = null) => {
  $('relato').innerHTML = vistas.relato(golpes, { punto, rival: marcha.partido?.rival });
  const lista = $('relato').querySelector('ol');
  if (lista) lista.scrollLeft = lista.scrollWidth;
};

function cartel(texto, { clase = '', detalle = '' } = {}) {
  $('cartel').className = `cartel ${clase}`;
  $('cartel').innerHTML = texto ? `<b>${limpio(texto)}</b>${detalle ? `<span>${limpio(detalle)}</span>` : ''}` : '';
}

let cortarEspera = null;
const esperar = (ms) => (s.saltear ? Promise.resolve() : new Promise((listo) => { const fin = () => { clearTimeout(reloj); cortarEspera = null; listo(); }; const reloj = setTimeout(fin, ms); cortarEspera = fin; }));
const esperarSeguir = () => new Promise((listo) => { continuar = listo; });

function decir(texto) {
  $('mensaje').textContent = texto;
  clearTimeout(decir.reloj);
  if (texto) decir.reloj = setTimeout(() => decir(''), 4000);
}

// Los lugares de cada uno -------------------------------------------------------------------------------------------------------

const otro = (quien) => (quien === 'usuario' ? 'rival' : 'usuario');
const lugares = (quien, suya, ajena) => ({ [quien]: lugarDe(quien, suya, s.manos), [otro(quien)]: lugarDe(otro(quien), ajena, s.manos) });

/** Un golpe con todo lo que hace falta para dibujarlo. `golpes`: los del punto como los da la API, con el que no llegó. */
function jugada(golpes, i, { situacion = null, ganadora = false } = {}) {
  const g = golpes[i];
  const antes = lugares(g.quien, g.posicion, g.posicionRival);
  const sigue = golpes[i + 1];
  const despues = sigue ? lugares(sigue.quien, sigue.posicion, sigue.posicionRival) : situacion ? lugares('usuario', situacion.posicion, situacion.posicionRival) : antes;
  if (ganadora) { // el que no llegó se queda a mitad de camino
    const q = otro(g.quien);
    despues[q] = Object.fromEntries(Object.keys(antes[q]).map((k) => [k, (antes[q][k] + despues[q][k]) / 2]));
  }
  return { quien: g.quien, antes, despues, recorrido: recorridoDe(g, antes[g.quien], ganadora || g.resultado === 'error' ? null : despues[otro(g.quien)]) };
}

async function mostrarGolpe(golpes, i, op = {}) {
  const { quien, antes, despues, recorrido } = jugada(golpes, i, op);
  const ritmo = s.saltear ? 0 : RITMO[s.ritmo];
  await escena.mover({ recorrido, quien, antes, despues, hasta: op.situacion && i === golpes.length - 1 ? HASTA_DONDE_LLEGA : 1, duracion: recorrido.duracion * ritmo });
  if (!ritmo) await esperar(ESPERA.golpeQuieto);
}

/** Un punto entero desde el principio (para volver a verlo). */
async function reproducir(punto) {
  const golpes = golpesVisibles(punto);
  cartel('');
  for (let i = 0; i < golpes.length; i++) {
    dibujarRelato(golpes.slice(0, i + 1));
    await mostrarGolpe(punto.golpes, i, { ganadora: punto.motivo === 'ganador' && i === golpes.length - 1 });
  }
  dibujarRelato(golpes, punto);
}

// El partido --------------------------------------------------------------------------------------------------------------------

const MOSTRAR = {
  async golpe({ golpes, i, punto, situacion }) {
    cartel('');
    const todos = punto?.golpes ?? golpes;
    dibujarRelato(golpes.slice(0, i + 1));
    await mostrarGolpe(todos, i, { situacion, ganadora: punto?.motivo === 'ganador' && i === golpes.length - 1 });
  },
  async punto({ punto, rapido }) {
    s.ultimo = punto;
    dibujarMarcador(null, punto.marcador);
    dibujarRelato(golpesVisibles(punto), punto);
    if (rapido) escena.quitarPelota();
    const { titulo, texto } = comoTermino(punto, marcha.partido.rival);
    cartel(titulo, { clase: `${punto.ganoElUsuario ? 'favor' : 'contra'} ${rapido ? 'chico' : ''}`, detalle: texto });
    await esperar(rapido ? ESPERA.puntoRapido : ESPERA.punto);
  },
  async set({ numero, marcador }, respuesta) {
    const freno = respuesta.estado.freno;
    const sigue = freno?.datos?.partido?.numero === marcha.partido.numero;
    if (!sigue) { cartel(`Set ${numero}`, { detalle: marcador.join(' - ') }); return esperar(ESPERA.set); }
    s.saltear = false;
    const consejo = freno.datos.decision.consejoDelProfe;
    if (consejo?.recepcion) s.profe.recepcion = consejo.recepcion.clave;
    cartel('');
    escena.quitarPelota();
    cambiarVista('pausa');
    panel(vistas.entreSets({ set: { numero, marcador }, sets: marcha.sets, parciales: marcha.parciales, consejo, rival: marcha.partido.rival, nombre: s.nombre, nombres: s.nombres }));
    await esperarSeguir();
    cambiarVista('jugando');
    panel('');
  },
  async fin({ resultado }, respuesta) {
    s.saltear = false;
    cartel('');
    escena.quitarPelota();
    $('relato').innerHTML = '';
    cambiarVista('final');
    panel(vistas.final({ resultado, puntos: marcha.puntos, nombre: s.nombre, hayOtro: respuesta.estado.freno?.tipo === 'partidoEnVivo' }));
    await esperarSeguir();
  },
};

async function seguirCon(respuesta) {
  const mio = turno;
  s.saltear = false;
  cambiarVista('jugando');
  escena.mostrarZonas(null);
  document.querySelector('.saltear').hidden = false;
  for (const novedad of marcha.novedades(respuesta)) {
    await MOSTRAR[novedad.tipo](novedad, respuesta);
    if (mio !== turno) return;
  }
  cartel('');
  presentar(respuesta.estado.freno);
}

/** Muestra lo que hay para decidir. */
function presentar(freno) {
  document.querySelector('.saltear').hidden = true;
  Object.assign(s, { freno, elegido: null, saltear: false });
  if (freno?.tipo !== 'partidoEnVivo') { cambiarVista('jornada'); $('relato').innerHTML = ''; return panel(vistas.jornada()); }
  const { decision, partido } = freno.datos;
  if (decision.tipo === 'plan') {
    s.profe = { saque: decision.consejoDelProfe?.saque?.clave, tercera: decision.consejoDelProfe?.tercera?.clave };
    s.ultimo = null;
    s.manos = { ...s.manos, rival: partido.rival.mano };
    escena.quitarPelota();
    dibujarMarcador();
    $('relato').innerHTML = '';
    cambiarVista('plan');
    return panel(vistas.plan({ freno, textos: s.textos }));
  }
  const { situacion } = decision;
  dibujarMarcador(situacion);
  cambiarVista('decidiendo');
  if (!decision.elecciones?.golpes) return panel(vistas.opciones(freno));
  escena.ubicarJugadores(lugares('usuario', situacion.posicion, situacion.posicionRival));
  if (situacion.puntoEnCurso.length) dibujarRelato(situacion.puntoEnCurso);
  else { escena.quitarPelota(); if (s.ultimo) dibujarRelato(golpesVisibles(s.ultimo), s.ultimo); }
  dibujarDecision();
}

function dibujarDecision() {
  const { decision } = s.freno.datos;
  const alto = $('panel').scrollTop;
  panel(vistas.decision({ decision, elegido: s.elegido, profe: s.profe, nombres: s.nombres }));
  $('panel').scrollTop = alto;
  const zonas = decision.elecciones.zonas.map((z) => ({ ...z, lado: { derecha: 1, medio: 0, reves: -1 }[z.clave] * derechaDe('rival', s.manos) })).sort((a, b) => a.lado - b.lado);
  const mayor = Math.max(...zonas.map((z) => z.descubierto));
  const dibujadas = zonas.map((z) => ({ clave: z.clave, nombre: { derecha: 'Su derecha', medio: 'Al medio', reves: 'Su revés' }[z.clave], hueco: decision.tipo === 'saque' ? 0 : z.descubierto, libre: decision.tipo !== 'saque' && z.descubierto === mayor && mayor >= LIBRE }));
  escena.mostrarZonas(dibujadas, Boolean(s.elegido));
}

async function contestar(clave) {
  $('dialogo').close();
  const { decision } = s.freno.datos;
  const respuesta = await enviar('responder', { freno: s.freno.id, clave });
  if (decision.tipo !== 'plan' && clave !== 'simular') marcha.decidio();
  s.manos = { ...s.manos, ...respuesta.estado.freno?.datos?.decision?.situacion?.manos };
  if (!decision.elecciones?.golpes) panel(''); // los golpes quedan a la vista, apagados, mientras se juega
  seguirCon(respuesta).catch((error) => decir(error.message));
}

function tocarZona(zona) {
  if (s.vista !== 'decidiendo' || s.ocupado) return;
  if (!s.elegido) return decir('Primero elegí el golpe.');
  hacer(() => contestar(`${s.elegido}:${zona}`));
}

// Casos y ajustes ---------------------------------------------------------------------------------------------------------------

async function abrirCaso(clave) {
  const respuesta = await enviar('caso', { clave, ...s.elegidos });
  turno += 1;
  escena.cortar(); cortarEspera?.();
  Object.assign(s, { caso: clave, profe: {}, ultimo: null, nombre: respuesta.estado.persona.nombre.split(' ')[0] });
  const { partido, decision } = respuesta.estado.freno.datos;
  s.manos = { ...s.manos, ...decision.situacion.manos, rival: partido.rival.mano };
  const [{ ajustes }, { datos: tactico }] = await Promise.all([enviar('ajustes'), enviar('ver', { pantalla: 'planTactico' })]);
  s.ajustes = ajustes;
  s.textos = Object.fromEntries(tactico.planes.map((p) => [p.clave, p.texto]));
  marcha.ponerAlDia(partido, respuesta.anteriores, decision.situacion.puntoEnCurso);
  s.ultimo = marcha.puntos.at(-1) ?? null;
  $('dialogo').close();
  cartel('');
  const enCurso = decision.situacion.puntoEnCurso ?? [];
  if (enCurso.length) { const { quien, recorrido } = jugada(enCurso, enCurso.length - 1, { situacion: decision.situacion }); escena.congelar(recorrido, HASTA_DONDE_LLEGA, quien); }
  presentar(respuesta.estado.freno);
}

const abrirDialogo = (html) => { $('dialogo').innerHTML = html; if (!$('dialogo').open) $('dialogo').showModal(); };

async function repetirYVolver(punto) {
  const { vista } = s;
  const mio = turno;
  escena.mostrarZonas(null);
  cambiarVista('repeticion');
  document.querySelector('.saltear').hidden = false;
  await reproducir(punto);
  await esperar(900);
  if (mio !== turno) return;
  document.querySelector('.saltear').hidden = true;
  s.saltear = false;
  if (vista === 'decidiendo') return presentar(s.freno);
  escena.quitarPelota();
  cambiarVista(vista);
}

// Botones -----------------------------------------------------------------------------------------------------------------------

const ACCIONES = {
  golpe: (clave) => { decir(''); s.elegido = s.elegido === clave ? null : clave; dibujarDecision(); document.querySelector(`[data-a="golpe:${clave}"]`)?.focus({ preventScroll: true }); },
  contestar: (...clave) => contestar(decodeURIComponent(clave.join(':'))),
  seguir: () => { const listo = continuar; continuar = null; listo?.(); },
  async repetir() {
    if (!['decidiendo', 'pausa'].includes(s.vista) || !s.ultimo) return;
    const elegido = s.vista === 'decidiendo' ? s.elegido : null; // al volver sigue marcado el golpe que ya había elegido
    await repetirYVolver(s.ultimo);
    if (elegido && s.vista === 'decidiendo') ACCIONES.golpe(elegido);
  },
  revivir: (id) => repetirYVolver(marcha.puntos.find((p) => p.id === id)),
  saltear: () => { s.saltear = true; escena.cortar(); cortarEspera?.(); },
  ajustes: () => abrirDialogo(vistas.ajustes({ ...s, puedeSimular: ['decidiendo', 'plan'].includes(s.vista) })),
  casos: () => abrirDialogo(vistas.casos({ casos: CASOS, caso: s.caso, ajustes: { ...s.ajustes, ...s.elegidos } })),
  caso: abrirCaso, cerrar: () => $('dialogo').close(), reintentar: () => location.reload(),
};
const SIN_ESPERAR = ['saltear', 'seguir', 'ajustes', 'cerrar', 'casos', 'caso'];

async function hacer(accion) {
  s.ocupado = true;
  try { await accion(); } catch (error) { decir(error.message); } finally { s.ocupado = false; }
}

document.addEventListener('click', ({ target }) => {
  const boton = target.closest('[data-a]');
  if (!boton) return;
  const [accion, ...valores] = boton.dataset.a.split(':');
  if (SIN_ESPERAR.includes(accion)) return Promise.resolve(ACCIONES[accion](...valores)).catch((error) => decir(error.message));
  if (!s.ocupado) hacer(() => ACCIONES[accion](...valores));
});

$('dialogo').addEventListener('change', ({ target: { name, value } }) => {
  if (name !== 'ritmo') { s.elegidos[name] = value; return; }
  s.ritmo = value;
  try { localStorage.setItem(CLAVE_RITMO, value); } catch { /* vale solo por ahora */ }
});

// En PC: los números eligen el golpe y A, S y D la zona de izquierda a derecha.
document.addEventListener('keydown', (e) => {
  if ($('dialogo').open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && s.vista === 'jugando') { e.preventDefault(); return ACCIONES.saltear(); }
  if (s.vista !== 'decidiendo' || s.ocupado) return;
  const golpes = document.querySelectorAll('.golpe');
  const n = '1234567890'.indexOf(e.key);
  if (n >= 0 && golpes[n]) return golpes[n].click();
  const zona = document.querySelectorAll('.toque')['asd'.indexOf(e.key.toLowerCase())];
  if (zona) tocarZona(zona.dataset.zona);
});

try {
  escena = crearEscena($('escena'), { alTocarZona: tocarZona });
  escena.ubicarJugadores(lugares('usuario', { distancia: 0.2, lateral: 0, equilibrio: 1 }, { distancia: 0.5, lateral: 0, equilibrio: 1 }));
  await iniciar();
  const { arte } = await enviar('arte');
  s.nombres = Object.fromEntries([...arte.grupos.saques, ...arte.grupos.recepciones].map(({ id, nombre }) => [id, nombre]));
  document.querySelector('main').hidden = false;
  await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso);
  $('cargando').remove();
} catch (error) {
  document.querySelector('main').hidden = true;
  $('cargando').innerHTML = `${limpio(error.message)}<button class="oro" data-a="reintentar">Reintentar</button>`;
}
