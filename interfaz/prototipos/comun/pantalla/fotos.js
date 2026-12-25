// Bajar y abrir fotos antes de mostrar una pantalla, para que no aparezca a medio cargar.
const TOPE = 100e6; // cuánto pueden ocupar las que quedan abiertas: con más, el celular las cierra y las vuelve a abrir todo el tiempo y se traba
const abiertas = new Map(); // por dirección, la última que se usó al final
const peso = (i) => i.naturalWidth * i.naturalHeight * 4;

function soltarLasViejas() {
  let total = [...abiertas.values()].reduce((suma, i) => suma + peso(i), 0);
  for (const [ruta, i] of abiertas) { if (total <= TOPE) return; total -= peso(i); abiertas.delete(ruta); }
}
/** @param {Array<URL|string>} rutas @returns {Promise<void>} cuando están todas abiertas; la que falla no frena a la pantalla */
export async function bajarFotos(rutas) {
  await Promise.all([...new Set(rutas.map(String))].map(async (r) => {
    const i = abiertas.get(r) ?? Object.assign(new Image(), { src: r }); abiertas.delete(r); abiertas.set(r, i);
    try { await i.decode(); } catch { if (abiertas.get(r) === i) abiertas.delete(r); }
  }));
  soltarLasViejas();
}
/** Lo mismo de a una y en los ratos libres, para lo que se adelanta con otra pantalla a la vista. */
export async function adelantarFotos(rutas, senal) { for (const r of rutas) { await unRatoLibre(); if (senal?.aborted) return; await bajarFotos([r]); } }
export const unRatoLibre = () => new Promise((listo) => { (globalThis.requestIdleCallback ?? setTimeout)(listo); });

const DE_UNA_FOTO = /url\("?([^")]+\.(?:webp|png|jpg))"?\)/g;
/**
 * Las fotos que ponen unas hojas de estilo con esta forma de pantalla: si una regla del celular cambia la de la PC, solo la del celular.
 * @param {Array<{ hoja: CSSStyleSheet, media?: string }>} hojas @param {(selector: string) => boolean} [sirve] para dejar afuera las de algunas reglas
 */
export function fotosDeLasHojas(hojas, sirve = () => true) {
  const puestas = new Map(); // por regla y propiedad: queda la última
  const mirar = (reglas, href) => {
    for (const r of reglas) {
      if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) mirar(r.cssRules, href); continue; }
      if (!(r instanceof CSSStyleRule) || !sirve(r.selectorText)) continue;
      for (const que of r.style) puestas.set(`${r.selectorText} ${que}`, [...r.style.getPropertyValue(que).matchAll(DE_UNA_FOTO)].map(([, ruta]) => new URL(ruta, href).href));
    }
  };
  for (const { hoja, media = 'all' } of hojas) if (matchMedia(media).matches) mirar(hoja.cssRules, hoja.href);
  return [...new Set([...puestas.values()].flat())];
}
/** Todas las letras de las hojas puestas, listas para usar. */
export const bajarLetras = () => Promise.all([...document.fonts].map((letra) => letra.load().catch(() => {})));
