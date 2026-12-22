// Carga y cansancio (v0.24, aprobado por el usuario el 11/12/2026).
// Lo que cansa no es la carga en sí sino la que pasa de la habitual: el de élite entrena 6 a 8 horas por día y juega
// muchos torneos sin problemas porque está acostumbrado (dato del usuario). Dos cosas lo explican:
// - La carga habitual (acostumbramiento): el promedio de lo que viene entrenando y jugando; cambia en semanas.
// - La resistencia (capacidad física): cambia lento; con más resistencia cada carga cansa menos y se recupera más.
// La carga de una semana es la suma de lo que generan los entrenamientos y los partidos (los viajes cansan pero no
// son carga). Se calibra con pruebas/revisiones/estres-lesiones.js.

export const CARGA = {
  // Cuánto cansa cada unidad de carga según cuánto lleva la semana respecto de la habitual: hasta la habitual,
  // poco; lo que pasa de la habitual, entero; lo que pasa de una vez y media, de más.
  tramos: [
    { hasta: 1, cansa: 0.55 },
    { hasta: 1.5, cansa: 1 },
    { hasta: Infinity, cansa: 1.35 },
  ],
  // La habitual se mueve hacia la de la semana: 0,15 es como un promedio de las últimas 6 o 7 semanas.
  adaptacion: 0.15,
  // Nadie baja de esta carga habitual (un chico que entrena poco igual tiene algo de base).
  habitualMinima: 15,
  // Carga habitual de quien no entrena semana a semana en el juego (los de afuera y los padrones de las otras
  // afiliadas), según su nivel; también es la de arranque de los del mundo antes de calentar.
  habitualPorNivel: [[30, 25], [50, 35], [70, 50], [85, 70], [100, 90], [110, 100]],
  // Pico de la semana (carga de la semana / habitual) → multiplicador del riesgo de lesión.
  riesgoPorPico: [[1, 1], [1.3, 1.4], [1.6, 2.2], [2, 3.2], [3, 4.5]],
};

// Resistencia: cuánto cansa cada carga y cuánto se recupera por semana (multiplica la recuperación base).
export const RESISTENCIA = {
  cansa: [[20, 1.25], [30, 1.2], [50, 1], [70, 0.8], [90, 0.6], [100, 0.55]],
  recupera: [[20, 0.8], [50, 1], [70, 1.15], [90, 1.35], [100, 1.4]],
};

// Recuperación base por semana (antes de la resistencia).
export const RECUPERACION_SEMANAL = 14;

// Carga que genera un partido: base más un poco por set; en dobles, menos.
export const CARGA_PARTIDO = { singles: { base: 2, porSet: 1.5 }, dobles: { base: 1, porSet: 1 } };
// Partidos de los torneos resumidos de afuera (no se juegan punto por punto): los sets que se cuentan y con cuántos
// niveles de diferencia o menos el partido se toma como ajustado (para la experiencia).
export const PARTIDO_RESUMIDO = { sets: 4, ajustadoHasta: 3 };
