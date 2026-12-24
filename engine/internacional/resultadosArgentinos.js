// Lo que saca Argentina en cada torneo continental, edición por edición (v0.113.0): la federación lo usa para saber qué pedirle al
// técnico de cada categoría (loQueEspera de engine/entrenador/seleccionTecnica.js). Se anota siempre, dirija quien dirija.
// Estado en mundo.internacional.resultadosArgentinos: { torneo: { categoria: [{ anio, puntos }] } }, con las últimas ediciones y los puntos
// de medalla por competencia. Valores en data/seleccionTecnica.js.

import { TECNICO } from '../../data/seleccionTecnica.js';

export const MEDALLAS = ['oro', 'plata', 'bronce'];

/** Los puntos de unas medallas (oro 3, plata 2, bronce 1). */
export const puntosDeMedallas = (medallas) => MEDALLAS.reduce((s, m) => s + TECNICO.aprobacion.puntosPorMedalla[m] * medallas[m], 0);

/**
 * Cómo le fue a una categoría argentina en un torneo: las medallas de la llave A y en cuántas competencias estuvo.
 * @returns {{ medallas: { oro, plata, bronce }, competencias: number, puntos: number }|null} null si no jugó ninguna
 */
export function resultadoArgentino(torneo, categoria) {
  const propias = torneo.competencias.filter((c) => c.categoria === categoria && c.argentinos.length > 0);
  if (!propias.length) return null;
  const medallas = Object.fromEntries(MEDALLAS.map((m) => [m, 0]));
  for (const c of propias) {
    for (const a of c.argentinos) if (a.llave === 'A' && a.nivel <= MEDALLAS.length) medallas[MEDALLAS[a.nivel - 1]] += 1;
  }
  return { medallas, competencias: propias.length, puntos: puntosDeMedallas(medallas) };
}

/** Anota lo que sacó cada categoría en un torneo recién jugado. */
export function anotarResultados(resultados, torneo) {
  for (const categoria of new Set(torneo.competencias.map((c) => c.categoria))) {
    const r = resultadoArgentino(torneo, categoria);
    if (!r) continue;
    const ediciones = ((resultados[torneo.clave] ??= {})[categoria] ??= []);
    ediciones.push({ anio: torneo.anio, puntos: r.puntos / r.competencias });
    // Una más de las que se miran: la que se acaba de jugar no cuenta para evaluarse a sí misma.
    if (ediciones.length > TECNICO.aprobacion.ediciones + 1) ediciones.shift();
  }
}
