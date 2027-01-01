// Los casos para probar la pizarra: de ayudante y de principal, armados con las situaciones de las vidas de prueba del motor.

import { abrirEscuelita, apareceUnChico } from '../../../../engine/entrenador/escuelita.js';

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

/** Una escuelita ya abierta, con los chicos y el nombre en el barrio que se quieran; `aparecieron`: cuántos se destacaron, el último todavía esperando. */
const conEscuelita = ({ chicos = 5, renombre = 0, dias = 1, aparecieron = 0 } = {}) => (partida) => {
  const { entrenador, economia } = partida;
  entrenador.prestigio = Math.max(entrenador.prestigio, 30); economia.saldo = Math.max(economia.saldo, 20000000);
  abrirEscuelita(partida, { dias });
  for (let i = 0; i < aparecieron; i += 1) apareceUnChico(partida);
  Object.assign(entrenador.escuelita, { chicos, renombre, pasaron: chicos * 2 });
};

export const CASOS = [
  { clave: 'ayudante', nombre: 'Ayudante', texto: 'Recién empieza: dos alumnos, y los dos le pidieron algo.', situacion: 'ayudante' },
  { clave: 'principal', nombre: 'Principal', texto: 'Con todo su grupo.', situacion: 'principal' },
  { clave: 'problemas', nombre: 'Con problemas', texto: 'De ayudante: uno lesionado y la otra al límite.', situacion: 'ayudante', preparar: conProblemas },
  { clave: 'principalConProblemas', nombre: 'Principal, con problemas', texto: 'Una lesión, estrés, ánimo bajo y uno volviendo.', situacion: 'principal', preparar: (p) => { conProblemas(p); conMeses(p); } },
  { clave: 'meses', nombre: 'Diez meses después', texto: 'De ayudante: se ve cuánto mejoró cada uno.', situacion: 'ayudante', preparar: conMeses },
  { clave: 'sinEscuelita', nombre: 'Puede abrir la escuelita', texto: 'De principal, todavía sin escuelita.', situacion: 'principal', preparar: (p) => { p.entrenador.prestigio = Math.max(p.entrenador.prestigio, 30); p.economia.saldo = Math.max(p.economia.saldo, 20000000); } },
  { clave: 'escuelitaNueva', nombre: 'Escuelita recién abierta', texto: 'Cinco chicos y nadie la conoce.', situacion: 'principal', preparar: conEscuelita() },
  { clave: 'escuelitaEnMarcha', nombre: 'Escuelita en marcha', texto: 'Dos días, ya la conocen.', situacion: 'principal', preparar: conEscuelita({ chicos: 20, renombre: 45, dias: 2 }) },
  { clave: 'escuelitaLlena', nombre: 'Escuelita llena', texto: 'El orgullo del barrio, y apareció un chico.', situacion: 'principal', preparar: conEscuelita({ chicos: 36, renombre: 82, dias: 3, aparecieron: 2 }) },
  { clave: 'sinAlumnos', nombre: 'Sin alumnos', texto: 'La pizarra vacía.', situacion: 'ayudante', preparar: (p) => { for (const j of alumnosDe(p)) j.profeId = null; } },
];
