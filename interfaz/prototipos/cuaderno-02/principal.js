// Cuaderno 02: armar la semana y avanzarla. Los botones y los avisos; los datos están en modelo.js, lo que se ve en vista.js y el avance en avance/.
import { esperarLaminas, limpio } from '../cuaderno-01/dibujos.js';
import { leerSeleccion, ponerAlDia } from '../cuaderno-01/editor.js';
import { crearAvance } from './avance/avance.js';
import { adelantarFotos } from './avance/fotos.js';
import { aceptarPropuesta, actualizar, datos, editar, ponerEn, s, sumar, verPropuesta } from './modelo.js';
import { CASOS } from './prueba/casos.js';
import { enviar, iniciar } from './servicio.js';
import { dibujar, enPc, marcar } from './vista.js';

const SEGUNDOS = { corto: 4, conDeshacer: 9 };
const $ = (que) => document.querySelector(que); const mesa = $('#mesa'); const aviso = $('#aviso'); const dialogo = $('#casos');
let caso = CASOS[0].clave; let ocupado = false; let deshacer = null; let reloj; let formulario; let avanzando = false;
const avance = crearAvance({ mesa, papeles: $('#papeles'), async alTerminar() { await irA('semana', { alDia: true }); decir({ texto: 'En el juego, acá volvés a la habitación.' }); } });

function mostrar({ arriba = true } = {}) {
  const otraVista = mesa.dataset.vista !== s.vista; if (otraVista) decir(null); // el mensaje de la pantalla anterior no tapa la nueva
  if (avanzando) { mesa.innerHTML = ''; avanzando = false; }
  formulario = dibujar(mesa, datos()); if (s.vista === 'actividad') ponerAlDia(formulario, s, s.editando); if (arriba) scrollTo(0, 0);
}
function decir(que, { error = false } = {}) {
  clearTimeout(reloj); deshacer = que?.deshacer ?? null; aviso.className = `mensaje ${error ? 'error' : ''}`;
  aviso.innerHTML = que ? `<span>${limpio(que.texto)}</span>${deshacer ? '<button data-a="deshacer">Deshacer</button>' : ''}` : '';
  if (que) reloj = setTimeout(() => decir(null), (deshacer ? SEGUNDOS.conDeshacer : SEGUNDOS.corto) * 1000);
}
let terminada = Promise.resolve(); // cuando el avance que está andando llega al balance
function andar(como) { decir(null); avanzando = true; const d = datos(); terminada = como(d).catch((error) => { mostrar(); throw error; }); return terminada; }
/** Guarda algo, vuelve a dibujar y dice cómo quedó. */
async function guardar(que) { const resultado = await que; mostrar(); decir(resultado); }
async function irA(vista, { alDia = false } = {}) { if (alDia) await actualizar(); s.vista = vista; mostrar(); }

function abrirCasos() {
  dialogo.innerHTML = `<h2 id="titulo-casos">Casos de prueba</h2><p>Esto no es parte del juego. Cada caso empieza de nuevo.</p>${CASOS.map((c) => `<button data-a="caso:${c.clave}" aria-current="${c.clave === caso}"><b>${c.nombre}</b><small>${c.texto}</small></button>`).join('')}<button class="cerrar" data-a="cerrarCasos">Cerrar</button>`; dialogo.showModal();
}
async function abrirCaso(clave) { await enviar('caso', { clave }); caso = clave; avance.sacarPapel(); Object.assign(s, { elegida: 1, vista: 'semana' }); dialogo.close(); await actualizar(); mostrar(); }

const ACCIONES = {
  casilla(c) {
    const n = Number(c); if (s.vista === 'semana' && n === s.elegida) { if (editar()) mostrar(); return; }
    s.elegida = n; if (['catalogo', 'actividad'].includes(s.vista)) { s.vista = 'semana'; mostrar(); } else marcar(mesa, datos());
  },
  editar() { if (editar()) mostrar(); }, elegir(i) { s.vista = 'actividad'; s.editando = Number(i); mostrar(); },
  catalogo: () => irA('catalogo'), cuaderno: () => irA('semana'), volver: () => irA('semana', { alDia: true }), porQue() { s.porQue = !s.porQue; mostrar({ arriba: false }); }, plan() { verPropuesta(); mostrar(); },
  aceptar: () => guardar(aceptarPropuesta()), liberar: () => guardar(ponerEn([s.elegida], { tipo: 'libre' })), deshacer: () => deshacer && guardar(deshacer()),
  guardar() { const { actividad, casillas } = leerSeleccion(formulario, s.plan, s.elegida, s.editando); return guardar(ponerEn(casillas, actividad)); },
  avanzar: () => andar(avance.avanzar), saltar: () => andar(avance.hastaQuePaseAlgo), seguir: () => avance.seguir(), contestar: (clave) => avance.contestar(clave), torneo: (i) => avance.verTorneo(i), sacarPapel: () => avance.sacarPapel(),
  salir: () => decir({ texto: 'En el juego, acá volvés a la habitación.' }),
  casos: abrirCasos, caso: abrirCaso, cerrarCasos: () => dialogo.close(), reintentar: () => location.reload(),
};
document.addEventListener('click', async ({ target }) => {
  const b = target.closest('[data-a]'); const [que, ...resto] = b?.dataset.a.split(':') ?? []; const dato = resto.join(':');
  if (avance.corriendo) { avance.tocar(que, dato); return; }
  if (!b || ocupado || !ACCIONES[que]) return;
  ocupado = true; document.body.classList.add('ocupado');
  try { await ACCIONES[que](dato); } catch (error) { decir({ texto: error.message }, { error: true }); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
});
mesa.addEventListener('change', ({ target }) => {
  if (s.vista === 'actividad') { ponerAlDia(formulario, s, s.editando); return; }
  const { name, value, checked } = target; if (name === 'siempre') s.siempre = checked; if (name === 'sugerencia') sumar(Number(value), checked);
  const hoja = () => mesa.querySelector('.detalle, .hoja-profe'); const altura = hoja()?.scrollTop; mostrar({ arriba: false }); if (hoja()) hoja().scrollTop = altura;
  mesa.querySelector(`[name=${name}]${name === 'sugerencia' ? `[value="${value}"]` : ''}`)?.focus({ preventScroll: true });
});
document.addEventListener('keydown', ({ key }) => { if (key === 'Escape' && !dialogo.open && !ocupado && !avanzando && s.vista !== 'semana') irA('semana'); });
enPc.addEventListener('change', async () => {
  if (!s.plan) return; const enElAvance = avanzando; if (avance.corriendo) { avance.tocar('verTodo'); await terminada; }
  mesa.innerHTML = ''; mostrar(); if (enElAvance) { avanzando = true; await avance.acomodar(); }
});

try {
  await Promise.all([iniciar(), esperarLaminas()]); await abrirCaso(new URLSearchParams(location.search).get('caso') ?? caso); $('.boton-prueba').hidden = false; adelantarFotos();
} catch (error) { mesa.innerHTML = `<div class="cargando"><p>${limpio(error.message)}</p><button class="goldbtn" data-a="reintentar">Reintentar</button></div>`; }
