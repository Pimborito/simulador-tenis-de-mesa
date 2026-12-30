// Cómo se dibuja un jugador que no es el usuario (v0.156.0), igual en el plantel, en la ficha y en un partido en vivo: su aspecto, la mano con que juega y su estilo.

import { aspectoDeUnJugador } from '../../engine/carrera/aspecto.js';
import { manoDe } from '../../engine/partido/mesa.js';

export const comoSeVeUnJugador = (partida, jugador) => ({ aspecto: aspectoDeUnJugador(jugador, partida.semilla), mano: manoDe(jugador), estilo: jugador.estilo });
