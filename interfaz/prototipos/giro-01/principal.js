// Prueba del giro: de armar la semana (el cuaderno aprobado, tal cual) al cuaderno abierto en dos páginas, y de ahí al balance. Solo en PC.
import { cuaderno } from '../cuaderno-01/cuaderno.js';
import { esperarLaminas } from '../cuaderno-01/dibujos.js';
import { tarjeta } from '../cuaderno-01/nota.js';
import { casillasDistintas } from '../cuaderno-01/semana.js';
import { enviar, iniciar, ver } from '../cuaderno-01/servicio.js';
import { escudoDe } from '../comun/escudo.js';
import { barras, cierre, dias, mejoras } from './contenido.js';
import { hojaQueGira } from '../comun/libro/hoja.js';

const DURA = 1250; // milisegundos de cada giro
const $ = (que) => document.querySelector(que);
const mesa = $('#mesa'); const prueba = $('#prueba'); const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const s = { paso: 'semana', lento: false, madera: false }; let datos; let abierto; let girando = false;

const imagen = (nombre) => `<img src="../comun/libro/imagenes/${nombre}.webp" alt="">`;
const lado = (cual, dentro) => `<div class="lado ${cual}">${dentro}</div>`;
const pagina = (cual, html) => `<div class="papel ${cual}">${imagen('hoja-suelta')}</div><div class="escrito ${cual}">${html}</div>`;

async function traer() {
  await enviar('caso', { clave: 'propia' });
  const [inicio, plan, propuesta, ficha, { estado }] = await Promise.all([ver('inicioJugador'), ver('plantilla'), ver('planDelProfe'), ver('fichaJugador'), enviar('estado')]);
  datos = { inicio, plan, dias: plan.dias, propuesta, escudo: escudoDe(estado.persona.clubId, inicio.club), atributos: ficha.grupos.flatMap((g) => g.atributos).slice(0, 12), elegida: 1, propios: null, distintas: new Set() };
}

function semana() {
  mesa.innerHTML = cuaderno(datos) + tarjeta({ ...datos, distintas: new Set(casillasDistintas(datos.propuesta.dias, datos.plan.dias)) });
  abierto?.remove(); abierto = null; s.paso = 'semana'; botones();
}

const TEXTOS = { semana: 'Avanzar semana', avance: 'Ver el balance', balance: 'Repetir' };
function botones() {
  prueba.innerHTML = `<button class="goldbtn" data-a="seguir">${TEXTOS[s.paso]}</button><button data-a="lento" aria-pressed="${s.lento}">Más lento</button><button data-a="madera" aria-pressed="${s.madera}">Sin tapa a la izquierda</button>`;
  document.body.classList.toggle('sin-tapa', s.madera); prueba.hidden = false;
}

/** Hace girar una hoja y llama a `acompanar(avance)` en cada cuadro. */
function girar(hoja, acompanar) {
  const dura = DURA * (s.lento ? 3 : 1); if (quieto) { hoja.poner(1); acompanar(1); return Promise.resolve(); }
  const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  return new Promise((listo) => {
    let inicio; const cuadro = (ahora) => {
      inicio ??= ahora; const t = Math.min(1, (ahora - inicio) / dura); const p = suave(t); hoja.poner(p); acompanar(p, t);
      abierto.style.setProperty('--levantada', Math.sin(Math.PI * p)); abierto.style.setProperty('--cae', Math.max(0, p * 2 - 1) * Math.sin(Math.PI * p));
      if (t < 1) requestAnimationFrame(cuadro); else listo();
    }; requestAnimationFrame(cuadro);
  });
}

/** El cuaderno en capas, justo encima del aprobado: por eso el cambio de uno a otro no se ve. */
function abrir() {
  const libreta = $('.cuaderno'); const { x, y, width, height } = libreta.getBoundingClientRect();
  abierto = document.createElement('section'); abierto.className = 'abierto'; abierto.setAttribute('aria-label', 'La semana');
  abierto.style.cssText = `left:${x}px;top:${y}px;--ancho:${width}px;--alto:${height}px`;
  abierto.innerHTML = `${lado('izquierda forro', imagen('tapa'))}${lado('derecha', imagen('hojas'))}<div class="escrito derecha" id="abajo">${barras(datos)}</div><i class="sombra derecha"></i><i class="sombra izquierda"></i><div class="giro"></div>${lado('izquierda anillos', imagen('anillos'))}${lado('derecha anillos', imagen('anillos'))}`;
  const { width: w } = libreta.querySelector('.hoja').getBoundingClientRect(); abierto.style.setProperty('--hoja-ancho', `${w}px`);
  const deArmar = `<div class="papel derecha">${imagen('hoja-suelta')}</div><div class="dibujado"></div><div class="escudo">${imagen('escudo')}</div><div class="copia cuaderno">${libreta.querySelector('.hoja').outerHTML}</div>`;
  const hoja = hojaQueGira({ frente: deArmar, dorso: pagina('izquierda', dias(datos)) });
  abierto.querySelector('.giro').append(hoja.pieza); document.body.append(abierto); return { hoja, libreta, desde: x };
}

/** Terminado el giro, la hoja en tiras se cambia por una entera. */
function apoyar(hoja, html) { const q = document.createElement('div'); q.className = 'quieta'; q.innerHTML = html; hoja.pieza.replaceWith(q); }

async function avanzar() {
  const { hoja, libreta, desde } = abrir(); const hasta = innerWidth / 2 - desde; const nota = $('.tarjeta');
  await Promise.all([...abierto.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  libreta.classList.add('se-va'); nota.classList.add('se-va'); abierto.classList.add('se-ve');
  const izquierda = pagina('izquierda', dias(datos));
  await girar(hoja, (p, t = 1) => { const c = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; abierto.style.transform = `translateX(${hasta * c}px)`; });
  apoyar(hoja, izquierda); s.paso = 'avance';
}

async function balance() {
  const hoja = hojaQueGira({ frente: pagina('derecha', barras(datos)), dorso: pagina('izquierda', mejoras(datos)) });
  abierto.querySelector('.giro').append(hoja.pieza); $('#abajo').innerHTML = cierre(datos);
  await girar(hoja, () => {}); apoyar(hoja, pagina('izquierda', mejoras(datos))); s.paso = 'balance';
}

const ACCIONES = {
  seguir: () => ({ semana: avanzar, avance: balance, balance: semana })[s.paso](),
  lento: () => { s.lento = !s.lento; }, madera: () => { s.madera = !s.madera; },
};
prueba.addEventListener('click', async ({ target }) => {
  const que = target.closest('[data-a]')?.dataset.a; if (!que || girando) return; girando = true; prueba.classList.add('espera');
  try { await ACCIONES[que](); } finally { girando = false; prueba.classList.remove('espera'); botones(); }
});
addEventListener('resize', () => { if (datos && !girando) semana(); });

try { await Promise.all([iniciar(), esperarLaminas()]); await traer(); semana(); } catch (error) { mesa.innerHTML = `<p class="cargando">${error.message}</p>`; }
