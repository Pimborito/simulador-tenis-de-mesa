// Campamentos del jugador del usuario (v0.55): una semana entera de entrenamiento intensivo fuera de la rutina.
// Ocupa las mañanas y las tardes de lunes a viernes (10 sesiones; la escuela o el trabajo de esa semana se dejan), las noches son de
// descanso y el fin de semana libre. Con clases se puede faltar una sola vez por año y después hay que ponerse al día (v0.121.0, ver data/escuela.js). Las sesiones rinden `calidadExtra` veces más, cansan de más y cuestan viaje y estadía (el precio
// de cada tipo está en `PRECIOS.campamento` de data/economia.js). No se puede lesionado, en Europa ni dos seguidos: pasan
// `semanasEntreCampamentos` semanas entre uno y otro. Los jugadores del mundo no van. Los números son inventados y se calibran midiendo.

export const CAMPAMENTOS = {
  edadMinima: 12,
  semanasEntreCampamentos: 8,
  calidadExtra: 1.25,
  cansancioExtraPorSesion: 1.5, // además de lo que cansa cada sesión: la rutina rota y el viaje
  relacionConElProfe: 1.5, // suma a la semana (no pesa que no haya ido al club: el campamento es su entrenamiento)
  tipos: {
    tecnico: { nombre: 'Campamento técnico', descripcion: 'Golpes, saques y recepción con otros entrenadores', ejercicios: null /* según su estilo */, sparringExtra: 0 },
    fisico: { nombre: 'Campamento físico', descripcion: 'Velocidad y fondo, todos los días', ejercicios: ['fisicoVelocidad', 'fisicoFondo'], sparringExtra: 0 },
    competitivo: { nombre: 'Concentración competitiva', descripcion: 'Partidos y sparring con jugadores de más nivel', ejercicios: ['partidoDesde8a8', 'peloteoIrregular', 'recepcionVariada'], sparringExtra: 8 },
  },
};
