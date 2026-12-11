// Estrés, quemarse y la semana de los jugadores del mundo (v0.24, aprobado por el usuario el 11/12/2026).
// - El estrés de los partidos depende de la cabeza: con más cabeza, perder o jugar algo importante pesa menos.
//   Ganar alivia un poco.
// - Los jugadores del mundo se cuidan: con estrés alto, cansancio o volviendo de una lesión cambian la semana (menos
//   entrenamiento o más suave, charla con el profe, psicólogo) y se saltean los torneos menos importantes.
// - Quemarse es la minoría de los que dejan (dato del usuario: los chicos dejan más por no tener el nivel o por la
//   facultad): después de muchas semanas con estrés alto, casi siempre un parate de algunas semanas y pocas veces
//   dejar.
// Se calibra con pruebas/revisiones/estres-lesiones.js.

export const ESTRES_PARTIDO = {
  // Estrés de un partido (antes de la cabeza): para los dos si es importante; para el que pierde, según importancia.
  importante: 3,
  pierde: { normal: 2.5, importante: 6 },
  // Alivio del que gana.
  gana: { normal: -0.3, importante: -1 },
  // La cabeza multiplica lo que suma: [cabeza, factor].
  porCabeza: [[20, 1.3], [50, 1], [80, 0.65], [100, 0.5]],
};

// El estrés vuelve solo a la base de a poco; más rápido cuanto más alto está (nadie vive meses al tope sin hacer nada).
export const ESTRES_BASE = 15;
export const VUELTA_DEL_ESTRES = [[30, 0.08], [60, 0.11], [90, 0.15]];

// Despejarse (hobbies, descanso, charlas, psicólogo) rinde según cuánto estrés hay: [estrés, parte de lo que baja].
// Con poco estrés casi no hay qué bajar; con mucho, rinde de más.
export const ALIVIO_DEL_ESTRES = [[10, 0.05], [20, 0.12], [40, 0.35], [60, 0.65], [80, 1]];

// Cómo se cuida un jugador del mundo en la semana. Umbrales de estrés y cansancio.
export const CUIDADO = {
  estresAlto: 55, // charla con el profe y una noche de amigos
  estresMuyAlto: 70, // además, psicólogo si tiene dedicación y edad, y una sesión menos
  cansancioAlto: 55, // entrenamientos suaves
  cansancioMuyAlto: 75, // además, una sesión menos
  // Edad desde la que va al psicólogo deportivo y dedicación mínima (los demás se arreglan con charlas y amigos).
  psicologo: { edadMinima: 14, dedicacionMinima: 4 },
};

// Importancia de cada torneo para quien elige qué jugar (1 se saltea fácil, 3 se juega salvo que no dé más).
export const IMPORTANCIA_TORNEO = {
  tmt: 1,
  superSerieTC: 2,
  superSerieMenores: 2,
  superSerieMaxi: 2,
  regionalAbierto: 2,
  challenger: 2,
  grandSlam: 3,
  grandPrix: 3,
  abiertoRepublica: 3,
};

// Desde qué importancia juega según cómo está: con cansancio o estrés alto, solo lo importante; muy alto, solo lo más
// importante (nunca se saltea lo de la Selección ni lo del club).
export const CALENDARIO = {
  saltea1: { cansancio: 55, estres: 60 },
  saltea2: { cansancio: 75, estres: 75 },
};

// Quemarse: desde cuántas semanas con estrés alto y la chance por semana de más.
export const QUEMARSE = {
  umbral: 50,
  // La cuenta baja de a poco (bajaPorSemana) solo con el estrés bien por debajo del umbral (margenParaBajar).
  margenParaBajar: 20,
  bajaPorSemana: 2,
  semanasMinimas: 5,
  chancePorSemana: 0.04,
  chanceMaxima: 0.35,
  // Si se quema: parate (semanas sin torneos, entrenando poco) o deja (más los chicos y los adultos que juegan poco).
  parate: [4, 10],
  chanceDeja: { base: 0.12, menorDe20: 0.1, dedicacionBaja: 0.08 },
  // Al volver de un parate el estrés baja a esto.
  estresAlVolver: 30,
};

// La facultad (dato del usuario): muchos chicos que no tienen el nivel van menos al arrancarla.
export const FACULTAD = { edad: 18, nivelMaximo: 65, chanceBajaDedicacion: 0.45 };
