// Cómo quiere jugar sus partidos: vale para todas las vidas y el motor no lo guarda, así que queda en el navegador y se le dice antes de cada semana de jugador.

const DONDE = 'una-vida-de-mesa:partidos';
/** Las formas, de la que menos pide a la que más. `simulado` es la de entrada: el partido lo juega el motor. */
export const FORMAS = ['simulado', 'mirar', 'hastaLoImportante', 'todo'];
/** Con cuánto detalle decide cada golpe (los del motor); solo cuenta en las formas en que decide golpes. */
export const DETALLES = ['simple', 'intermedio', 'tactico'];
export const eligeGolpes = (forma) => ['hastaLoImportante', 'todo'].includes(forma);
export const CUALES = [{ clave: 'importantes', nombre: 'Los importantes' }, { clave: 'todos', nombre: 'Todos' }];
const SIGUIENTE = [null, ...FORMAS]; // tocando un tipo de partido se pasa por todas; `null`: como los demás

/** @returns {{ forma: string, cuales: string, detalle: string, porTipo: Object<string, string> }} `porTipo`: la forma propia de un tipo de partido, si la tiene */
export function leerPartidos() {
  let guardado = {}; try { guardado = JSON.parse(localStorage.getItem(DONDE)) ?? {}; } catch { /* sin guardado, se simulan */ }
  const forma = FORMAS.includes(guardado.forma) ? guardado.forma : 'simulado'; const cuales = CUALES.some((c) => c.clave === guardado.cuales) ? guardado.cuales : 'importantes';
  const detalle = DETALLES.includes(guardado.detalle) ? guardado.detalle : 'tactico';
  return { forma, cuales, detalle, porTipo: Object.fromEntries(Object.entries(guardado.porTipo ?? {}).filter(([, f]) => FORMAS.includes(f))) };
}
export function guardarPartidos(cambios) { try { localStorage.setItem(DONDE, JSON.stringify({ ...leerPartidos(), ...cambios })); } catch { /* sin lugar donde guardarlo, se simulan */ } }

/** Lo que se tocó en Ajustes: `forma.<forma>`, `cuales.<cuales>`, `detalle.<detalle>` o `tipo.<tipo>`, que pasa a la forma que sigue. */
export function elegirPartidos(cual) {
  const [que, valor] = cual.split('.'); if (que !== 'tipo') { guardarPartidos({ [que]: valor }); return; }
  const { porTipo } = leerPartidos(); const nueva = SIGUIENTE[(SIGUIENTE.indexOf(porTipo[valor] ?? null) + 1) % SIGUIENTE.length];
  if (nueva) porTipo[valor] = nueva; else delete porTipo[valor];
  guardarPartidos({ porTipo });
}

/** Los ajustes del motor para una semana de jugador. `tipos`: las claves de los tipos de partido. */
export function ajustesDePartidos({ forma, cuales, detalle, porTipo }, tipos) {
  if ([forma, ...Object.values(porTipo)].every((f) => f === 'simulado')) return { partidosEnVivo: 'ninguno' };
  return {
    partidosEnVivo: cuales, intervencion: forma, detalle, doblesEnVivo: false, // los dobles, cuando la pantalla muestre a los cuatro
    porTipoDePartido: Object.fromEntries(tipos.map((tipo) => [tipo, porTipo[tipo] ? { intervencion: porTipo[tipo] } : null])),
  };
}
