// Los casos para probar la planilla: los de la pizarra (ayudante y principal) y dos semanas con torneo, que es cuando hay a cuáles acompañar.

import { CASOS as DE_LA_PIZARRA, NICO } from '../../pizarra-01/prueba/casos.js';

export { NICO };

/** Las semanas que faltan para la séptima, que tiene un Challenger. */
const hastaElTorneo = (semanas) => Array.from({ length: semanas }, () => ({ tipo: 'jugarSemana' }));

export const CASOS = [
  ...DE_LA_PIZARRA.filter((c) => c.clave !== 'meses'),
  { clave: 'torneo', nombre: 'Semana con torneo', texto: 'De ayudante, con un Challenger el domingo.', situacion: 'ayudante', mensajes: hastaElTorneo(5) },
  { clave: 'principalConTorneo', nombre: 'Principal, con torneo', texto: 'Con todo su grupo y un Challenger.', situacion: 'principal', mensajes: hastaElTorneo(4) },
];
