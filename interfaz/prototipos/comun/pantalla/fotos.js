// Bajar y abrir fotos antes de mostrar una pantalla, para que no aparezca a medio cargar. Se guardan, así que la segunda vez no se espera.
const listas = new Map();

/** @param {Array<URL|string>} rutas @returns {Promise<void>} cuando están todas abiertas; la que falla no frena a la pantalla */
export async function bajarFotos(rutas) {
  await Promise.all(rutas.map((ruta) => { const r = String(ruta); if (!listas.has(r)) { const i = new Image(); i.src = r; listas.set(r, i.decode().catch(() => listas.delete(r)).then(() => i)); } return listas.get(r); }));
}

const DE_UNA_FOTO = /url\("?([^")]+\.(?:webp|png|jpg))"?\)/g;
/** Las fotos que ponen unas hojas de estilo con esta forma de pantalla. @param {Array<{ hoja: CSSStyleSheet, media?: string }>} hojas */
export function fotosDeLasHojas(hojas) {
  const fotos = new Set();
  const mirar = (reglas, href) => { for (const r of reglas) if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) mirar(r.cssRules, href); } else for (const [, ruta] of r.cssText.matchAll(DE_UNA_FOTO)) fotos.add(new URL(ruta, href).href); };
  for (const { hoja, media = 'all' } of hojas) if (matchMedia(media).matches) mirar(hoja.cssRules, hoja.href);
  return [...fotos];
}
/** Todas las letras de las hojas puestas, listas para usar. */
export const bajarLetras = () => Promise.all([...document.fonts].map((letra) => letra.load().catch(() => {})));
