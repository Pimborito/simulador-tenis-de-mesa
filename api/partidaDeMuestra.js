// Una partida de muestra ya en la etapa entrenador, de ayudante (v0.46; en la API desde v0.49): sirve para probar y para que
// la interfaz vea pantallas del entrenador sin jugar años. Se usa con `crearJuego({ partida: partidaDeMuestra() })`.

import { crearPartida, retirarse } from '../engine/carrera/partida.js';
import { iniciarComoAyudante } from '../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../engine/entrenador/semanaDelEntrenador.js';

/**
 * @param {number} [semilla]
 * @param {number} [semanasMas] semanas que se juegan de más para estar más adelante en el año
 */
export function partidaDeMuestra(semilla = 5, semanasMas = 0) {
  const partida = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  retirarse(partida);
  iniciarComoAyudante(partida, partida.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(partida, {}); // la primera semana deja a los alumnos asignados y con sus pedidos
  for (let i = 0; i < semanasMas; i++) jugarSemanaEntrenador(partida, {});
  return partida;
}
