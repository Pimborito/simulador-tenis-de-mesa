// Bajar fotos antes de mostrar una pantalla, para que no aparezca a medio cargar. Se guardan, así que la segunda vez no se espera.
const listas = new Map();

/** @param {Array<URL|string>} rutas @returns {Promise<void>} cuando están todas; la que falla no frena a la pantalla */
export async function bajarFotos(rutas) {
  await Promise.all(rutas.map((ruta) => { const r = String(ruta); if (!listas.has(r)) { const i = new Image(); i.src = r; listas.set(r, i.decode().catch(() => listas.delete(r)).then(() => i)); } return listas.get(r); }));
}
