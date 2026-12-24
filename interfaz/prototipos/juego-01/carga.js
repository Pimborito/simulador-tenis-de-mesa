// La carga del principio: baja todo lo del juego una vez, con la barra a la vista, para que después nada aparezca por partes.

const A_LA_VEZ = 8;
const DEPOSITO = 'una-vida-de-mesa'; // donde `publicacion/guardia.js` guarda lo publicado en el equipo
const ESPERA_DE_LA_GUARDIA = 5000;
const PARTE_DEL_MOTOR = 0.12; // cuánto de la barra es arrancar el motor

const sinPreguntas = (url) => url.split('?')[0];
/** En la primera visita, espera a que la guardia esté en marcha: así lo que se baja queda guardado y no se baja dos veces. En los archivos sueltos no hay. */
async function esperarLaGuardia() {
  if (!navigator.serviceWorker || navigator.serviceWorker.controller || !document.querySelector('script[src$="registrar.js"]')) return;
  await new Promise((listo) => { navigator.serviceWorker.addEventListener('controllerchange', listo, { once: true }); setTimeout(listo, ESPERA_DE_LA_GUARDIA); });
}
/** Lo que ya quedó guardado en el equipo no hace falta bajarlo. */
async function guardadas() {
  if (!navigator.serviceWorker?.controller || !await caches.has(DEPOSITO)) return new Set();
  return new Set((await (await caches.open(DEPOSITO)).keys()).map(({ url }) => sinPreguntas(url)));
}
async function bajar(ruta) { for (let intento = 1; intento <= 2; intento++) try { const r = await fetch(ruta); if (r.ok) { await r.blob(); return; } } catch { /* se prueba otra vez; si no, la pantalla que la use la vuelve a pedir */ } }

/** Muestra la pantalla de carga cuando su foto y sus letras están: nunca a medias. */
export async function mostrarCarga(lista) { await lista; document.body.classList.add('lista'); }

/** @param {string[]} rutas @param {Promise<void>} motor */
export async function cargarTodo(rutas, motor) {
  const barra = document.querySelector('.barra-de-carga'); await esperarLaGuardia(); const ya = await guardadas(); const faltan = [...new Set(rutas)].filter((r) => !ya.has(sinPreguntas(r))); const total = faltan.length; let hechas = 0; let arranco = false;
  const avanzar = () => { const n = (total ? hechas / total : 1) * (1 - PARTE_DEL_MOTOR) + (arranco ? PARTE_DEL_MOTOR : 0); barra?.style.setProperty('--n', n); barra?.setAttribute('aria-valuenow', Math.round(n * 100)); };
  await Promise.all([motor.then(() => { arranco = true; avanzar(); }), ...Array.from({ length: A_LA_VEZ }, async () => { while (faltan.length) { await bajar(faltan.shift()); hechas++; avanzar(); } })]);
}
