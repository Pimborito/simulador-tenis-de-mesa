// Rivales fijos del usuario (v0.25): cada partido de singles suyo queda anotado contra quién fue (jugador.cruces). Los
// rivales fijos son los que más veces se cruzó y con quienes está parejo; reaparecen solos porque siguen jugando el
// mismo circuito, y más adelante, de entrenadores. Solo el jugador del usuario tiene cruces.

import { RIVALES } from '../../data/carrera.js';

/** Anota un partido de singles para quien lleva la cuenta de sus cruces (el usuario). */
export function registrarCruce(jugadorA, jugadorB, resultado) {
  for (const [lado, j, rival] of [[0, jugadorA, jugadorB], [1, jugadorB, jugadorA]]) {
    if (!j.cruces) continue;
    const c = (j.cruces[rival.id] ??= { nombre: rival.nombre, partidos: 0, ganados: 0, ajustados: 0 });
    c.partidos += 1;
    if (resultado.ganador === lado) c.ganados += 1;
    if (resultado.ajustado) c.ajustados += 1;
  }
}

/**
 * Los rivales fijos: al menos RIVALES.partidosMinimos cruces, con la parte ganada entre RIVALES.ganadosEntre; los de
 * más cruces primero.
 * @returns {Array<{ id, nombre, partidos, ganados, ajustados }>}
 */
export function rivalesFijos(jugador) {
  const [desde, hasta] = RIVALES.ganadosEntre;
  return Object.entries(jugador.cruces ?? {})
    .map(([id, c]) => ({ id, ...c }))
    .filter((c) => c.partidos >= RIVALES.partidosMinimos && c.ganados / c.partidos >= desde && c.ganados / c.partidos <= hasta)
    .sort((a, b) => b.partidos - a.partidos || b.ajustados - a.ajustados)
    .slice(0, RIVALES.cuantos);
}
