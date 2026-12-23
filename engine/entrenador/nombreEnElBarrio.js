// Cuánto pesa en una zona el nombre que se hizo el entrenador con su escuelita (v0.102.0; ver escuelita.js): entero en el barrio de la escuelita y menos cuanto más
// lejos. Lo leen el reclutamiento (scouting.js) y los socios del club propio (engine/club/socios.js).

import { ESCUELITA } from '../../data/escuelita.js';
import { distanciaKm } from '../../data/geografia.js';

/** De 0 (sin escuelita) a 1. */
export function nombreEnElBarrio({ escuelita }, zona) {
  return escuelita ? (escuelita.renombre / 100) / (1 + distanciaKm(escuelita.zona, zona) / ESCUELITA.cerca.escalaKm) : 0;
}
