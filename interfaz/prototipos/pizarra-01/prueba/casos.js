// Los casos para probar la pizarra: de ayudante y de principal, armados con las situaciones de las vidas de prueba del motor.

export { NICO } from '../../comun/prueba/nico.js';

const alumnosDe = ({ mundo, entrenador }) => mundo.jugadores.filter((j) => j.profeId === entrenador.profeId);

/** Un alumno con cada cosa que puede tener: una lesión, estrés, el ánimo por el piso y uno volviendo. */
function conProblemas(partida) {
  const [a, b, c, d] = alumnosDe(partida);
  a.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 4, semanasTotales: 6 };
  if (b) { b.estado.estres = 88; b.estado.animo = 20; }
  if (c) c.estado.animo = 12;
  if (d) d.estado.volviendo = { zona: 'codo', semanasRestantes: 3 };
}
/** Meses después: ya se ve cuánto cambió cada uno desde que llegó. */
function conMeses(partida) {
  for (const j of alumnosDe(partida)) { j.alumnoDe = { ...j.alumnoDe, semanas: 40, atributosAlLlegar: Object.fromEntries(Object.entries(j.atributos).map(([k, v], i) => [k, Math.max(1, v - [3, 5, 0, 2, -1][i % 5])])) }; }
}

export const CASOS = [
  { clave: 'ayudante', nombre: 'Ayudante', texto: 'Recién empieza: dos alumnos, y los dos le pidieron algo.', situacion: 'ayudante' },
  { clave: 'principal', nombre: 'Principal', texto: 'Con todo su grupo.', situacion: 'principal' },
  { clave: 'problemas', nombre: 'Con problemas', texto: 'De ayudante: uno lesionado y la otra al límite.', situacion: 'ayudante', preparar: conProblemas },
  { clave: 'principalConProblemas', nombre: 'Principal, con problemas', texto: 'Una lesión, estrés, ánimo bajo y uno volviendo.', situacion: 'principal', preparar: (p) => { conProblemas(p); conMeses(p); } },
  { clave: 'meses', nombre: 'Diez meses después', texto: 'De ayudante: se ve cuánto mejoró cada uno.', situacion: 'ayudante', preparar: conMeses },
  { clave: 'sinAlumnos', nombre: 'Sin alumnos', texto: 'La pizarra vacía.', situacion: 'ayudante', preparar: (p) => { for (const j of alumnosDe(p)) j.profeId = null; } },
];
