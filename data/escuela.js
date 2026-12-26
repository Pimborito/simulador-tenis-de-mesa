// La escuela en el calendario (v0.121.0; ver engine/carrera/escuela.js): cuándo hay clases, los exámenes y lo que cuesta faltar una semana.

import { semanaDeFecha } from './calendario.js';

// Las clases de la provincia de Buenos Aires en 2026 (calendario real): del 2 de marzo al 22 de diciembre, con receso del 20 al 31 de julio. Valen para todos y se
// repiten cada año en las mismas semanas. Son 11 semanas de vacaciones; la facultad sigue todo el año.
export const CLASES = { desde: semanaDeFecha('2026-03-02'), hasta: semanaDeFecha('2026-12-22'), receso: { desde: semanaDeFecha('2026-07-20'), semanas: 2 } };

// Los exámenes (v0.116.0): en esas semanas, la familia que pone el estudio primero (`trato.examenes`) le pide unas franjas para estudiar mientras va a la
// escuela o a la facultad. En ellas nadie lo deja faltar a la escuela.
export const EXAMENES = {
  edadMinima: 12, semanas: [26, 27, 47, 48], franjas: 2, avisaAntes: 3,
  textos: { esta: 'Semana de exámenes: tu familia te pide {franjas} franjas para estudiar.', faltan: 'En {semanas} empiezan los exámenes: tu familia te va a pedir {franjas} franjas por semana para estudiar.' },
};

// Faltar una semana entera por un campamento: cuántas veces por año, y cuántas semanas de clases siguientes tiene que ponerse al día, con cuántas franjas.
export const FALTAR_A_LA_ESCUELA = {
  porAnio: 1, semanas: 2, franjas: 2,
  motivos: {
    examenes: 'Es semana de exámenes: no se puede faltar a la escuela',
    familia: 'En época de clases tu familia no te deja faltar a la escuela: esperá a las vacaciones',
    yaFalto: 'Este año ya faltaste una semana a la escuela por un campamento: esperá a las vacaciones',
  },
  siVa: 'Faltás una semana a la escuela: en las {semanas} semanas de clases siguientes te toca ponerte al día, con {franjas} franjas de estudio en cada una.',
  alVolver: 'Faltaste a la escuela por el campamento: esta semana te toca ponerte al día con {franjas} franjas de estudio.',
};

// Elegir cuándo estudiar esas semanas (v0.138.0): lo que dice la pantalla y por qué no se puede en una franja.
export const TEXTOS_DE_ESTUDIO_DE_LA_SEMANA = {
  motivos: { examenes: 'semana de exámenes', alDia: 'a ponerse al día con la escuela' },
  elegidas: 'Estudiás {cuando}.',
  faltan: 'Te {faltan} {franjas} de estudio esta semana. Si no elegís cuándo, vas a usar {cuando}.',
  sinLugar: 'Te {faltan} {franjas} de estudio esta semana y no tenés tardes libres: elegí cuándo.',
  noSePuede: {
    noToca: 'Esta semana no te toca estudiar', ocupada: 'Esa franja ya está ocupada', curso: 'Ese rato es del curso de entrenador',
    completas: 'Ya elegiste las {franjas} franjas de estudio: sacá una para cambiarla', noEstaba: 'Ahí no elegiste estudiar',
  },
};

// Si no pone él las franjas de estudio, salen de sus tardes de lunes a viernes: primero las que tiene más libres, en este orden; lo que no está, al final.
export const CEDE_AL_ESTUDIO = ['libre', 'descanso', 'hobby', 'publicar', 'analisisVideo', 'charlaProfe', 'porCuenta', 'fisico'];

export const TEXTOS_DE_VACACIONES = { quedan: 'Vacaciones de la escuela: tenés las mañanas libres. Quedan {semanas}.', ultima: 'Última semana de vacaciones: tenés las mañanas libres.' };
