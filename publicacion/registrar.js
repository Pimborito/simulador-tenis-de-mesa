// Pone en marcha `guardia.js` y le pide que guarde lo que esta página ya bajó (y el juego entero, en la página del juego). Lo agrega armar.mjs a cada
// página publicada; en los archivos sueltos no está, así que trabajando en el repo no se guarda nada.
const todo = Boolean(document.querySelector('script[data-guardar-todo]'));
const cuandoCargo = document.readyState === 'complete' ? Promise.resolve() : new Promise((listo) => { addEventListener('load', listo, { once: true }); });

if ('serviceWorker' in navigator) {
  try {
    await navigator.serviceWorker.register(new URL('./guardia.js', import.meta.url), { updateViaCache: 'none' });
    await cuandoCargo;
    const { active } = await navigator.serviceWorker.ready;
    active.postMessage({ direcciones: [location.href, ...performance.getEntriesByType('resource').map((r) => r.name)], todo });
  } catch { /* sin guardar también se juega: solo hace falta internet */ }
}
