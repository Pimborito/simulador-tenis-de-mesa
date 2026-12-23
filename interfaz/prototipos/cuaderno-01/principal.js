// Cuaderno 01: el estado de la pantalla y qué hace cada botón. Lo que se ve lo arman `cuaderno.js`, `nota.js` y `editor.js`.

import { enviar, iniciar, ver } from './servicio.js';
import { casillaDe, casillasDistintas, comoPlantilla, conSugerencias, diaDe, enElCatalogo, franjaDe } from './semana.js';
import { cuaderno, pie } from './cuaderno.js';
import { accionDeLaPropuesta, hojaDelProfe, tarjeta } from './nota.js';
import { actividad, catalogo, leerSeleccion, ponerAlDia } from './editor.js';
import { NOMBRE_DEL_CLUB, escudoDe } from '../comun/escudo.js';
import { esperarLaminas, limpio } from './dibujos.js';
import { CASOS } from './prueba/casos.js';

const SEGUNDOS_PARA_DESHACER = 9;
const mesa = document.querySelector('#mesa');
const aviso = document.querySelector('#aviso');
const dialogo = document.querySelector('#casos');
const s = {
  inicio: null, plan: null, propuesta: null, saldo: 0, escudo: '', clubNombre: '', // lo que dice la API
  vista: 'semana', // semana, propuesta, catalogo o actividad
  elegida: 1, editando: null, siempre: false, sumadas: new Set(), caso: CASOS[0].clave,
};
let ocupado = false;
let deshacer = null;
let reloj;

// Dibujar -----------------------------------------------------------------------------------------------------------------------

/** Lo que necesitan las vistas del cuaderno y de la nota. */
function datos() {
  const enPropuesta = s.vista === 'propuesta';
  const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i));
  const dias = enPropuesta ? conSugerencias(s.propuesta.dias, elegidas) : s.plan.dias;
  const comparada = s.propuesta.disponible ? casillasDistintas(enPropuesta ? dias : s.propuesta.dias, s.plan.dias) : [];
  return { ...s, dias, propios: enPropuesta ? s.plan.dias : null, distintas: new Set(comparada) };
}

function dibujar({ arriba = true } = {}) {
  const d = datos();
  const enLibro = d.vista === 'propuesta' ? d : { ...d, distintas: new Set() }; // en la semana propia no se pinta nada
  const lado = { semana: () => tarjeta(d), propuesta: () => hojaDelProfe(d), catalogo: () => catalogo(d), actividad: () => actividad(d, s.editando) }[s.vista]();
  if (mesa.dataset.vista !== s.vista) decir(''); // el mensaje de la pantalla anterior no tapa la nueva
  mesa.dataset.vista = s.vista;
  mesa.innerHTML = cuaderno(enLibro) + lado;
  if (s.vista === 'actividad') ponerAlDia(mesa, d, s.editando);
  if (arriba) scrollTo(0, 0);
}

/** Elegir una casilla no rehace la grilla: solo cambia el círculo y el pie. */
function elegirCasilla(casilla) {
  s.elegida = casilla;
  mesa.querySelector('.casilla[aria-pressed=true]').setAttribute('aria-pressed', 'false');
  mesa.querySelector(`[data-a="casilla:${casilla}"]`).setAttribute('aria-pressed', 'true');
  mesa.querySelector('.pie').innerHTML = pie(datos());
}

function decir(texto, { error = false, conDeshacer = null } = {}) {
  clearTimeout(reloj);
  deshacer = conDeshacer;
  aviso.className = `mensaje ${error ? 'error' : ''}`;
  aviso.innerHTML = texto ? `<span>${limpio(texto)}</span>${conDeshacer ? '<button data-a="deshacer">Deshacer</button>' : ''}` : '';
  if (texto) reloj = setTimeout(() => decir(''), (conDeshacer ? SEGUNDOS_PARA_DESHACER : 4) * 1000);
}

// Datos -------------------------------------------------------------------------------------------------------------------------

async function actualizar() {
  const [inicio, plan, propuesta, economia, { estado }] = await Promise.all([ver('inicioJugador'), ver('plantilla'), ver('planDelProfe'), ver('economia'), enviar('estado')]);
  const clubId = estado.persona.clubId;
  Object.assign(s, { inicio, plan, propuesta, saldo: economia.saldoNumero, escudo: clubId ? escudoDe(clubId, inicio.club) : '', clubNombre: NOMBRE_DEL_CLUB[clubId] ?? inicio.club, siempre: propuesta.repite, sumadas: new Set() });
}

async function irA(vista) { s.vista = vista; await actualizar(); dibujar(); }

/** Guarda cómo está la semana y devuelve lo que la deja igual. */
function recordar() {
  const { cambiada, dias, armaElProfe } = s.plan;
  return async () => {
    if (armaElProfe !== s.propuesta.repite) await enviar('repetirPlanDelProfe', { activar: armaElProfe });
    else await enviar('descartarPlantilla');
    if (cambiada) await enviar('decidir', { decision: { plantilla: comoPlantilla(dias) } });
    await irA('semana');
    decir('Tu semana quedó como estaba.');
  };
}

async function aceptar() {
  const { clave } = accionDeLaPropuesta(s);
  const elegidas = s.propuesta.sugerencias.filter((_, i) => s.sumadas.has(i));
  const volver = recordar();
  if (clave === 'siempre') await enviar('repetirPlanDelProfe', { activar: true });
  if (clave === 'dejar') await enviar('repetirPlanDelProfe', { activar: false });
  if (clave === 'usar') await enviar('usarPlanDelProfe');
  if (clave !== 'dejar') for (const { poner } of elegidas) await enviar('poner', poner);
  await irA('semana');
  decir({ siempre: 'El profe te arma la semana desde hoy.', dejar: 'Volvió tu semana.', usar: 'Listo, esta es tu semana. Podés cambiar lo que quieras.', sumar: 'Sumado a tu semana.' }[clave], { conDeshacer: volver });
}

async function ponerEn(casillas, nueva) {
  for (const c of casillas) await enviar('poner', { dia: diaDe(s.plan.dias, c).dia, franja: franjaDe(s.plan.dias, c).franja, actividad: nueva });
  await irA('semana');
  decir(nueva.tipo === 'libre' ? 'Horario liberado.' : casillas.length > 1 ? `Actividad guardada en ${casillas.length} días.` : 'Actividad guardada.');
}

function editar() {
  const f = franjaDe(s.plan.dias, s.elegida);
  if (f.fija) return;
  const puesta = f.actividad.tipo === 'libre' && f.turnoDelClub ? { tipo: 'club' } : f.actividad;
  const i = puesta.tipo === 'libre' ? -1 : s.plan.catalogo.indexOf(enElCatalogo(s.plan.catalogo, puesta));
  s.vista = i < 0 ? 'catalogo' : 'actividad';
  s.editando = i;
  dibujar();
}

// Casos de prueba ---------------------------------------------------------------------------------------------------------------

function abrirCasos() {
  dialogo.innerHTML = `<h2 id="titulo-casos">Casos de prueba</h2><p>Esto no es parte del juego. Cada caso empieza de nuevo.</p>${CASOS.map((c) => `<button data-a="caso:${c.clave}" aria-current="${c.clave === s.caso}"><b>${c.nombre}</b><small>${c.texto}</small></button>`).join('')}<button data-a="avanzar"><b>Avanzar una semana</b><small>Sigue el caso abierto, sin mostrar el recorrido.</small></button><button data-a="cerrarCasos" class="cerrar">Cerrar</button>`;
  dialogo.showModal();
}

async function abrirCaso(clave) {
  await enviar('caso', { clave });
  Object.assign(s, { caso: clave, elegida: 1 });
  dialogo.close();
  await irA('semana');
}

async function avanzar() {
  let { estado } = await enviar('continuar');
  while (estado.estado === 'frenoPendiente') ({ estado } = await enviar('responderTodos'));
  dialogo.close();
  await irA('semana');
  decir(`Ahora es ${s.inicio.fecha}.`);
}

// Botones -----------------------------------------------------------------------------------------------------------------------

const ACCIONES = {
  casilla: (c) => { const n = Number(c); if (s.vista === 'semana' && n === s.elegida) editar(); else elegirCasilla(n); if (['catalogo', 'actividad'].includes(s.vista)) { s.vista = 'semana'; dibujar(); } },
  editar,
  plan: () => { s.vista = 'propuesta'; const primera = casillasDistintas(s.propuesta.dias, s.plan.dias)[0]; if (primera !== undefined) s.elegida = primera; dibujar(); },
  volver: () => irA('semana'),
  cuaderno: () => { s.vista = 'semana'; dibujar(); },
  salir: () => decir('En el juego, acá volvés a Inicio.'),
  aceptar,
  catalogo: () => { s.vista = 'catalogo'; dibujar(); },
  elegir: (i) => { s.vista = 'actividad'; s.editando = Number(i); dibujar(); },
  guardar: () => { const { actividad: nueva, casillas } = leerSeleccion(mesa, s.plan, s.elegida, s.editando); return ponerEn(casillas, nueva); },
  liberar: () => ponerEn([s.elegida], { tipo: 'libre' }),
  deshacer: () => deshacer?.(),
  casos: abrirCasos, caso: abrirCaso, avanzar, cerrarCasos: () => dialogo.close(),
  reintentar: () => location.reload(),
};

document.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('[data-a]');
  if (!boton || ocupado) return;
  const [accion, valor] = boton.dataset.a.split(':');
  ocupado = true;
  document.body.classList.add('ocupado');
  try { await ACCIONES[accion](valor); } catch (error) { decir(error.message, { error: true }); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
});

mesa.addEventListener('change', ({ target }) => {
  if (s.vista === 'actividad') return ponerAlDia(mesa, s, s.editando);
  if (target.name === 'siempre') s.siempre = target.checked;
  if (target.name === 'sugerencia') {
    const i = Number(target.value);
    if (target.checked) s.sumadas.add(i); else s.sumadas.delete(i);
    s.elegida = casillaDe(s.propuesta.dias, s.propuesta.sugerencias[i].poner);
  }
  const { name, value } = target;
  dibujar({ arriba: false });
  mesa.querySelector(`[name=${name}]${name === 'sugerencia' ? `[value="${value}"]` : ''}`)?.focus({ preventScroll: true });
});

document.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Escape' || dialogo.open || s.vista === 'semana') return;
  s.vista = 'semana';
  dibujar();
});

try {
  await Promise.all([iniciar(), esperarLaminas()]);
  await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso);
  document.querySelector('.boton-prueba').hidden = false;
} catch (error) {
  mesa.innerHTML = `<div class="cargando"><p>${limpio(error.message)}</p><button class="goldbtn" data-a="reintentar">Reintentar</button></div>`;
}
