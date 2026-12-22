// Preparación del jugador del usuario (v0.54): el preparador físico y el nutricionista, dos gastos opcionales desde los 12 años.
// Preparador físico: una franja de entrenamiento físico con un profesional solo para él (como una clase particular: rinde
// `calidadExtra` veces más); pasadas `sesionesUtilesPorSemana` en la semana se pagan pero rinden como un físico común.
// Nutricionista: una sesión lo protege `semanasDeProteccion` semanas (la de la sesión y las siguientes): baja el riesgo de
// lesión y sube lo que recupera de cansancio. Los precios están en `PRECIOS` de data/economia.js. Los números son inventados
// y se calibran midiendo con y sin ellos. Los jugadores del mundo no los usan.

export const PREPARACION = {
  edadMinima: 12,
  preparador: { calidadExtra: 1.3, sesionesUtilesPorSemana: 3, ejerciciosPorDefecto: ['fisicoVelocidad', 'fisicoFondo'] },
  nutricionista: { semanasDeProteccion: 2, riesgoLesion: 0.9, recuperacion: 1.1 },
};
