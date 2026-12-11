// Lo que comparten las revisiones: un mundo con el jugador del usuario y la lectura de los argumentos.

import { crearAzar } from '../../engine/azar.js';
import { crearMundo } from '../../engine/mundo.js';
import { crearJugador } from '../../engine/jugador.js';

/** El argumento número `i` de la línea de comandos (desde 0), como número, o el valor por defecto. */
export function argumento(i, porDefecto) {
  const valor = process.argv[2 + i];
  return valor === undefined ? porDefecto : Number(valor);
}

/**
 * Un mundo nuevo y un jugador del usuario en el primer club (no es NPC: sus partidos los juega el usuario; en la
 * revisión, el motor con jugarPartidoDe que devuelve null).
 */
export function mundoConUsuario({ semilla, edad, nivel, techo = nivel + 5, sexo = 'm' }) {
  const azar = crearAzar(semilla);
  const mundo = crearMundo({ azar });
  const club = mundo.clubes[0];
  const usuario = crearJugador({ azar, edad, sexo, nivelBase: nivel, techoMedio: techo, clubId: club.id, zona: club.zona });
  usuario.esNpc = false;
  usuario.tmt = { perfil: null };
  return { azar, mundo, usuario };
}

/** Un jugarPartidoDe que cuenta los partidos del usuario y deja que el motor los juegue. */
export function contadorDePartidos(usuario) {
  const contador = {
    partidos: 0,
    jugarPartidoDe: (a, b) => {
      if (a === usuario || b === usuario) contador.partidos += 1;
      return null;
    },
  };
  return contador;
}
