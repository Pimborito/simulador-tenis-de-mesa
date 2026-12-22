// Lo que comparten las revisiones: un mundo con el jugador del usuario y la lectura de los argumentos.

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, clubDe } from '../../engine/mundo.js';
import { crearJugador } from '../../engine/jugador.js';
import { simularSemana, plantillaTipica } from '../../engine/semana.js';
import { contextoDeEntrenamientoDelUsuario, plantillaDeMirandela } from '../../engine/internacional/mirandela.js';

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

/**
 * La semana de entrenamiento del usuario, antes de avanzar el mundo (en el juego la arma la interfaz): en Mirandela,
 * la que propone el centro; si no, una típica en su club. Cierra su semana (carga, cansancio, lesiones), así que sin
 * ella el cansancio de los partidos se le acumula y una lesión no se cura.
 */
export function semanaDelUsuario(mundo, usuario, azar) {
  const enMirandela = contextoDeEntrenamientoDelUsuario(mundo, usuario);
  if (enMirandela) {
    const plantilla = plantillaDeMirandela({ edad: usuario.edad, estilo: usuario.estilo, hobby: usuario.hobbyFavorito, concentracion: enMirandela.concentracion, azar });
    simularSemana(usuario, plantilla, { azar, profe: enMirandela.profe, nivelSparring: enMirandela.nivelSparring });
    return;
  }
  const club = clubDe(mundo, usuario);
  simularSemana(usuario, plantillaTipica({ edad: usuario.edad, dedicacion: 5, estilo: usuario.estilo, azar }), { azar, club, profe: club.profes[0], nivelSparring: 70 });
}
