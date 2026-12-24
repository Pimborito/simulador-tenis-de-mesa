// El juego en una sola página: el motor arranca una vez y las pantallas se cambian adentro. Cómo se suma una pantalla está en LEEME.md.
import { crearVidas } from '../comun/vidas/vidas.js';
import { pantalla as crear } from '../crear-01/pantalla.js';
import { pantalla as habitacion } from '../habitacion-01/pantalla.js';
import { pantalla as portada } from '../portada-01/pantalla.js';

const PANTALLAS = { portada, crear, habitacion };
const vidas = crearVidas(new URL('./trabajador.js', import.meta.url));
let puesta = null; // { clave, salida }: la que se ve y cómo se apaga lo suyo
let yendo = false;

// Las hojas de estilo de todas quedan bajadas desde el principio y solo valen las de la que se ve.
const hojas = Object.entries(PANTALLAS).flatMap(([clave, p]) => p.hojas.map((href) => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media: 'not all' }); l.dataset.de = clave; document.head.append(l); return l; }));
const bajadas = Promise.all(hojas.map((l) => new Promise((ok, mal) => { l.onload = ok; l.onerror = () => mal(new Error('No se pudo cargar el juego. Revisá la conexión y probá de nuevo.')); })));

const direccion = (clave, datos) => { const p = new URLSearchParams({ ...(clave !== 'portada' && { pantalla: clave }), ...datos }).toString(); return location.pathname + (p && `?${p}`); };
function deLaDireccion() { const { pantalla: clave = 'portada', ...datos } = Object.fromEntries(new URLSearchParams(location.search)); return clave in PANTALLAS ? [clave, datos] : ['portada', {}]; }

async function poner(clave, modelo) {
  puesta?.salida.abort(); const salida = new AbortController(); puesta = { clave, salida };
  for (const l of hojas) l.media = l.dataset.de === clave ? 'all' : 'not all';
  document.body.className = ''; delete document.body.dataset.paso; document.body.innerHTML = PANTALLAS[clave].cuerpo;
  await PANTALLAS[clave].montar(modelo, { vidas, ir, senal: salida.signal });
}

/** Prepara la pantalla con la anterior todavía a la vista y recién ahí las cambia. */
async function mostrar(clave, datos, aviso) {
  const modelo = await PANTALLAS[clave].preparar({ vidas, datos }); if (aviso) modelo.aviso = aviso;
  if (puesta && document.startViewTransition) { const paso = document.startViewTransition(() => poner(clave, modelo)); paso.ready.catch(() => {}); paso.finished.catch(() => {}); await paso.updateCallbackDone; } else await poner(clave, modelo);
  const { signal } = puesta.salida; setTimeout(() => { if (!signal.aborted) for (const otra of PANTALLAS[clave].despues) PANTALLAS[otra].adelantar({ vidas }).catch(() => {}); }, 900);
}

/**
 * Va a otra pantalla.
 * @param {string} clave @param {object} [datos] lo que va en la dirección (`{ vida: 2 }`)
 * @param {{ reemplaza?: boolean, aviso?: { texto: string, bien?: boolean } }} [op] `reemplaza`: volver atrás no pasa por la actual; `aviso`: lo que se dice al llegar
 */
async function ir(clave, datos = {}, { reemplaza = false, aviso } = {}) {
  if (yendo) return; yendo = true; document.body.classList.add('ocupado'); const boton = tocado?.isConnected ? tocado : null; boton?.classList.add('tocado');
  try {
    await mostrar(clave, datos, aviso); history[reemplaza ? 'replaceState' : 'pushState'](null, '', direccion(clave, datos));
  } catch (error) {
    if (clave === 'portada') throw error;
    await mostrar('portada', {}, { texto: error.message }); history.replaceState(null, '', direccion('portada', {}));
  } finally { yendo = false; tocado = null; document.body.classList.remove('ocupado'); boton?.classList.remove('tocado'); }
}
/** El botón que se tocó queda apretado hasta que aparece lo que abre. */
let tocado = null; addEventListener('click', ({ target }) => { tocado = target.closest('button'); }, { capture: true });
addEventListener('popstate', async () => { while (yendo) await new Promise((listo) => { setTimeout(listo, 60); }); const [clave, datos] = deLaDireccion(); ir(clave, datos, { reemplaza: true }); });

try {
  await Promise.all([vidas.iniciar(), bajadas, ...['n', 'italic 1em b', '700 1em k'].map((f) => document.fonts.load(f === 'n' ? '1em n' : f))]);
  const [clave, datos] = deLaDireccion(); await ir(clave, datos, { reemplaza: true });
} catch (error) { document.body.innerHTML = '<div id="cargando"></div>'; document.querySelector('#cargando').textContent = error.message; }
