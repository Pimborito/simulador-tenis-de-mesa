// Campeonato Argentino (el Nacional de la FATM): afiliadas, cupos, formato y Copa Challenger.
// Reglamento del 71º Campeonato Argentino 2026 que pasó el usuario y decisiones del 10/12/2026 (registro del
// proyecto: Decisiones). Se editan sin tocar la lógica.

// Afiliadas que juegan el Nacional (las del reglamento 2026). FeTeMBA es la federación del mundo del juego;
// las demás tienen un padrón propio de jugadores que se crea al empezar la partida y sigue año a año.
// - jugadores: tamaño del padrón que compite a nivel nacional (estimado).
// - fuerza: ajuste del techo medio de sus jugadores, en niveles (estimado con los campeones y subcampeones
//   del Nacional 2025, tabla de cupos extra del reglamento).
// - edades: forma del padrón ('jovenes': más menores; 'mayores': más Senior; 'pareja': como FeTeMBA).
export const AFILIADAS = {
  fetemba: { sigla: 'FeTeMBA', provincia: 'Buenos Aires (metropolitana)' },
  febatem: { sigla: 'FEBATEM', provincia: 'Buenos Aires (provincia)', jugadores: 75, fuerza: 4, edades: 'pareja' },
  asateme: { sigla: 'ASATEME', provincia: 'Santa Fe', jugadores: 90, fuerza: 8, edades: 'jovenes' },
  fecoteme: { sigla: 'FECOTEME', provincia: 'Córdoba', jugadores: 90, fuerza: 7, edades: 'mayores' },
  fmtm: { sigla: 'FMTM', provincia: 'Mendoza', jugadores: 75, fuerza: 8, edades: 'jovenes' },
  astm: { sigla: 'ASTM', provincia: 'Salta', jugadores: 60, fuerza: 6, edades: 'mayores' },
  atemju: { sigla: 'ATEMJU', provincia: 'Jujuy', jugadores: 55, fuerza: 6, edades: 'mayores' },
  actmpsl: { sigla: 'ACTMPSL', provincia: 'San Luis', jugadores: 45, fuerza: 7, edades: 'jovenes' },
  asjtm: { sigla: 'ASJTM', provincia: 'San Juan', jugadores: 45, fuerza: 4, edades: 'mayores' },
  aspatem: { sigla: 'ASPATEM', provincia: 'Entre Ríos', jugadores: 45, fuerza: 5, edades: 'pareja' },
  antm: { sigla: 'ANTM', provincia: 'Santiago del Estero', jugadores: 40, fuerza: 5, edades: 'jovenes' },
};
export const AFILIADA_DEL_MUNDO = 'fetemba';

// Peso de cada edad en el padrón de una afiliada, según su forma (a cada edad se le suma 0 o 1 año).
export const EDADES_PADRON = {
  pareja: { 9: 2, 11: 3, 13: 4, 15: 4, 17: 4, 20: 3, 25: 2, 30: 2, 35: 2, 42: 2, 48: 2, 53: 1.5, 58: 1.5, 63: 1, 68: 0.7 },
  jovenes: { 9: 3, 11: 4, 13: 5, 15: 5, 17: 4, 20: 3, 25: 2, 30: 1.5, 35: 1.5, 42: 1.5, 48: 1.5, 53: 1, 58: 1, 63: 0.7, 68: 0.5 },
  mayores: { 9: 1.5, 11: 2, 13: 3, 15: 3, 17: 3, 20: 2, 25: 2, 30: 2, 35: 2, 42: 2.5, 48: 2.5, 53: 2.5, 58: 2.5, 63: 2, 68: 1.5 },
};

// Progresión resumida de los padrones de las otras afiliadas: no entrenan semana a semana como el mundo de
// FeTeMBA; una vez por año suben según su talento, su edad y la distancia al techo, y pierden lo mismo que
// pierde un jugador del mundo con la edad. Calibrado para que sigan la curva de nivel por edad de FeTeMBA.
// El rating (elo) se acerca cada año al de los jugadores de su nivel en el mundo: resume su circuito provincial.
export const PROGRESION_PADRON = {
  mejoraAnual: 11,
  dedicacion: { 2: 3, 3: 4, 4: 3, 5: 1 }, // misma forma que el mundo; la mejora se escala con dedicación / 3
  acercamientoRating: 0.5,
  chanceEntraAdulto: 0.12,
};

// Campeonato Argentino.
export const CAMPEONATO_ARGENTINO = {
  primeraEdicion: 1955, // 2026 fue la 71º edición
  dias: 5,
  // Cupos de cada afiliada por categoría (reglamento 5.4). La sede tiene doble cupo (5.4.5).
  cupoIndividual: 6,
  cupoIndividualChicos: 12, // Sub-11 (en el reglamento, U9 y U11)
  categoriasChicos: ['sub11'],
  // FeTeMBA: 4 por la Carrera de Campeones y 2 a elección del cuerpo técnico (dato del usuario). Con doble
  // cupo, 8 y 4. El cupo extra por el podio del año anterior entra por la Carrera.
  porCarrera: 4,
  eleccionCuerpoTecnico: 2,
  ruidoEleccion: 2, // niveles de criterio del cuerpo técnico al elegir
  cupoExtraPorPodio: 1, // por cada campeón o subcampeón de la afiliada en la edición anterior (5.5.2)
  maximoCategorias: 2, // cada jugador juega hasta 2 categorías individuales (5.6)
  // Equipos (los 4 primeros de la Carrera; el segundo equipo solo siendo sede) y dobles (el 1º con el 2º y,
  // con segundo cupo, el 3º con el 4º). Mixto: el mejor de caballeros con la mejor de damas de la categoría.
  equiposPorAfiliada: 1,
  integrantesEquipo: 4,
  parejasPorAfiliada: 2,
  parejasMixtasPorAfiliada: 1,
  // Paleta A del equipo: el 1º de la Carrera, salvo que otro tenga una diferencia clara de nivel.
  diferenciaClaraDeNivel: 5,
  // Formato (reglamento 6): hasta 5 inscriptos, grupo único; desde 6, grupos de 3 o 4. En individual, el 1º
  // y el 2º van a la llave A y el 3º y el 4º a la llave B, salvo en Sub-17, Sub-19, Sub-23 y Todo Competidor.
  minimoInscriptos: 3,
  grupoUnicoHasta: 5,
  sinLlaveB: ['sub17', 'sub19', 'sub23', 'tc'],
  // Preclasificados a la llave final del Todo Competidor: los que están en el top 400 del ranking mundial
  // (6.3.4). Sin efecto hasta que exista el circuito internacional.
  preclasificadosRankingMundial: 400,
  // Viaje de las delegaciones que no son sede.
  cansancioViaje: 12,
};

// Copa Challenger (reglamento 7): puntos por posición (1º, 2º, semifinal, cuartos) en cada modalidad.
// En individual cuentan los 2 mejores de cada afiliada por categoría; en equipos y dobles, el mejor.
export const COPA_CHALLENGER = {
  puntos: {
    equipos: [30, 25, 20, 15],
    individual: [25, 20, 15, 10],
    dobles: [20, 15, 10, 5],
  },
  cuentanEnIndividual: 2,
};
