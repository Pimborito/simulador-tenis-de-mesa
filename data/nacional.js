// Competencias de la FATM: afiliadas, Campeonato Argentino (cupos y Copa Challenger) y el sistema de competencia
// común al Nacional y al Abierto de la República.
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
  // Formato: el sistema FATM (SISTEMA_FATM). En individual, el 3º y el 4º de grupo juegan la llave B, salvo en
  // Sub-17, Sub-19, Sub-23 y Todo Competidor (reglamento 6). Sin etapas ni preclasificados por inscriptos.
  sinLlaveB: ['sub17', 'sub19', 'sub23', 'tc'],
  // Preclasificados a la llave final del Todo Competidor: los que están en el top 400 del ranking mundial
  // (6.3.4). Sin efecto hasta que exista el circuito internacional.
  preclasificadosRankingMundial: 400,
  // Viaje de las delegaciones que no son sede.
  cansancioViaje: 12,
};

// Sistema de competencia de la FATM (Reglamento de Competencias 2026, puntos 6.5, 10 y 11), común al Campeonato
// Argentino y al Abierto de la República (engine/nacional/sistemaFatm.js).
export const SISTEMA_FATM = {
  minimoInscriptos: 3, // 6.5
  grupoUnicoHasta: 5, // 10.3: hasta 5, todos contra todos
  tamanioGrupo: 3, // 10.4.1: grupos de 3 con resto de 4
  // 10.5: preclasificados directo a la llave A en Menores, según inscriptos: [desde, cantidad].
  preclasificadosMenores: [[58, 16], [35, 8], [19, 4]],
  // 10.6: etapas del Todo Competidor según inscriptos. Desde campeonatoDesde, los 8 mejores esperan en la Zona
  // Top; desde clasificacionDesde, además los 9º a 16º esperan en la Zona Campeonato.
  etapasTodoCompetidor: { campeonatoDesde: 25, clasificacionDesde: 57, esperanTop: 8, esperanCampeonato: 8 },
  mejorDeLlaveATodoCompetidor: 7, // 10.6.5
  // 11.6 a 11.9: orden de los partidos de cada grupo, por fechas, según tamaño y cuántos clasifican.
  ordenDePartidos: {
    '3-1': [[[1, 3]], [[2, 3]], [[1, 2]]],
    '3-2': [[[1, 3]], [[1, 2]], [[2, 3]]],
    '4-1': [[[1, 3], [2, 4]], [[1, 4], [2, 3]], [[1, 2], [3, 4]]],
    '4-2': [[[1, 3], [2, 4]], [[1, 2], [3, 4]], [[1, 4], [2, 3]]],
  },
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
