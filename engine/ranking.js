// Ranking tipo ELO para todos los jugadores del mundo.
// Ganarle a alguien mejor rankeado da más puntos; perder con alguien peor resta más.

const K_NORMAL = 24;
const K_IMPORTANTE = 32;

/** ELO que corresponde a un nivel (el de arranque de un jugador nuevo y el de un rival liviano de afuera). */
export function eloDeNivel(nivel) {
  return Math.round(1000 + (nivel - 30) * 12);
}

export function probabilidadEsperada(eloA, eloB) {
  return 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
}

export function actualizarElo(ganador, perdedor, { importante = false } = {}) {
  const k = importante ? K_IMPORTANTE : K_NORMAL;
  const esperado = probabilidadEsperada(ganador.elo, perdedor.elo);
  const delta = k * (1 - esperado);
  ganador.elo = Math.round(ganador.elo + delta);
  perdedor.elo = Math.round(perdedor.elo - delta);
  return delta;
}

/** Lista ordenada por ELO (los retirados no figuran). */
export function tablaRanking(jugadores, { filtro } = {}) {
  return jugadores
    .filter((j) => !j.retirado && (!filtro || filtro(j)))
    .sort((a, b) => b.elo - a.elo)
    .map((j, i) => ({ posicion: i + 1, id: j.id, nombre: j.nombre, elo: j.elo }));
}
