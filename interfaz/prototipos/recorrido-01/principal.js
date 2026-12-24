// Recorrido 01: avanzar la semana dentro del cuaderno. Acá está qué hace cada botón; la coreografía está en `recorrido.js` y los datos en `datos.js`.

import { enviar, iniciar } from './servicio.js';
import { anioCerrado, comoEsta, contestar, jugarSemana, pasoAlgo, semanaPlaneada, torneoParaAnotarse } from './datos.js';
import { crearRitmo } from './ritmo.js';
import { crearRecorrido } from './recorrido.js';
import { hojaDeLaSemana } from './vistas/semana.js';
import { hojaDeAtributos } from './vistas/balance.js';
import { avisoDelMotor } from '../comun/avisos/avisos.js';
import { planilla } from '../comun/avisos/planilla.js';
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { CASOS } from './prueba/casos.js';

const SEMANAS_SEGUIDAS = 12;
const $ = (s) => document.querySelector(s);
const [mesa, aviso, dialogo] = [$('#sobre-la-mesa'), $('#aviso'), $('#casos')];
const ritmo = crearRitmo(); const recorrido = crearRecorrido(ritmo);
const s = { hoy: null, semana: null, freno: null, escudo: '', caso: CASOS[0].clave };
let ocupado = false; let relojDelAviso;

function decir(texto, error = false) {
  clearTimeout(relojDelAviso);
  aviso.textContent = texto; aviso.classList.toggle('error', error);
  if (texto) relojDelAviso = setTimeout(() => decir(''), 5500);
}

/** Con el recorrido andando, el pie cambia y tocar el cuaderno adelanta. */
function correr(si) {
  $('#quieto').hidden = si; $('#corriendo').hidden = !si;
  document.body.classList.toggle('corriendo', si);
}
const encabezado = ({ fecha, saldo }) => { $('#fecha').textContent = fecha; $('#saldo').textContent = saldo; };

async function leerEscudo() { const { estado: { persona } } = await enviar('estado'); s.escudo = persona.clubId ? escudoDe(persona.clubId, persona.club) : ''; }

/** El cuaderno antes de avanzar: el plan y cómo viene cada atributo. */
async function dibujarPlan() {
  s.hoy = await comoEsta(); await leerEscudo();
  encabezado(s.hoy);
  $('#semana').innerHTML = hojaDeLaSemana({ titulo: s.hoy.fecha, dias: await semanaPlaneada(), escudo: s.escudo, enPlan: true });
  $('#balance').innerHTML = hojaDeAtributos(s.hoy);
}

// Los avisos ----------------------------------------------------------------------------------------------------------------------

/** Pone un papel sobre el cuaderno. */
function poner(html) {
  mesa.innerHTML = html; mesa.hidden = false;
  document.body.classList.add('mirando');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) mesa.firstElementChild.animate([{ transform: 'translateY(60vh) rotate(9deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' });
  mesa.querySelector('button')?.focus({ preventScroll: true });
}
function sacar() { mesa.hidden = true; mesa.innerHTML = ''; document.body.classList.remove('mirando'); }

async function mostrarFreno(freno) {
  s.freno = freno;
  document.body.classList.toggle('decidiendo', Boolean(freno));
  if (!freno) { sacar(); await alTerminar(); return; }
  const anio = freno.tipo === 'finDeAnio' ? await anioCerrado(freno.datos.anio) : null;
  poner(avisoDelMotor(freno, { escudo: s.escudo, anio }));
}

/** Con todo contestado, el jugador queda parado en la semana nueva con el balance a la vista. */
async function alTerminar() { s.hoy = await comoEsta(); await leerEscudo(); encabezado(s.hoy); correr(false); }

// Avanzar -------------------------------------------------------------------------------------------------------------------------

async function mostrarSemana(semana, antesPasaron) {
  s.semana = semana;
  await recorrido.mostrar(semana, { escudo: s.escudo, antesPasaron });
  encabezado(semana.despues);
  await mostrarFreno(semana.freno);
}

/** Suma una semana tranquila a las que ya pasaron. */
function acumular(total, semana) {
  if (!total) return semana;
  const juntar = (unos, otros) => { const mapa = new Map(unos.map((a) => [a.clave, a])); for (const a of otros) { const v = mapa.get(a.clave); mapa.set(a.clave, v ? { ...v, despues: a.despues, ganado: v.ganado + a.ganado, cambio: (v.cambio ?? 0) + (a.cambio ?? 0), limite: a.limite } : a); } return [...mapa.values()]; };
  return { ...semana, entrenados: juntar(total.entrenados, semana.entrenados), aparte: juntar(total.aparte, semana.aparte), plata: { ...semana.plata, entro: total.plata.entro + semana.plata.entro, salio: total.plata.salio + semana.plata.salio } };
}

async function hastaQuePaseAlgo() {
  const acumulado = {}; let total = null; let hoy = s.hoy;
  for (let cuantas = 1; cuantas <= SEMANAS_SEGUIDAS; cuantas++) {
    const semana = await jugarSemana(hoy);
    if (pasoAlgo(semana)) return mostrarSemana(semana, cuantas - 1);
    total = acumular(total, semana); hoy = semana.despues; encabezado(hoy);
    await recorrido.mostrarRapido(semana, acumulado, { escudo: s.escudo, cuantas });
    const torneo = await torneoParaAnotarse();
    if (torneo || cuantas === SEMANAS_SEGUIDAS) {
      s.semana = total;
      await recorrido.terminarRapido(total, acumulado, torneo ? `Esta semana te podés anotar: ${torneo}` : 'No pasó nada especial');
      return alTerminar();
    }
  }
}

/** El motor tarda un momento: mientras tanto el cuaderno ya está en la semana nueva, parado en el lunes. */
async function andar(tarea) {
  decir(''); ritmo.empezar(); correr(true); await dibujarPlan(); $('.dia').classList.add('hoy');
  try { await tarea(); } catch (error) { correr(false); throw error; }
}

// Botones -------------------------------------------------------------------------------------------------------------------------

async function abrirCaso(clave) {
  s.caso = clave; dialogo.close(); sacar(); document.body.classList.remove('decidiendo'); $('#cargando').hidden = false;
  await enviar('caso', { clave }); await dibujarPlan(); correr(false);
  $('#cargando').hidden = true;
}

const ACCIONES = {
  avanzar: () => andar(async () => mostrarSemana(await jugarSemana(s.hoy), 0)),
  hastaQuePaseAlgo: () => andar(hastaQuePaseAlgo),
  contestar: async (clave) => mostrarFreno(await contestar(s.freno, clave)),
  verTorneo: (i) => poner(planilla(s.semana.torneos[Number(i)]) + '<button class="sacar" data-a="sacar">Guardar</button>'),
  sacar,
  casos() { $('#lista-de-casos').innerHTML = CASOS.map((c) => `<button class="caso" data-a="caso:${c.clave}" aria-current="${c.clave === s.caso}"><b>${limpio(c.nombre)}</b><small>${limpio(c.texto)}</small></button>`).join(''); dialogo.showModal(); },
  caso: abrirCaso,
  cerrar: () => dialogo.close(),
};
/** Los que funcionan mientras corre el recorrido. */
const AL_VUELO = {
  verTodo: () => ritmo.saltear(),
  ritmo: (_, boton) => { ritmo.rapido = !ritmo.rapido; boton.setAttribute('aria-pressed', ritmo.rapido); },
};

document.addEventListener('click', async (e) => {
  const boton = e.target.closest('[data-a]');
  const [accion, ...resto] = boton?.dataset.a.split(':') ?? [];
  if (AL_VUELO[accion]) return AL_VUELO[accion](resto.join(':'), boton);
  if (!boton && ocupado) return ritmo.adelantar();
  if (!boton || ocupado) return;
  ocupado = true;
  try { await ACCIONES[accion](resto.join(':')); } catch (error) { $('#cargando').hidden = true; decir(error.message, true); } finally { ocupado = false; }
});

try { await iniciar(); await abrirCaso(new URLSearchParams(location.search).get('caso') ?? s.caso); } catch (error) { $('#cargando').textContent = error.message; }
