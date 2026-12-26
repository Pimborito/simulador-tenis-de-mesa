// Cuánto mejoraron los alumnos desde que llegaron con el entrenador (v0.140.0). Es lo que miran los clubes para ofrecerle ser principal (ofertas.js): no el nivel que tienen, que
// favorece al que está en un club grande.
//
// `entrenador.mejorMejora` (opcional): lo máximo que mejoró un alumno suyo. No se pierde si ese alumno se va.

import { nivelGeneral } from '../jugador.js';

/** Los puntos de nivel que ganó un alumno desde que llegó. */
export const loQueMejoro = (alumno) => (alumno.alumnoDe?.atributosAlLlegar ? nivelGeneral(alumno) - nivelGeneral({ ...alumno, atributos: alumno.alumnoDe.atributosAlLlegar }) : 0);

/** Guarda la mejora más grande que logró con un alumno. */
export function anotarLaMejora(entrenador, alumnos) {
  const mejor = Math.max(0, ...alumnos.map(loQueMejoro));
  if (mejor > (entrenador.mejorMejora ?? 0)) entrenador.mejorMejora = Math.round(mejor * 10) / 10;
}
