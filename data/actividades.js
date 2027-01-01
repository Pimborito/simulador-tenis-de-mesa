// Actividades que se pueden poner en una franja (mañana, tarde o noche).
// efectos: cambio en el estado por franja (energía, ánimo, estrés, cansancio; escala 0 a 100).
// Los entrenamientos de club usan ejercicios (data/ejercicios.js) y se resuelven en engine/progresion.js.

import { REDES } from './redes.js';

export const ACTIVIDADES = {
  club: { nombre: 'Entrenar en el club', nombreEnElCentro: 'Entrenar en el centro', tipo: 'entrenamiento', efectos: { energia: -12 } },
  clase: { nombre: 'Clase particular', tipo: 'entrenamiento', efectos: { energia: -12 } },
  fisico: { nombre: 'Físico', tipo: 'entrenamiento', efectos: { energia: -12 } },
  preparador: { nombre: 'Preparador físico', tipo: 'entrenamiento', edadMinima: 12, efectos: { energia: -12 } }, // v0.54: ver data/preparacion.js
  campamento: { nombre: 'Campamento', tipo: 'entrenamiento', edadMinima: 12, efectos: { energia: -12 } }, // v0.55: ver data/campamentos.js
  porCuenta: { nombre: 'Entrenar por cuenta propia', tipo: 'entrenamiento', efectos: { energia: -8 } },
  analisisVideo: { nombre: 'Análisis de video', tipo: 'analisis', edadMinima: 14, efectos: { energia: -3 } },
  escuela: { nombre: 'Escuela', tipo: 'obligacion', efectos: { energia: -6, estres: 1 } },
  facultad: { nombre: 'Facultad', tipo: 'obligacion', efectos: { energia: -6, estres: 2 } },
  trabajo: { nombre: 'Trabajo', tipo: 'obligacion', efectos: { energia: -8, estres: 2 } },
  curso: { nombre: 'Curso de entrenadores', tipo: 'obligacion', edadMinima: 16, efectos: { energia: -6, estres: 1 } },
  darClases: { nombre: 'Dar clases', tipo: 'trabajo', edadMinima: 16, efectos: { energia: -6, estres: 1 } },
  manoEnElClub: { nombre: 'Dar una mano en el club', tipo: 'trabajo', edadMinima: 15, efectos: { energia: -5, estres: 0 } },
  estudiar: { nombre: 'Estudiar', tipo: 'obligacion', efectos: { energia: -4, estres: 1 } },
  descanso: { nombre: 'Descanso', tipo: 'descanso', efectos: { energia: 16, cansancio: -10, estres: -3 } },
  psicologo: { nombre: 'Psicólogo deportivo', tipo: 'mental', efectos: { estres: -14, animo: 4 } },
  kinesiologia: { nombre: 'Kinesiología', tipo: 'salud', edadMinima: 12, efectos: { energia: -1, cansancio: -2, estres: -1 } }, // lo que hace con las lesiones: engine/lesiones.js (sesionDeKinesiologia)
  nutricionista: { nombre: 'Nutricionista', tipo: 'salud', edadMinima: 12, efectos: { energia: 2, cansancio: -2, estres: -1 } }, // v0.54: ver data/preparacion.js
  publicar: { nombre: 'Publicar en redes', tipo: 'redes', edadMinima: REDES.edadMinima, efectos: { energia: -2, estres: 1 } }, // v0.41: amplía el alcance y cumple lo que piden los sponsors (engine/redes/)
  charlaProfe: { nombre: 'Charla con el profe', tipo: 'mental', efectos: { estres: -6, animo: 3 } },
  viaje: { nombre: 'Viaje', tipo: 'viaje', efectos: { energia: -5 } },
  familia: { nombre: 'En familia', tipo: 'familia', efectos: { energia: 4, estres: -5, animo: 4 } }, // v0.177.0: solo con pareja o hijos (engine/carrera/hogar.js)
  libre: { nombre: 'Libre', tipo: 'descanso', efectos: { energia: 8, cansancio: -4 } },
};

// Hobbies para despejar (aprobado el 10/12/2026).
// favorito: multiplica el efecto si es el hobby favorito del personaje.
// La repetición en la misma semana rinde cada vez menos (ver engine/estado.js).
export const HOBBIES = {
  amigos: {
    nombre: 'Juntarse con amigos',
    efectos: { animo: 10, estres: -10, energia: -2 },
  },
  videojuegos: {
    nombre: 'Videojuegos',
    efectos: { estres: -8, animo: 4 },
    // De noche y en exceso resta energía al día siguiente.
    nocheEnExceso: { energia: -8 },
  },
  series: {
    nombre: 'Series y videos',
    efectos: { estres: -4, animo: 2, energia: 4 },
    // Los videos de tenis de mesa suman algo de lectura táctica.
  },
  redes: {
    nombre: 'Redes sociales',
    edadMinima: REDES.edadMinima, // solo para el usuario (v0.124.0): los chicos del mundo siguen con su semana de siempre
    efectos: { estres: -3, animo: 1 },
    // En exceso puede subir el estrés por comparación.
    excesoEstres: 5,
  },
};

export const FRANJAS = ['manana', 'tarde', 'noche'];
export const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
