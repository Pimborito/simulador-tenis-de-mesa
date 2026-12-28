// Cómo se dibuja un alumno (v0.156.0), igual en el plantel y en su ficha: su aspecto, la mano con que juega y su estilo.

import { aspectoDelAlumno } from '../../engine/carrera/aspecto.js';
import { manoDe } from '../../engine/partido/mesa.js';

export const comoSeVeElAlumno = (partida, alumno) => ({ aspecto: aspectoDelAlumno(alumno, partida.semilla), mano: manoDe(alumno), estilo: alumno.estilo });
