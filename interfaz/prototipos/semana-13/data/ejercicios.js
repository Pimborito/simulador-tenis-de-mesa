// Catálogo de ejercicios del club, creados para el juego (aprobado el 10/12/2026).
// atributos: peso con que el ejercicio trabaja cada atributo.
// carga: cansancio que genera en intensidad normal (0 a 10).
// conCompanero: si el sparring influye en el rendimiento.
// edadMinima: desde qué edad se puede hacer.

export const EJERCICIOS = {
  multibolaDerecha: {
    nombre: 'Multibola de derecha',
    atributos: { derecha: 1, piernas: 0.5 },
    carga: 8, conCompanero: false, edadMinima: 0,
  },
  multibolaReves: {
    nombre: 'Multibola de revés',
    atributos: { reves: 1, piernas: 0.5 },
    carga: 8, conCompanero: false, edadMinima: 0,
  },
  trianguloDesplazamiento: {
    nombre: 'Triángulo de desplazamiento',
    atributos: { piernas: 1, derecha: 0.5, reves: 0.5 },
    carga: 9, conCompanero: true, edadMinima: 0,
  },
  bloqueoContraAtaque: {
    nombre: 'Bloqueo contra ataque',
    atributos: { bloqueo: 1, derecha: 0.4 },
    carga: 5, conCompanero: true, edadMinima: 0,
  },
  recepcionVariada: {
    nombre: 'Recepción variada',
    atributos: { recepcion: 1, lecturaTactica: 0.4 },
    carga: 3, conCompanero: true, edadMinima: 0,
  },
  saqueTerceraBola: {
    nombre: 'Saque y tercera bola',
    atributos: { saque: 0.7, derecha: 0.5, reves: 0.3 },
    carga: 5, conCompanero: true, edadMinima: 0,
  },
  toqueCortoFlip: {
    nombre: 'Toque corto y flip',
    atributos: { juegoCorto: 1, recepcion: 0.4 },
    carga: 3, conCompanero: true, edadMinima: 0,
  },
  corteDesdeLejos: {
    nombre: 'Corte desde lejos',
    atributos: { defensa: 1, resistencia: 0.4 },
    carga: 7, conCompanero: true, edadMinima: 0,
  },
  peloteoIrregular: {
    nombre: 'Peloteo irregular',
    atributos: { consistencia: 1, piernas: 0.4 },
    carga: 6, conCompanero: true, edadMinima: 0,
  },
  canastoSaques: {
    nombre: 'Canasto de saques',
    atributos: { saque: 1 },
    carga: 1, conCompanero: false, edadMinima: 0,
  },
  partidoDesde8a8: {
    nombre: 'Partido desde 8-8',
    atributos: { cabeza: 1, consistencia: 0.4 },
    carga: 5, conCompanero: true, edadMinima: 0,
  },
  fisicoVelocidad: {
    nombre: 'Físico: velocidad',
    atributos: { piernas: 1 },
    carga: 8, conCompanero: false, edadMinima: 0,
  },
  fisicoFondo: {
    nombre: 'Físico: fondo',
    atributos: { resistencia: 1 },
    carga: 8, conCompanero: false, edadMinima: 0,
  },
};

export const INTENSIDADES = {
  suave: { nombre: 'Suave', mejora: 0.6, carga: 0.5, lesion: 0.4 },
  normal: { nombre: 'Normal', mejora: 1, carga: 1, lesion: 1 },
  fuerte: { nombre: 'Fuerte', mejora: 1.35, carga: 1.6, lesion: 2.4 },
};
