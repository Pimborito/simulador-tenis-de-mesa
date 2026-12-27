// Torneos abiertos de la FATM: el Abierto de la República, los Grand Prix, los Challenger (Menores y TC) y los
// Regionales Abiertos de las otras afiliadas. Cada uno tiene su
// ficha (sede, categorías, dobles, orden de juego y reglas propias) y comparten la inscripción abierta. Datos de
// las invitaciones FATM 2026 y del Reglamento de Competencias que pasó el usuario; decisiones del 10/12/2026
// (registro del proyecto: Decisiones). Se editan sin tocar la lógica (engine/nacional/torneoAbierto.js).

// Inscripción abierta, común a todos.
export const INSCRIPCION_ABIERTA = {
  // Quiénes se anotan, según su puesto por rating dentro de su categoría y rama (0 el último, 1 el primero), entre
  // todos los que podrían ir. Los de la afiliada sede juegan de local: se anotan según su frecuencia de torneos,
  // con algo menos de ganas cuanto más abajo están. De las demás viajan sobre todo los mejores.
  ganasLocal: { minimo: 0.3 }, // frecuencia de torneos × (minimo a 1 según el puesto)
  ganasViaje: { maximo: 0.8, exponente: 3 }, // maximo × puesto ^ exponente
  frecuenciaPadron: 0.6, // frecuencia de torneos de los jugadores de las otras afiliadas

  // Categorías individuales (invitaciones y reglamento 7.1 y 7.2). Menores: su categoría, la inmediata superior
  // (Sub-15 puede elegir Sub-17 o Sub-19), Sub-23 y Todo Competidor, hasta 4. Senior: su categoría, la inmediata
  // inferior y Todo Competidor, hasta 3. Cada uno se anota en su categoría y suma las otras con estas chances;
  // Sub-23 y Todo Competidor, solo con nivel desde nivelMinimoTodoCompetidor. En un torneo sin Senior, un adulto
  // se anota solo si tiene ese nivel.
  maximoCategoriasMenores: 4,
  maximoCategoriasSenior: 3,
  chanceCategoriaSuperior: 0.5,
  chanceSub19DesdeSub15: 0.3, // de los Sub-15 que suben, cuántos eligen Sub-19 en vez de Sub-17
  chanceSub23: 0.35,
  chanceSeniorInferior: 0.4,
  // Damas en Caballeros (7.1.1.3 y 7.2.3.1): la categoría superior (Menores) o inferior (Senior) que elige una dama
  // puede ser la de Caballeros. La eligen algunas de las mejores de su categoría (puesto por rating, 1 la primera).
  damasEnCaballeros: { puestoMinimo: 0.8, chance: 0.3 },
  chanceTodoCompetidor: 0.7,
  nivelMinimoTodoCompetidor: 60, // un adulto medio anda por 58
  // En el individual de Menores, Sub-17, Sub-19 y Sub-23 no tienen llave B (10.4.5).
  sinLlaveB: ['sub17', 'sub19', 'sub23'],

  // Dobles: una sola categoría por jugador, parejas libres de cualquier afiliada; cada uno busca la mejor pareja
  // disponible de su categoría. Los adultos con nivel para el Todo Competidor lo prefieren al Senior; quien no
  // tiene categoría de dobles por edad juega el Todo Competidor solo con ese nivel.
  chanceDobles: 0.7,
  nivelDoblesTodoCompetidor: 65,
  ruidoParejas: 40, // puntos de rating: afinidad, amistad, quién estaba libre

  cansancioViaje: 12,
  // Preclasificados a la llave A del Todo Competidor por el ranking mundial (11.4.1).
  preclasificadosRankingMundial: 400,
};

// Ficha de cada torneo (la clave es el tipo de evento del calendario).
// - sede: { fija: afiliada }, { delEvento: true } (la trae el evento del calendario) o { sorteo: pesos por afiliada }
//   (sin repetir sede en el mismo año).
// - senior: si tiene individual Senior. dobles: categorías de dobles (menores, Todo Competidor y Senior por edad), o
//   null si no hay dobles.
// - sumaRating: si sus singles mueven el Rating FATM (todos menos los Regionales, Sistema de Puntaje 3.5).
// - conElSelectivo (opcional): se juega la misma semana y en el mismo lugar que un selectivo de la Selección, y quien va al selectivo juega siempre los dos (dato del usuario, 27/12/2026).
//   En los demás torneos, el que jugó un selectivo esa semana no llega.
// - delLugar (opcional): los del lugar que completan las categorías con pocos inscriptos (v0.147.0).
// - Opcionales: ganasViaje y nivelMinimoTodoCompetidor, si no son los de la inscripción abierta.
// - orden: bloques en el orden de juego: 'menores' (individual Sub-11 a Sub-19), 'sub23YTodoCompetidor', 'dobles'
//   y 'senior' (individual). El cansancio se acumula de un bloque al siguiente.
// - reglas propias de los Grand Prix y los Challenger: quien juega dobles Sub-13 no juega Sub-23 ni Todo Competidor individual
//   (doblesSub13SinTodoCompetidor), y quien llega a semifinales en individual de Sub-11 a Sub-19 no juega el
//   dobles Todo Competidor (semifinalistasSinDoblesTc: su pareja se da de baja antes del sorteo).
export const TORNEOS_ABIERTOS = {
  abiertoRepublica: {
    nombre: 'Abierto de la República',
    // Del 5 al 8 de diciembre en el CeNARD. Sábado y domingo, Sub-23 y Todo Competidor; domingo, dobles; lunes y
    // martes, el resto del individual.
    sede: { fija: 'fetemba' },
    conElSelectivo: true,
    senior: true,
    dobles: { menores: ['sub13'], todoCompetidor: true, senior: { m: [24, 40, 50, 60, 70], f: [24, 40, 50, 60] } },
    orden: ['sub23YTodoCompetidor', 'dobles', 'menores', 'senior'],
    sumaRating: true,
    doblesSub13SinTodoCompetidor: false,
    semifinalistasSinDoblesTc: false,
  },
  grandPrix: {
    nombre: 'Grand Prix',
    // Dos por año (mayo y septiembre). En 2026, CABA y Mendoza; en 2025, Rosario y Mendoza; en 2024 hubo cuatro
    // (Córdoba, Mendoza, Salta y Santiago del Estero). Mendoza organiza seguido.
    sede: {
      sorteo: {
        fmtm: 5, fetemba: 1.5, asateme: 1.5, fecoteme: 1.5, febatem: 1, astm: 1, antm: 1,
        atemju: 0.7, actmpsl: 0.7, asjtm: 0.7, aspatem: 0.7,
      },
    },
    senior: false,
    dobles: { menores: ['sub13'], todoCompetidor: true, senior: null },
    orden: ['menores', 'sub23YTodoCompetidor', 'dobles'],
    sumaRating: true,
    doblesSub13SinTodoCompetidor: true,
    semifinalistasSinDoblesTc: true,
  },
  challenger: {
    nombre: 'Challenger',
    // Cuatro por año, con el mismo formato y reglas que los Grand Prix. En 2026: Rosario (ASATEME), Santa Clara del
    // Mar (FEBATEM), Jujuy (ATEMJU) y Salta (ASTM); los organizan sobre todo las afiliadas medianas y chicas.
    // Existe también un Challenger Senior, que el juego no tiene (decisión del usuario, 10/12/2026).
    sede: {
      sorteo: {
        asateme: 2, febatem: 2, atemju: 1.5, astm: 1.5, fecoteme: 1, antm: 1, asjtm: 1, aspatem: 1, actmpsl: 1,
        fmtm: 0.5, fetemba: 0.3,
      },
    },
    senior: false,
    dobles: { menores: ['sub13'], todoCompetidor: true, senior: null },
    orden: ['menores', 'sub23YTodoCompetidor', 'dobles'],
    sumaRating: true,
    doblesSub13SinTodoCompetidor: true,
    semifinalistasSinDoblesTc: true,
  },
  regionalAbierto: {
    nombre: 'Regional Abierto',
    // Los organiza cada afiliada en sus fechas (planilla del Ranking Nacional 2026) y suman al Ranking Nacional
    // con la escala más baja. Son chicos (de 5 a 36 por categoría) y casi todos locales: de afuera llegan pocos,
    // sobre todo de las provincias vecinas. En el Todo Competidor juega cualquiera. Sin dobles y sin Senior.
    sede: { delEvento: true },
    // Los chicos de la provincia que no están en su padrón: completan cada categoría de Menores y Damas mayores hasta tener `porCategoria` inscriptos (de tanto a tanto). Juegan
    // menos que los del padrón (`masTecho`): ganan una de cada tres, casi siempre donde del padrón fue uno solo (engine/nacional/delLugar.js).
    delLugar: { porCategoria: [5, 8], edadMinima: 8, damasMayores: [18, 45], masTecho: -18 },
    senior: false,
    dobles: null,
    orden: ['menores', 'sub23YTodoCompetidor'],
    sumaRating: false,
    ganasViaje: { maximo: 0.04, exponente: 3 },
    nivelMinimoTodoCompetidor: 40,
    doblesSub13SinTodoCompetidor: false,
    semifinalistasSinDoblesTc: false,
  },
};
