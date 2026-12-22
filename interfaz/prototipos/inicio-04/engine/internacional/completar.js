// Jugadores de la lista liviana (resto del mundo y ligas de Europa) completados como jugadores enteros para jugar
// partido por partido con el motor (WTT y series de las ligas de Europa). El completado se usa solo mientras dura el
// torneo o la serie: los resultados y la fama quedan en el original.

import { ESCALA } from '../../data/atributos.js';
import { crearJugador, llevarANivel } from '../jugador.js';
import { crearPerfilTactico } from '../partido/ia.js';
import { eloDeNivel } from '../ranking.js';

/**
 * El jugador entero de un liviano: uno nuevo con su nivel, su id y su fama (la misma reputación), guardado en
 * completos para no crearlo dos veces en el mismo torneo.
 * @param {object} liviano de la lista liviana
 * @param {object} op { azar, completos: Map<id, jugador> }
 */
export function completarLiviano(liviano, { azar, completos }) {
  const guardado = completos.get(liviano.id);
  if (guardado) return guardado;
  const l = liviano;
  const j = crearJugador({
    azar, edad: l.edad, sexo: l.sexo, nombre: l.nombre, techoMedio: Math.max(l.techo ?? 0, l.nivel + 1.5),
    techoMaximo: ESCALA.techoElite, puedeSerFenomeno: false, precocidad: l.precocidad ?? 0.4,
  });
  llevarANivel(j, l.nivel);
  Object.assign(j, {
    id: l.id, pais: l.pais, dedicacion: 5, esNpc: true, elo: eloDeNivel(l.nivel),
    reputacion: l.reputacion, seguidores: l.seguidores, original: l,
  });
  j.perfilTactico = crearPerfilTactico(j, azar);
  completos.set(l.id, j);
  return j;
}

/** Al terminar, los completados le devuelven al original lo que cambió (los seguidores). */
export function devolverAlOriginal(completos) {
  for (const j of completos.values()) if (j.original) j.original.seguidores = j.seguidores;
}
