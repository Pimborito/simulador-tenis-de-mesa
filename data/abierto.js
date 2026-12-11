// Abierto de la República (FATM): el torneo nacional abierto de fin de año. Invitación FATM 2026 (del 5 al 8 de
// diciembre, en el CeNARD) y Reglamento de Competencias 2026 que pasó el usuario; decisiones del 10/12/2026
// (registro del proyecto: Decisiones). Se editan sin tocar la lógica.

export const ABIERTO_REPUBLICA = {
  dias: 4, // sábado a martes
  // Orden de juego (invitación): sábado y domingo, Sub-23 y Todo Competidor individual; domingo, dobles; lunes y
  // martes, el resto del individual (Menores y Senior). El cansancio se acumula.
  individualPrimero: ['sub23', 'tc'],

  // Quiénes se anotan, según su puesto por rating dentro de su categoría y rama (0 el último, 1 el primero), entre
  // todos los que podrían ir. FeTeMBA juega de local (Buenos Aires): se anota según su frecuencia de torneos, con
  // algo menos de ganas cuanto más abajo está. De las otras afiliadas viajan sobre todo los mejores.
  ganasLocal: { minimo: 0.3 }, // frecuencia de torneos × (minimo a 1 según el puesto)
  ganasViaje: { maximo: 0.8, exponente: 3 }, // maximo × puesto ^ exponente

  // Categorías individuales (invitación y reglamento 7.1 y 7.2). Menores: su categoría, la inmediata superior
  // (Sub-15 puede elegir Sub-17 o Sub-19), Sub-23 y Todo Competidor, hasta 4. Senior: su categoría, la inmediata
  // inferior y Todo Competidor, hasta 3. Cada uno se anota en su categoría y suma las otras con estas chances;
  // Sub-23 y Todo Competidor, solo con nivel desde nivelMinimoTodoCompetidor.
  maximoCategoriasMenores: 4,
  maximoCategoriasSenior: 3,
  chanceCategoriaSuperior: 0.5,
  chanceSub19DesdeSub15: 0.3, // de los Sub-15 que suben, cuántos eligen Sub-19 en vez de Sub-17
  chanceSub23: 0.35,
  chanceSeniorInferior: 0.4,
  chanceTodoCompetidor: 0.7,
  nivelMinimoTodoCompetidor: 60, // un adulto medio anda por 58
  // En el individual de Menores, Sub-17, Sub-19 y Sub-23 no tienen llave B (10.4.5).
  sinLlaveB: ['sub17', 'sub19', 'sub23'],

  // Dobles (invitación y 6.3/6.4): Sub-13, Todo Competidor y Senior por edad (+24 es de 24 a 39; el resto, de a
  // 10 años); sin mixto. Una sola categoría de dobles por jugador. Parejas libres, de cualquier afiliada: cada uno
  // busca la mejor pareja disponible de su categoría. Los adultos con nivel para el Todo Competidor lo prefieren
  // al Senior; quien no tiene categoría de dobles por edad (de 13 a 22 años) juega el Todo Competidor solo con
  // ese nivel.
  chanceDobles: 0.7,
  nivelDoblesTodoCompetidor: 65,
  ruidoParejas: 40, // puntos de rating: afinidad, amistad, quién estaba libre
  doblesMenores: ['sub13'],
  edadesDoblesSenior: { m: [24, 40, 50, 60, 70], f: [24, 40, 50, 60] },

  // Viaje de los de otras afiliadas.
  cansancioViaje: 12,
  // Preclasificados a la llave A del Todo Competidor por el ranking mundial (11.4.1): sin efecto hasta que
  // exista el circuito internacional.
  preclasificadosRankingMundial: 400,
};
