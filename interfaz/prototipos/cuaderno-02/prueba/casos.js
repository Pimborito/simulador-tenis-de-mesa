// Los casos para probar el cuaderno: los de armar la semana (Cuaderno 01) y los de jugarla (Recorrido 01, con carreras ya jugadas).

import { CASOS as DE_ARMAR } from '../../cuaderno-01/prueba/casos.js';
import { CASOS as DE_AVANZAR } from '../../recorrido-01/prueba/casos.js';

const PARTIDAS = '../../../placard-01/prueba/partidas/';
/** Lo que dice el profe, la escuela y los campamentos, con carreras ya jugadas. */
const DEL_PROFE = [
  { clave: 'dosConsejos', nombre: 'Dos consejos del profe', texto: 'Un torneo cerca y otro para el que hay que guardar plata.', archivo: `${PARTIDAS}carrera` },
  { clave: 'examenes', nombre: 'Semana de exámenes', texto: 'La familia pide franjas para estudiar.', archivo: `${PARTIDAS}pases` },
  { clave: 'equipoSeVa', nombre: 'Se va el equipo personal', texto: 'La cuenta está en rojo y no le puede pagar.', archivo: `${PARTIDAS}adulto`, saldo: -20000, preparar: ({ usuario, mundo }) => { usuario.equipoPersonal = { nivel: 'enFormacion', desde: { anio: mundo.anio - 1, semana: 20 } }; } },
  { clave: 'vendeParaPagar', nombre: 'Vende el auto para pagar', texto: 'Debe más de lo que le aguantan.', archivo: `${PARTIDAS}adulto`, saldo: -900000, preparar: ({ usuario }) => { usuario.bienes = { auto: true }; } },
  { clave: 'campamento', nombre: 'Le conviene un campamento', texto: 'En vacaciones, con plata y sin torneos cerca.', archivo: 'finDeAnio' },
];

export const CASOS = [...DE_ARMAR, ...DEL_PROFE, ...DE_AVANZAR];
