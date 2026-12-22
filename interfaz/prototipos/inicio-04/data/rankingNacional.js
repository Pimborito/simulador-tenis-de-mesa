// Sistema de Puntaje de la FATM: Rating FATM y Ranking Nacional. Reglamento FATM 2026 - Sistema de Puntaje, la
// planilla del Ranking Nacional de Menores y TC (octubre 2026) y el texto de sus reglas, que pasó el usuario el
// 10/12/2026; decisiones del mismo día (registro del proyecto: Decisiones). Se editan sin tocar la lógica
// (engine/nacional/ratingFatm.js y engine/nacional/rankingNacional.js).

// Rating FATM (reglamento, punto 3): sube o baja con cada partido de individual de los torneos nacionales
// (no de los Regionales) y se actualiza al terminar cada evento, con los ratings que tenían al empezar.
export const RATING_FATM = {
  // [diferencia desde, puntos si gana el de más rating, puntos si gana el de menos]: el ganador suma y el
  // perdedor resta lo mismo (3.3).
  tabla: [
    [0, 12, 12], [25, 11, 14], [50, 10, 16], [75, 9, 18], [100, 8, 22],
    [150, 7, 26], [200, 6, 30], [300, 4, 34], [450, 2, 38],
  ],
  // Factor de los partidos ganados y perdidos (3.4): en el Todo Competidor ganar vale doble.
  factorTodoCompetidor: { ganado: 2, perdido: 1 },
  factorResto: { ganado: 1, perdido: 1 },
  // Puntaje base de un jugador nuevo, que se asigna en su primer torneo (3.6).
  base: 900,
  // La FATM puede darle más a un jugador nuevo con antecedentes de nivel notablemente superior (3.6.1): se le
  // da el rating de su nivel si supera la base por este margen.
  margenAntecedentes: 150,
  // Rating que corresponde a cada nivel de juego, para los jugadores que ya compiten al empezar la partida y
  // para los antecedentes (inventado: la escala real no la tenemos). Por debajo de nivelDesde, la base.
  porNivel: { nivelDesde: 40, puntosPorNivel: 20 },
};

// Ranking Nacional (reglamento, punto 4).
export const RANKING_NACIONAL = {
  // Escala por fase (4.10): fase 1 es el campeón, 2 el finalista, 3 semifinal, 4 cuartos… Por debajo de la
  // fase 11, nada.
  escala: {
    campeonatoArgentino: [495, 405, 315, 250, 205, 160, 115, 90, 70, 45, 25],
    abiertoRepublica: [495, 405, 315, 250, 205, 160, 115, 90, 70, 45, 25],
    grandPrix: [330, 270, 210, 165, 135, 105, 75, 60, 45, 30, 15],
    challenger: [220, 180, 140, 110, 90, 70, 50, 40, 30, 20, 10],
    regionalAbierto: [110, 90, 70, 55, 45, 35, 25, 20, 15, 10, 5],
  },
  // Menores y Todo Competidor (4.7): puntajes que computan por tipo de torneo, los mejores. Los demás quedan en
  // la grilla divididos por 1000 (4.7.1.1): se ven y desempatan, pero casi no suman.
  computan: { campeonatoArgentino: 1, abiertoRepublica: 1, grandPrix: 1, challenger: 2, regionalAbierto: 3 },
  divisorOculto: 1000,
  // Senior (4.8): computan todos los puntajes de la temporada (el año), y al empezar el año todos vuelven a 0.
  // Con hasta 5 inscriptos puntúan todas las posiciones; con más, la llave A y los 4 mejores de la llave B
  // (las fases que da el sistema FATM ya dejan afuera al resto de la llave B).
  senior: { todasLasPosicionesHasta: 5 },
  // Puntos promedio (punto 5): quien se pierde un evento por representar a la Selección recibe, en cada categoría
  // individual donde ya tiene resultados, el promedio de sus mejores posiciones pasadas a la escala del evento.
  // Hasta maximoPorCategoria por año; en los Regionales, solo quien es de la afiliada sede.
  promedio: { mejoresPosiciones: 4, maximoPorCategoria: 3 },
};

// Súper Series de FeTeMBA que cuentan como Regional Abierto, por fecha del calendario (planilla del Ranking
// Nacional 2026): las de Menores del 25/4, 8/8 y 19/9 y la de Todo Competidor del 16/5. En el Todo Competidor
// cuenta la División de Honor para caballeros y Damas mayores para damas.
export const SUPER_SERIES_REGIONALES = {
  fechas: ['04-25', '05-16', '08-08', '09-19'],
  divisionTodoCompetidor: 'honor',
  categoriaDamasTodoCompetidor: 'mayores',
};
