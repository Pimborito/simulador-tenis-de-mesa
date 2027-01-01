// Los casos para probar la planilla: los de la pizarra (ayudante y principal) y dos semanas con torneo, que es cuando hay a cuáles acompañar.

import { CASOS as DE_LA_PIZARRA, NICO } from '../../pizarra-01/prueba/casos.js';

export { NICO };

/** En pareja y con una hija, para que salga el renglón de la familia; con plata para el TMT. */
const conFamilia = (partida) => {
  Object.assign(partida.hogar, { pareja: { nombre: 'Marina', sexo: 'f', relacion: 70, conviven: true }, hijos: [{ nombre: 'Lola', sexo: 'f', nacio: (partida.mundo.anio - 3) * 52 + 1, relacion: 80 }] });
  partida.economia.saldo = Math.max(partida.economia.saldo, 5000000);
};

/** Las semanas que faltan para la séptima, que tiene un Challenger. */
const hastaElTorneo = (semanas) => Array.from({ length: semanas }, () => ({ tipo: 'jugarSemana' }));

export const CASOS = [
  ...DE_LA_PIZARRA.filter((c) => c.clave !== 'meses'),
  { clave: 'familia', nombre: 'Con familia', texto: 'De principal, en pareja y con una hija.', situacion: 'principal', preparar: conFamilia },
  { clave: 'conClub', nombre: 'Con club propio', texto: 'Dueño de su club: suma el renglón de Mi club.', situacion: 'clubPropio' },
  { clave: 'torneo', nombre: 'Semana con torneo', texto: 'De ayudante, con un Challenger el domingo.', situacion: 'ayudante', mensajes: hastaElTorneo(5) },
  { clave: 'principalConTorneo', nombre: 'Principal, con torneo', texto: 'Con todo su grupo y un Challenger.', situacion: 'principal', mensajes: hastaElTorneo(4) },
];
