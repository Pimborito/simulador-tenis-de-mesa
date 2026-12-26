// Elegir un golpe y un lado, en cualquier orden: con los dos ya elegidos sale solo, sin confirmar.

import { GOLPES, NOMBRES, riesgoDe } from './textos.js';

const CUANTOS = { saque: 8 }; const LOS_DEMAS = 6; // más que esto no se llega a leer en medio de un punto

/** Los golpes que se muestran: los que mejor le quedan a la pelota, con al menos uno de cada riesgo, en el orden de siempre. */
function losQueSirven({ tipo, elecciones: { golpes } }) {
  const cuantos = CUANTOS[tipo] ?? LOS_DEMAS; if (golpes.length <= cuantos) return golpes;
  const mejores = [...golpes].sort((a, b) => b.afinidad - a.afinidad);
  const unoDeCada = [0, 1, 2].map((r) => mejores.find((g) => riesgoDe(g) === r)).filter(Boolean);
  const elegidos = new Set([...unoDeCada, ...mejores].slice(0, cuantos + unoDeCada.length)); // los repetidos caen solos
  const quedan = new Set([...elegidos].slice(0, cuantos));
  return golpes.filter((g) => quedan.has(g));
}

/** Lo que se dice de cada golpe para esta pelota. Sin haber leído el saque no se sabe si le queda bien. */
function comoLeQueda({ clave, condicion, previsible }, aCiegas) {
  if (previsible) return { tono: 'mal', texto: 'Ya se la espera' };
  if (!aCiegas && condicion === 'mala') return { tono: 'mal', texto: 'Le cuesta a esta pelota' };
  if (!aCiegas && condicion === 'buena') return { tono: 'bien', texto: GOLPES[clave] };
  return { tono: '', texto: GOLPES[clave] };
}

export function loQueSeOfrece(decision, aCiegas = false) {
  const { zonas } = decision.elecciones; const mayor = Math.max(...zonas.map((z) => z.descubierto ?? 0));
  const unaSola = zonas.filter((z) => z.descubierto === mayor).length === 1; // con el rival en el medio no hay un hueco
  return {
    golpes: losQueSirven(decision).map((g) => ({ clave: g.clave, nombre: NOMBRES[g.clave] ?? g.nombre, riesgo: riesgoDe(g), ...comoLeQueda(g, aCiegas) })),
    zonas: zonas.map((z) => ({ clave: z.clave, nombre: z.nombre, abierta: unaSola && z.descubierto === mayor })),
  };
}

/** @param {(elegido: { tipo: string|null, zona: string|null }) => void} alCambiar @returns {{ golpe, zona, listo: Promise<{ tipo, zona }> }} */
export function crearEleccion(alCambiar) {
  const elegido = { tipo: null, zona: null }; let avisar; let cerrado = false; const listo = new Promise((si) => { avisar = si; });
  const poner = (que) => (valor) => {
    if (cerrado) return; elegido[que] = elegido[que] === valor ? null : valor; alCambiar(elegido);
    if (elegido.tipo && elegido.zona) { cerrado = true; setTimeout(() => avisar({ ...elegido }), 180); }
  };
  return { golpe: poner('tipo'), zona: poner('zona'), listo };
}
