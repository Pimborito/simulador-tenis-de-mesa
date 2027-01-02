// El juego en una sola página: el motor arranca una vez y las pantallas se cambian adentro. Cómo se suma una pantalla está en LEEME.md.
import { adelantarFotos, bajarFotos, bajarLetras, fotosDeLasHojas } from '../comun/pantalla/fotos.js';
import { crearMenu, fotosDelMenu } from '../comun/menu/menu.js';
import { crearPanelDePruebas } from '../comun/situaciones/panel.js';
import { casaDe, crearVidas } from '../comun/vidas/vidas.js';
import { pantalla as celular, pantallaDelEntrenador as celularDeEntrenador } from '../celular-01/pantalla.js';
import { pantalla as club } from '../club-01/pantalla.js';
import { pantalla as crear } from '../crear-01/pantalla.js';
import { pantalla as album, pantallaDelEntrenador as albumDeEntrenador } from '../album-01/pantalla.js';
import { pantalla as cuaderno } from '../cuaderno-02/pantalla.js';
import { pantalla as habitacion } from '../habitacion-01/pantalla.js';
import { pantalla as repisa, pantallaDelEntrenador as repisaDeEntrenador } from '../repisa-01/pantalla.js';
import { pantalla as lata, pantallaDelEntrenador as lataDeEntrenador } from '../lata-01/pantalla.js';
import { pantalla as perfil } from '../perfil-01/pantalla.js';
import { pantalla as perfilDeEntrenador } from '../perfil-01/entrenador.js';
import { pantalla as clubDeEntrenador } from '../club-01/entrenador.js';
import { pantalla as portada } from '../portada-01/pantalla.js';
import { pantalla as laptop, pantallaDelEntrenador as laptopDeEntrenador } from '../torneos-01/pantalla.js';
import { pantalla as legado } from '../legado-01/pantalla.js';
import { pantalla as resumen } from '../resumen-01/pantalla.js';
import { pantalla as salon } from '../salon-01/pantalla.js';
import { pantalla as tipo } from '../tipo-01/pantalla.js';
import { pantalla as oficina } from '../oficina-01/pantalla.js';
import { pantalla as pizarra } from '../pizarra-01/pantalla.js';
import { pantalla as planilla } from '../planilla-01/pantalla.js';
import { cargarTodo, mostrarCarga } from './carga.js';

const PANTALLAS = { portada, crear, habitacion, cuaderno, laptop, perfil, club, lata, album, celular, resumen, legado, tipo, oficina, pizarra, planilla, perfilDeEntrenador, lataDeEntrenador, albumDeEntrenador, laptopDeEntrenador, celularDeEntrenador, clubDeEntrenador, salon, repisa, repisaDeEntrenador };
const vidas = crearVidas(new URL('./trabajador.js', import.meta.url)); const DE_UNA_VIDA = (clave) => Boolean(PANTALLAS[clave].etapa); // las que no dicen de qué etapa son, no son de ninguna vida
let puesta = null; // { clave, datos, salida, alVolver }: la que se ve, cómo se apaga lo suyo y qué hace con el botón de volver
let yendo = false;

// Las hojas de estilo de todas quedan bajadas desde el principio y solo valen las de la que se ve.
const hoja = (href, media) => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media }); document.head.append(l); return l; };
const letras = Object.values(PANTALLAS).flatMap((p) => p.letras ?? []).map((href) => hoja(href, 'all')); // siempre puestas: si no, cada pantalla las vuelve a cargar
const hojas = new Map(); // por dirección: las que comparten varias pantallas están una sola vez
for (const [clave, p] of Object.entries(PANTALLAS)) for (const { href, media = 'all' } of p.hojas) {
  if (!hojas.has(href.href)) hojas.set(href.href, { l: hoja(href, 'not all'), media, de: new Set() });
  hojas.get(href.href).de.add(clave);
}
const bajadas = Promise.all([...letras, ...[...hojas.values()].map(({ l }) => l)].map((l) => new Promise((ok, mal) => { l.onload = ok; l.onerror = () => mal(new Error('No se pudo cargar el juego. Revisá la conexión y probá de nuevo.')); })));
/** Las fotos que ponen las hojas de estilo de una pantalla. `sirve`: ver `fotosDeLasHojas`. */
const fotosDeEstilo = (clave, sirve = PANTALLAS[clave].deEstilo) => fotosDeLasHojas([...hojas.values()].filter(({ de }) => de.has(clave)).map(({ l, media }) => ({ hoja: l.sheet, media })), sirve);
/** Todo lo que usan las pantallas. */
const todo = async () => (await Promise.all(Object.entries(PANTALLAS).map(async ([clave, p]) => [...fotosDeEstilo(clave, () => true), ...(await p.fotos?.() ?? [])]))).concat(fotosDelMenu()).flat().map(String);

const direccion = (clave, datos) => { const p = new URLSearchParams({ ...(clave !== 'portada' && { pantalla: clave }), ...datos }).toString(); return location.pathname + (p && `?${p}`); };
function deLaDireccion() { const { pantalla: clave = 'portada', ...datos } = Object.fromEntries(new URLSearchParams(location.search)); return clave in PANTALLAS ? [clave, datos] : ['portada', {}]; }

async function poner(clave, datos, modelo) {
  puesta?.salida.abort(); const salida = new AbortController(); puesta = { clave, datos, salida };
  for (const { l, media, de } of hojas.values()) l.sheet.media.mediaText = de.has(clave) ? media : 'not all'; // en la hoja y no en el `<link>`: tocar el `<link>` puede volver a pedirla y dejar la pantalla un momento sin estilos
  for (const l of document.querySelectorAll('.de-la-carga')) l.remove();
  document.body.className = ''; delete document.body.dataset.paso; document.body.innerHTML = PANTALLAS[clave].cuerpo;
  puesta.alVolver = (await PANTALLAS[clave].montar(modelo, { vidas, ir, volver, senal: salida.signal }))?.alVolver;
}

/** Deja listo lo de las pantallas a las que se suele ir desde esta: de a una, para que no se trabe la que se está usando. */
async function adelantarLasQueSiguen(clave, senal) { for (const otra of PANTALLAS[clave].despues) { if (senal?.aborted) return; await PANTALLAS[otra].adelantar({ vidas }).catch(() => {}); await adelantarFotos(fotosDeEstilo(otra), senal); } }

/**
 * La pantalla que corresponde: `casa` es la de la etapa de la vida, y una de otra etapa (por la dirección o por volver atrás) también lleva ahí.
 * Mientras falte elegir el tipo de entrenador solo se ven esa pantalla y, antes, el resumen de la carrera.
 */
async function queToca(clave, datos) {
  if (clave !== 'casa' && !DE_UNA_VIDA(clave)) return clave;
  const { estado } = await vidas.abrir(Number(datos.vida));
  if (estado.freno?.tipo === 'partidoEnVivo') return 'cuaderno'; // hasta que termine el partido no se puede hacer otra cosa
  const casa = casaDe(estado); const esDeSuEtapa = PANTALLAS[clave]?.etapa === estado.etapa;
  const toca = casa === 'tipo' ? clave === 'tipo' || clave === 'resumen' : clave !== 'tipo';
  return esDeSuEtapa && toca ? clave : casa;
}

/** Prepara la pantalla con la anterior todavía a la vista y recién ahí las cambia. */
async function mostrar(clave, datos, aviso) {
  const [modelo] = await Promise.all([PANTALLAS[clave].preparar({ vidas, datos }), bajarFotos(fotosDeEstilo(clave))]); if (aviso) modelo.aviso = aviso;
  if (puesta && document.startViewTransition) { const paso = document.startViewTransition(() => poner(clave, datos, modelo)); paso.ready.catch(() => {}); paso.finished.catch(() => {}); await paso.updateCallbackDone; } else await poner(clave, datos, modelo);
  const { signal } = puesta.salida; setTimeout(() => { if (!signal.aborted) adelantarLasQueSiguen(clave, signal); }, 900);
}

/**
 * Va a otra pantalla.
 * @param {string} clave @param {object} [datos] lo que va en la dirección (`{ vida: 2 }`)
 * @param {{ reemplaza?: boolean, aviso?: { texto: string, bien?: boolean } }} [op] `reemplaza`: volver atrás no pasa por la actual; `aviso`: lo que se dice al llegar
 */
async function ir(clave, datos = {}, { reemplaza = false, aviso } = {}) {
  if (yendo) return; yendo = true; const antes = puesta?.clave; document.body.classList.add('ocupado'); const boton = tocado?.isConnected ? tocado : null; boton?.classList.add('tocado');
  try {
    const destino = await queToca(clave, datos);
    await mostrar(destino, datos, aviso); history[reemplaza ? 'replaceState' : 'pushState'](reemplaza ? history.state : { desde: antes }, '', direccion(destino, datos));
  } catch (error) {
    if (clave === 'portada') throw error;
    await mostrar('portada', {}, { texto: error.message }); history.replaceState(null, '', direccion('portada', {}));
  } finally { yendo = false; tocado = null; document.body.classList.remove('ocupado'); boton?.classList.remove('tocado'); }
}
/** El botón que se tocó queda apretado hasta que aparece lo que abre. */
let tocado = null; addEventListener('click', ({ target }) => { tocado = target.closest('button'); }, { capture: true });
/** Vuelve a la pantalla de donde se vino, sin sumar pasos al botón de volver del celular. */
async function volver(clave, datos) { await ir(clave, datos, { reemplaza: true }); if (history.state?.desde === puesta.clave) { yaVolvio = true; history.back(); } }
let yaVolvio = false;
const donde = () => ({ clave: puesta.clave, vida: Number(puesta.datos.vida) }); const menu = crearMenu({ vidas, ir, volver, donde }); const pruebas = crearPanelDePruebas({ vidas, ir, donde });
addEventListener('popstate', async () => {
  if (yaVolvio) { yaVolvio = false; return; } // la pantalla ya está puesta: solo se acomoda el historial
  while (yendo) await new Promise((listo) => { setTimeout(listo, 60); });
  const quedarse = () => history.pushState(history.state, '', direccion(puesta.clave, puesta.datos));
  if (pruebas.cerrar() || menu.cerrar() || puesta?.alVolver?.()) { quedarse(); return; } // se resolvió adentro
  const [clave, datos] = deLaDireccion(); if (vidas.sinGuardar && !DE_UNA_VIDA(clave)) { quedarse(); menu.salir(); return; } // sale de la vida: antes pregunta
  ir(clave, datos, { reemplaza: true });
});

// Con algo sin guardar, dejar la app deja una copia de rescate, y cerrar la pestaña pide confirmación.
addEventListener('visibilitychange', () => { if (document.hidden) vidas.rescatar(); });
addEventListener('beforeunload', (e) => { if (vidas.sinGuardar) e.preventDefault(); });

try {
  const motor = vidas.iniciar(); motor.catch(() => {}); const escena = document.querySelector('#escena .foto');
  mostrarCarga(Promise.all([bajarFotos([getComputedStyle(escena).backgroundImage.slice(5, -2)]), document.fonts.load('italic 1em b'), document.fonts.load('700 1em k')]));
  await bajadas; await Promise.all([cargarTodo(await todo(), motor), bajarLetras()]);
  const [clave, datos] = deLaDireccion(); const quedoSinGuardar = DE_UNA_VIDA(clave) && (await vidas.guardada(Number(datos.vida)))?.rescate; const [primera, conQue] = quedoSinGuardar ? ['portada', { retomar: datos.vida }] : [clave, datos];
  await adelantarLasQueSiguen(primera); await ir(primera, conQue, { reemplaza: true });
} catch (error) { document.body.className = ''; document.body.innerHTML = `<p style="margin: 40vh auto; max-width: 20em; padding: 20px; text-align: center; color: #fff3d8; font: 20px/1.4 n, sans-serif">${error.message}</p>`; }
