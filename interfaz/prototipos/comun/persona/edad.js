// Cómo cambia la persona con los años (decidido por Román, 26/12/2026): a qué edad pasa de una figura a otra, cuándo salen las canas y qué parte de la foto se muestra de cada una.

const ETAPAS = [['chico', 12], ['joven', 24], ['adulto', 49], ['mayor', Infinity]]; // hasta qué edad es cada una
export const etapaDe = (edad) => (edad === undefined || edad === null ? 'joven' : ETAPAS.find(([, hasta]) => edad <= hasta)[0]);

const CANAS = { desde: 45, todas: 60, primeras: 0.22 };
/** Cuánto del pelo es canoso, de 0 a 1. El color elegido no cambia: se mezcla al pintar. */
export function canasDe(edad = 0) { return edad < CANAS.desde ? 0 : Math.min(1, CANAS.primeras + (1 - CANAS.primeras) * ((edad - CANAS.desde) / (CANAS.todas - CANAS.desde))); }

/** Cuánto se agranda o se achica el cuerpo de cada una (como en `crear-01/taller/formas.py`) y con cuánto aire se lo muestra entero, para que todas ocupen lo mismo. */
const CUERPOS = { chico: { alto: 0.74, ancho: 0.8, foto: 0.86 }, joven: { alto: 1, ancho: 1, foto: 1 }, adulto: { alto: 1.13, ancho: 1.04, foto: 1.1 }, mayor: { alto: 1.07, ancho: 1.05, foto: 1.05 } };
const PISO = 1435; const MEDIO = 500; // dónde apoya los pies y dónde está el medio, sobre 1000 × 1500
const ENCUADRES = { entero: [90, 90, 820, 1390], busto: [140, 36, 720, 884], cara: [190, 45, 620, 830] };

/** Lo que mide y dónde va algo pegado a la cabeza, que en cada edad es más chica y está a otra altura. `mapa`: [cuánto se achica, cuánto se corre en x, cuánto en y]. */
export const conLaCabeza = (mapa, [x, y, w, h]) => (mapa ? [x * mapa[0] + mapa[1], y * mapa[0] + mapa[2], w * mapa[0], h * mapa[0]] : [x, y, w, h]);

/** Qué parte de la foto se muestra: x, y, ancho y alto sobre 1000 × 1500, y el tamaño con que sale, siempre el mismo. */
export function encuadreDe(cual, etapa, mapa) {
  const [x, y, w, h] = ENCUADRES[cual]; if (cual !== 'entero') return { ver: conLaCabeza(mapa, [x, y, w, h]), sale: [w, h] };
  const k = CUERPOS[etapa].foto; return { ver: [MEDIO - (MEDIO - x) * k, PISO - (PISO - y) * k, w * k, h * k], sale: [w, h] };
}

/** Dónde cae un lugar del cuerpo entero en cada edad, de 0 a 1 sobre la foto que se muestra: `punto` va medido sobre el joven. */
export function enElCuerpo(edad, [x, y]) {
  const { alto, ancho, foto } = CUERPOS[etapaDe(edad)]; const [ax, ay, w, h] = ENCUADRES.entero; const medio = (MEDIO - ax) / w; const piso = (PISO - ay) / h;
  return [medio + ((x - medio) * ancho) / foto, piso + ((y - piso) * alto) / foto];
}
