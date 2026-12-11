// Torneo resumido: una llave de eliminación directa en la que cada partido se define al azar según la diferencia de
// nivel (PROBABILIDAD_POR_DIFERENCIA, medida con el motor de partido). Sirve para todo lo que no se juega punto por
// punto: el circuito de afuera, el Mundial y los Juegos Olímpicos (v0.20).

import { PROBABILIDAD_POR_DIFERENCIA } from '../../data/internacional/rankingMundial.js';
import { interpolar } from '../util.js';

/** Probabilidad de que gane quien tiene nivelA. */
export function probabilidadDeGanar(nivelA, nivelB) {
  const p = interpolar(PROBABILIDAD_POR_DIFERENCIA, Math.abs(nivelA - nivelB));
  return nivelA >= nivelB ? p : 1 - p;
}

/**
 * Juega una llave sembrada: el 1 y el 2 en mitades distintas, y así. Los mejores sembrados pasan sin jugar si el
 * cuadro no está completo.
 * @param {Array<{ id, nivel }>} participantes ordenados por siembra (el primero, el mejor)
 * @returns {{ rondas: Map<id, number>, partidos: Array<{ ganadorId, perdedorId }>, campeonId }}
 *   rondas: hasta dónde llegó cada uno (1 campeón, 2 final, 3 semifinal, 4 cuartos, 5 octavos…)
 */
export function jugarLlaveResumida(participantes, azar) {
  const rondas = new Map();
  const partidos = [];
  if (!participantes.length) return { rondas, partidos, campeonId: null };
  let tamanio = 1;
  while (tamanio < participantes.length) tamanio *= 2;
  let vivos = ordenDeSiembra(tamanio).map((siembra) => participantes[siembra - 1] ?? null);
  let ronda = Math.log2(tamanio) + 1; // la ronda en la que queda quien pierde ahora
  while (vivos.length > 1) {
    const siguientes = [];
    for (let i = 0; i < vivos.length; i += 2) {
      const [a, b] = [vivos[i], vivos[i + 1]];
      if (!a || !b) { siguientes.push(a ?? b); continue; }
      const ganaA = azar.chance(probabilidadDeGanar(a.nivel, b.nivel));
      const [ganador, perdedor] = ganaA ? [a, b] : [b, a];
      rondas.set(perdedor.id, ronda);
      partidos.push({ ganadorId: ganador.id, perdedorId: perdedor.id });
      siguientes.push(ganador);
    }
    vivos = siguientes;
    ronda -= 1;
  }
  rondas.set(vivos[0].id, 1);
  return { rondas, partidos, campeonId: vivos[0].id };
}

/** Siembra de cada lugar de la llave: [1, 4, 2, 3] para 4; así el 1 y el 2 solo se cruzan en la final. */
export function ordenDeSiembra(tamanio) {
  let orden = [1];
  while (orden.length < tamanio) {
    const n = orden.length * 2;
    orden = orden.flatMap((s) => [s, n + 1 - s]);
  }
  return orden;
}
