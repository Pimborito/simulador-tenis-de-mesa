// Elegir un golpe y un lado, en cualquier orden: con los dos ya elegidos sale solo, sin confirmar.

import { riesgoDe } from './llegada.js';
import { NOMBRES } from './textos.js';

/** Lo que el jugador se da cuenta de un golpe con la pelota que le llega, según las pistas que le da su lectura: `espera`, `mal`, `bien` o null. */
function pistaDe({ condicion, previsible }, pistas) {
  if (pistas.previsible && previsible) return 'espera';
  if (pistas.mal && condicion === 'mala') return 'mal';
  if (pistas.bien && condicion === 'buena') return 'bien';
  return null;
}

/** Todos los golpes que el motor deja hacer con esa pelota y los tres lados, con lo que se ve de cada uno. */
export function loQueSeOfrece({ elecciones: { golpes, zonas }, situacion }, pistas) {
  const recibido = situacion.puntoEnCurso.at(-1); // la pelota que llega; en el saque no hay
  const mayor = Math.max(...zonas.map((z) => z.descubierto ?? 0)); const hayHueco = pistas.hueco && zonas.filter((z) => z.descubierto === mayor).length === 1; // con el rival en el medio no hay
  return {
    golpes: golpes.map((g) => ({ clave: g.clave, nombre: NOMBRES[g.clave] ?? g.nombre, riesgo: situacion.posicion ? riesgoDe(g, recibido, situacion.posicion) : 0, pista: pistaDe(g, pistas) })),
    zonas: zonas.map((z) => ({ clave: z.clave, abierta: hayHueco && z.descubierto === mayor })),
  };
}

/** @param {() => void} alCambiar @returns {{ elegido: { tipo: string|null, zona: string|null }, golpe, zona, listo: Promise<{ tipo, zona }> }} */
export function crearEleccion(alCambiar) {
  const elegido = { tipo: null, zona: null }; let avisar; let cerrado = false; const listo = new Promise((si) => { avisar = si; });
  const poner = (que) => (valor) => {
    if (cerrado) return; elegido[que] = elegido[que] === valor ? null : valor; alCambiar();
    if (elegido.tipo && elegido.zona) { cerrado = true; setTimeout(() => avisar({ ...elegido }), 260); }
  };
  return { elegido, golpe: poner('tipo'), zona: poner('zona'), listo };
}
