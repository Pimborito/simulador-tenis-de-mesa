// Los casos para probar el perfil del entrenador: los de la pizarra (ayudante, principal, con problemas, sin alumnos) y lo propio del perfil.

import { CASOS as DEL_PLANTEL } from '../../pizarra-01/prueba/casos.js';

export { NICO } from '../../comun/prueba/nico.js';

const conUnSoloAlumno = ({ mundo, entrenador }) => { for (const j of mundo.jugadores.filter((j) => j.profeId === entrenador.profeId).slice(1)) j.profeId = null; };

export const CASOS = [
  ...DEL_PLANTEL,
  { clave: 'unAlumno', nombre: 'Un solo alumno', texto: 'De ayudante, con uno.', situacion: 'ayudante', preparar: conUnSoloAlumno },
  { clave: 'nombreLargo', nombre: 'Con un nombre largo', texto: 'El nombre más largo que se puede escribir.', situacion: 'principal', preparar: ({ usuario }) => { usuario.nombre = 'Maximiliano Etchegoyen Iturralde'; } },
  { clave: 'dosRenglones', nombre: 'Nombre en dos renglones', texto: 'La medalla no tapa ningún dato.', situacion: 'principal', preparar: ({ usuario }) => { usuario.nombre = 'Dana Prueba'; } },
  { clave: 'clubPropio', nombre: 'Con club propio', texto: 'Acaba de abrir su club.', situacion: 'clubPropio' },
  { clave: 'afuera', nombre: 'De pasantía', texto: 'Le quedan tres semanas afuera.', situacion: 'principal', preparar: ({ entrenador, mundo }) => { entrenador.pasantia = { temas: ['banco', 'ojo'], semanas: 3 }; entrenador.ultimaPasantia = mundo.anio; } },
  { clave: 'recibido', nombre: 'Recibido y trabajando', texto: 'Con un título de afuera del deporte y medio trabajo.', situacion: 'principal', preparar: ({ usuario }) => { usuario.vida = { estudio: 'nada', trabajo: 'medio', carrera: null, avances: {} }; usuario.formacion = { ...usuario.formacion, titulos: ['otra', 'educacionFisica'] }; } },
];
