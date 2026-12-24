// El juego en una sola página: el motor arranca una vez y las pantallas se cambian adentro. Cómo se suma una pantalla está en LEEME.md.
import { crearVidas } from '../comun/vidas/vidas.js';
import { pantalla as crear } from '../crear-01/pantalla.js';
import { pantalla as cuaderno } from '../cuaderno-02/pantalla.js';
import { pantalla as habitacion } from '../habitacion-01/pantalla.js';
import { pantalla as portada } from '../portada-01/pantalla.js';
import { pantalla as laptop } from '../torneos-01/pantalla.js';

const PANTALLAS = { portada, crear, habitacion, cuaderno, laptop };
const vidas = crearVidas(new URL('./trabajador.js', import.meta.url));
let puesta = null; // { clave, datos, salida, alVolver }: la que se ve, cómo se apaga lo suyo y qué hace con el botón de volver
let yendo = false;

// Las hojas de estilo de todas quedan bajadas desde el principio y solo valen las de la que se ve.
const hojas = new Map(); // por dirección: las que comparten varias pantallas están una sola vez
for (const [clave, p] of Object.entries(PANTALLAS)) for (const { href, media = 'all' } of p.hojas) {
  if (!hojas.has(href.href)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media: 'not all' }); document.head.append(l); hojas.set(href.href, { l, media, de: new Set() }); }
  hojas.get(href.href).de.add(clave);
}
const bajadas = Promise.all([...hojas.values()].map(({ l }) => new Promise((ok, mal) => { l.onload = ok; l.onerror = () => mal(new Error('No se pudo cargar el juego. Revisá la conexión y probá de nuevo.')); })));

const direccion = (clave, datos) => { const p = new URLSearchParams({ ...(clave !== 'portada' && { pantalla: clave }), ...datos }).toString(); return location.pathname + (p && `?${p}`); };
function deLaDireccion() { const { pantalla: clave = 'portada', ...datos } = Object.fromEntries(new URLSearchParams(location.search)); return clave in PANTALLAS ? [clave, datos] : ['portada', {}]; }

async function poner(clave, datos, modelo) {
  puesta?.salida.abort(); const salida = new AbortController(); puesta = { clave, datos, salida };
  for (const { l, media, de } of hojas.values()) l.media = de.has(clave) ? media : 'not all';
  document.body.className = ''; delete document.body.dataset.paso; document.body.innerHTML = PANTALLAS[clave].cuerpo;
  puesta.alVolver = (await PANTALLAS[clave].montar(modelo, { vidas, ir, volver, senal: salida.signal }))?.alVolver;
}

/** Prepara la pantalla con la anterior todavía a la vista y recién ahí las cambia. */
async function mostrar(clave, datos, aviso) {
  const modelo = await PANTALLAS[clave].preparar({ vidas, datos }); if (aviso) modelo.aviso = aviso;
  if (puesta && document.startViewTransition) { const paso = document.startViewTransition(() => poner(clave, datos, modelo)); paso.ready.catch(() => {}); paso.finished.catch(() => {}); await paso.updateCallbackDone; } else await poner(clave, datos, modelo);
  const { signal } = puesta.salida; setTimeout(() => { if (!signal.aborted) for (const otra of PANTALLAS[clave].despues) PANTALLAS[otra].adelantar({ vidas }).catch(() => {}); }, 900);
}

/**
 * Va a otra pantalla.
 * @param {string} clave @param {object} [datos] lo que va en la dirección (`{ vida: 2 }`)
 * @param {{ reemplaza?: boolean, aviso?: { texto: string, bien?: boolean } }} [op] `reemplaza`: volver atrás no pasa por la actual; `aviso`: lo que se dice al llegar
 */
async function ir(clave, datos = {}, { reemplaza = false, aviso } = {}) {
  if (yendo) return; yendo = true; const antes = puesta?.clave; document.body.classList.add('ocupado'); const boton = tocado?.isConnected ? tocado : null; boton?.classList.add('tocado');
  try {
    await mostrar(clave, datos, aviso); history[reemplaza ? 'replaceState' : 'pushState'](reemplaza ? history.state : { desde: antes }, '', direccion(clave, datos));
  } catch (error) {
    if (clave === 'portada') throw error;
    await mostrar('portada', {}, { texto: error.message }); history.replaceState(null, '', direccion('portada', {}));
  } finally { yendo = false; tocado = null; document.body.classList.remove('ocupado'); boton?.classList.remove('tocado'); }
}
/** El botón que se tocó queda apretado hasta que aparece lo que abre. */
let tocado = null; addEventListener('click', ({ target }) => { tocado = target.closest('button'); }, { capture: true });
/** Vuelve a la pantalla de donde se vino, sin sumar pasos al botón de volver del celular. */
async function volver(clave, datos) { await ir(clave, datos, { reemplaza: true }); if (history.state?.desde === clave) { yaVolvio = true; history.back(); } }
let yaVolvio = false;
addEventListener('popstate', async () => {
  if (yaVolvio) { yaVolvio = false; return; } // la pantalla ya está puesta: solo se acomoda el historial
  while (yendo) await new Promise((listo) => { setTimeout(listo, 60); });
  if (puesta?.alVolver?.()) { history.pushState(history.state, '', direccion(puesta.clave, puesta.datos)); return; } // se resolvió adentro: se queda
  const [clave, datos] = deLaDireccion(); ir(clave, datos, { reemplaza: true });
});

try {
  await Promise.all([vidas.iniciar(), bajadas.then(() => { document.querySelector('#arranque').remove(); }), ...['n', 'italic 1em b', '700 1em k'].map((f) => document.fonts.load(f === 'n' ? '1em n' : f))]);
  const [clave, datos] = deLaDireccion(); await ir(clave, datos, { reemplaza: true });
} catch (error) { document.body.innerHTML = '<div id="cargando"></div>'; document.querySelector('#cargando').textContent = error.message; }
