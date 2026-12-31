// Calendario y reglas de entrada del circuito internacional. Basado en el calendario WTT e ITTF 2026 (registro del
// proyecto: Mundo real): los torneos de América tienen su fecha y sede reales (2026; se repiten igual cada año); los
// de los otros continentes, semana y continente aproximados. Se juegan resumidos (engine/internacional/mundoExterior.js)
// salvo los que juega el usuario y los WTT juveniles de Argentina, que van partido por partido
// (engine/internacional/wtt.js). Se edita sin tocar la lógica.

// Tipos de torneo de mayores:
// - cuadro: cuántos entran a la llave (se completa con los mejores rankeados que se anotan).
// - interes: [puesto desde, puesto hasta, chance]: los rankeados en ese rango se anotan con esa chance (por la
//   actividad de su país); fuera del rango, con la chance `fuera`. Los que todavía no tienen puesto cuentan como
//   el último.
// - puntos: tabla de PUNTOS_POR_TORNEO (data/internacional/rankingMundial.js).
// Partido por partido (engine/internacional/wtt.js):
// - qualy: la clasificación previa (aproximado). Del cuadro, `lugares` salen de ella; entran a jugarla hasta
//   `inscriptos` (los siguientes del ranking), repartidos en una llavecita por lugar. Sin qualy, el cuadro se
//   completa directo por ranking.
// - mejorDe7Desde: desde qué ronda (cantidad de jugadores) los partidos son al mejor de 7; antes, de 5.
export const TIPOS_TORNEO_MAYORES = {
  grandSmash: { nombre: 'Grand Smash', cuadro: 64, interes: [1, 90, 0.95], fuera: 0.05, puntos: 'grandSmash', qualy: { lugares: 16, inscriptos: 64 }, mejorDe7Desde: 64 },
  champions: { nombre: 'WTT Champions', cuadro: 32, interes: [1, 40, 0.9], fuera: 0, puntos: 'champions', mejorDe7Desde: 32 },
  starContender: { nombre: 'WTT Star Contender', cuadro: 64, interes: [1, 160, 0.6], fuera: 0.1, puntos: 'starContender', qualy: { lugares: 16, inscriptos: 64 }, mejorDe7Desde: 4 },
  contender: { nombre: 'WTT Contender', cuadro: 64, interes: [12, 320, 0.45], fuera: 0.12, puntos: 'contender', qualy: { lugares: 16, inscriptos: 64 }, mejorDe7Desde: 2 },
  feeder: { nombre: 'WTT Feeder', cuadro: 64, interes: [60, 9999, 0.3], fuera: 0.03, puntos: 'feeder', qualy: { lugares: 16, inscriptos: 96 }, mejorDe7Desde: 0 },
  copaDelMundo: { nombre: 'Copa del Mundo', cuadro: 32, interes: [1, 40, 0.95], fuera: 0, puntos: 'copaDelMundo', maximoPorPais: 2, mejorDe7Desde: 32 },
  finales: { nombre: 'WTT Finals', cuadro: 16, interes: [1, 16, 1], fuera: 0, puntos: 'finales', mejorDe7Desde: 16 },
  // Por selección: van los mejores de cada país (como mucho maximoPorPais), por ranking.
  mundial: { nombre: 'Campeonato Mundial', cuadro: 128, porSeleccion: true, maximoPorPais: 3, puntos: 'mundial', mejorDe7Desde: 128 },
  juegosOlimpicos: {
    nombre: 'Juegos Olímpicos', cuadro: 64, porSeleccion: true, maximoPorPais: 2, puntos: 'juegosOlimpicos', mejorDe7Desde: 64,
    // Cupos asegurados para cada continente (sus mejores), como las clasificaciones continentales (aproximado).
    cuposContinentales: { america: 7, africa: 5, oceania: 2, europa: 0, asia: 0 },
  },
  // Campeonato continental de cada continente. aparte: los continentes que lo juegan partido por partido
  // (América: el Panamericano, en data/internacional/continentales.js).
  continental: { nombre: 'Campeonato Continental', cuadro: 64, porSeleccion: true, maximoPorPais: 4, puntos: 'continental', continental: true, aparte: ['america'] },
};

// Tipos de torneo juveniles: un cuadro por categoría (data/internacional/rankingMundial.js: CATEGORIAS_JUVENILES);
// categorias: si el torneo no tiene todas (el Mundial Juvenil es Sub-19 y Sub-15). Partido por partido se juegan
// grupos y llave (sistema de la FATM) con hasta CUADRO_JUVENIL_COMPLETO por cuadro, y suman Sub-11 y Sub-13 y el
// mixto (PRUEBAS_JUVENILES_COMPLETAS).
export const TIPOS_TORNEO_JUVENILES = {
  youthStarContender: { nombre: 'WTT Youth Star Contender', cuadro: 32, interes: [1, 60, 0.6], fuera: 0.15, puntos: 'youthStarContender' },
  youthContender: { nombre: 'WTT Youth Contender', cuadro: 32, interes: [1, 9999, 0.35], fuera: 0.35, puntos: 'youthContender' },
  // De América van los clasificados en el Panamericano Juvenil (data/internacional/continentales.js).
  mundialJuvenil: { nombre: 'Mundial Juvenil', cuadro: 64, porSeleccion: true, maximoPorPais: 2, puntos: 'mundialJuvenil', categorias: ['sub19', 'sub15'], clasificanEnElContinental: ['america'] },
  continentalJuvenil: { nombre: 'Campeonato Continental Juvenil', cuadro: 32, porSeleccion: true, maximoPorPais: 3, puntos: 'continentalJuvenil', continental: true, aparte: ['america'] },
};

// Calendario de cada año: semana (1 a 52) o fecha (mes-día de 2026, la del arranque), tipo, sede (continente, o
// 'todos' para los continentales: cada continente juega el suyo) y, si no es todos los años, cada cuántos años y
// desde cuál. Los de sede real: ciudad, país (clave de SELECCIONES_AMERICA o 'argentina'), nombre propio si lo tiene
// y edición (la segunda del año en la misma ciudad).
export const CALENDARIO_MAYORES = [
  { semana: 2, tipo: 'contender', sede: 'asia' },
  { semana: 3, tipo: 'champions', sede: 'asia' },
  { semana: 5, tipo: 'feeder', sede: 'europa' },
  { semana: 6, tipo: 'grandSmash', sede: 'asia' },
  { semana: 8, tipo: 'feeder', sede: 'america' },
  { semana: 9, tipo: 'starContender', sede: 'asia' },
  { semana: 10, tipo: 'contender', sede: 'europa' },
  { semana: 11, tipo: 'champions', sede: 'asia' },
  { semana: 12, tipo: 'feeder', sede: 'europa' },
  { semana: 15, tipo: 'copaDelMundo', sede: 'asia' },
  { semana: 16, tipo: 'feeder', sede: 'asia' },
  { semana: 17, tipo: 'champions', sede: 'asia' },
  { semana: 18, tipo: 'contender', sede: 'africa' },
  { semana: 19, tipo: 'feeder', sede: 'europa' },
  // Mundial individual en los años impares (en los pares es por equipos, que no suma al ranking).
  { semana: 21, tipo: 'mundial', sede: 'europa', cadaAnios: 2, desde: 2027 },
  { semana: 24, tipo: 'starContender', sede: 'europa' },
  { semana: 26, tipo: 'contender', sede: 'europa' },
  { fecha: '06-25', tipo: 'grandSmash', sede: 'america', ciudad: 'Las Vegas', pais: 'estadosUnidos', nombre: 'US Smash' },
  // El de 2026 se suspendió; en el juego sigue todos los años (decisión del 11/12/2026).
  { fecha: '07-14', tipo: 'contender', sede: 'america', ciudad: 'Buenos Aires', pais: 'argentina' },
  { fecha: '07-21', tipo: 'starContender', sede: 'america', ciudad: 'São José dos Campos', pais: 'brasil' },
  { semana: 29, tipo: 'feeder', sede: 'europa' },
  // Juegos Olímpicos cada 4 años: Los Ángeles 2028.
  { semana: 30, tipo: 'juegosOlimpicos', sede: 'america', cadaAnios: 4, desde: 2028 },
  { semana: 31, tipo: 'contender', sede: 'asia' },
  { semana: 33, tipo: 'grandSmash', sede: 'europa' },
  { semana: 35, tipo: 'feeder', sede: 'america' },
  { semana: 36, tipo: 'contender', sede: 'europa' },
  { semana: 37, tipo: 'continental', sede: 'todos' },
  { semana: 38, tipo: 'champions', sede: 'asia' },
  { semana: 39, tipo: 'grandSmash', sede: 'asia' },
  { semana: 41, tipo: 'feeder', sede: 'europa' },
  { semana: 42, tipo: 'starContender', sede: 'europa' },
  { semana: 43, tipo: 'champions', sede: 'europa' },
  { semana: 44, tipo: 'champions', sede: 'europa' },
  { semana: 45, tipo: 'feeder', sede: 'asia' },
  { semana: 46, tipo: 'contender', sede: 'asia' },
  { semana: 47, tipo: 'feeder', sede: 'oceania' },
  { semana: 50, tipo: 'finales', sede: 'asia' },
];

export const CALENDARIO_JUVENILES = [
  { semana: 4, tipo: 'youthContender', sede: 'europa' },
  { fecha: '03-04', tipo: 'youthContender', sede: 'america', ciudad: 'Buenos Aires', pais: 'argentina' },
  { semana: 9, tipo: 'youthStarContender', sede: 'europa' },
  { fecha: '03-09', tipo: 'youthContender', sede: 'america', ciudad: 'Asunción', pais: 'paraguay' },
  { semana: 12, tipo: 'youthContender', sede: 'asia' },
  { semana: 15, tipo: 'youthContender', sede: 'europa' },
  { fecha: '05-15', tipo: 'youthContender', sede: 'america', ciudad: 'Mississauga', pais: 'canada' },
  { semana: 20, tipo: 'youthStarContender', sede: 'asia' },
  { fecha: '06-08', tipo: 'youthContender', sede: 'america', ciudad: 'Río de Janeiro', pais: 'brasil' },
  { fecha: '06-12', tipo: 'youthStarContender', sede: 'america', ciudad: 'Río de Janeiro', pais: 'brasil' },
  { semana: 23, tipo: 'youthContender', sede: 'europa' },
  { fecha: '06-24', tipo: 'youthContender', sede: 'america', ciudad: 'Caracas', pais: 'venezuela' },
  { semana: 26, tipo: 'youthContender', sede: 'africa' },
  { semana: 29, tipo: 'continentalJuvenil', sede: 'todos' },
  { fecha: '09-03', tipo: 'youthContender', sede: 'america', ciudad: 'Cuenca', pais: 'ecuador' },
  { fecha: '09-09', tipo: 'youthContender', sede: 'america', ciudad: 'Montería', pais: 'colombia' },
  { semana: 36, tipo: 'youthContender', sede: 'europa' },
  { fecha: '09-27', tipo: 'youthContender', sede: 'america', ciudad: 'Asunción', pais: 'paraguay', edicion: 'II' },
  { fecha: '10-02', tipo: 'youthContender', sede: 'america', ciudad: 'Buenos Aires', pais: 'argentina', edicion: 'II' },
  { semana: 40, tipo: 'youthContender', sede: 'asia' },
  { semana: 42, tipo: 'youthStarContender', sede: 'europa' },
  { semana: 48, tipo: 'mundialJuvenil', sede: 'asia' },
];

// Premios de singles, en dólares, según hasta dónde llega: [campeón, final, semifinal, cuartos, octavos, ...] (v0.174.0; registro: Mundo real). Desde la
// ronda que no figura y en la clasificación no se cobra; los juveniles y los torneos por selección no pagan acá. Los cobra solo el usuario.
export const PREMIOS_DEL_CIRCUITO = {
  grandSmash: [100000, 50000, 25250, 13750, 9000, 6033, 4000],
  champions: [40000, 20000, 11750, 8500, 6000, 4500],
  starContender: [17000, 9025, 4250, 2250, 1500, 1100, 900],
  contender: [5000, 2500, 1275, 1025, 825, 650],
  feeder: [1500, 1100, 825, 600, 460, 370, 130],
  finales: [80000, 44000, 26000, 18000, 14000],
};

// Cuánto cambia la chance de anotarse según dónde se juega: en su continente se anotan más; afuera, menos (los de
// América viajan menos, y a los torneos chicos de América van pocos de Europa y Asia). Los Grand Smash, Champions,
// Copa del Mundo y Finals no tienen este recorte: van todos los que pueden.
export const VIAJE = {
  mismoContinente: 1.6,
  afuera: { desdeAmerica: 0.7, haciaAmerica: 0.5, otros: 0.85 },
  sinRecorte: ['grandSmash', 'champions', 'copaDelMundo', 'finales'],
  chanceMaxima: 0.97,
};

// Algunos no van aunque les toque (lesión, descanso, otra prioridad), también en los torneos por selección.
export const AUSENCIA_EN_TORNEOS_GRANDES = 0.06;

// Partido por partido (engine/internacional/wtt.js).
// Cuántos entran como mucho a cada cuadro juvenil (en los resumidos, el cuadro del tipo).
export const CUADRO_JUVENIL_COMPLETO = 64;
// Categorías de los WTT juveniles: las del ranking mundial (data/internacional/rankingMundial.js) más Sub-11 y Sub-13,
// que no suman al ranking y solo se juegan partido por partido. listaMundial: null si no hay ranking.
export const CATEGORIAS_WTT_JUVENILES = {
  sub11: { nombre: 'Sub-11', edadMaxima: 10, listaMundial: null, rankingNacional: 'sub11' },
  sub13: { nombre: 'Sub-13', edadMaxima: 12, listaMundial: null, rankingNacional: 'sub13' },
  sub15: { nombre: 'Sub-15', edadMaxima: 14, listaMundial: 'sub15', rankingNacional: 'sub15' },
  sub17: { nombre: 'Sub-17', edadMaxima: 16, listaMundial: 'sub17', rankingNacional: 'sub17' },
  sub19: { nombre: 'Sub-19', edadMaxima: 18, listaMundial: 'sub19', rankingNacional: 'sub19' },
};
// La categoría del Ranking Nacional que ordena a los argentinos en mayores.
export const RANKING_NACIONAL_MAYORES = 'tc';
// Pruebas de los WTT juveniles (registro: Mundo real): singles de todas las categorías y mixto en Sub-15 y Sub-19
// (una pareja por país y categoría por cada cupo de mixto).
export const PRUEBAS_JUVENILES_COMPLETAS = { mixtoEn: ['sub15', 'sub19'], parejasDeMixtoPorPais: 2 };

// Cómo anota la FATM a los argentinos (no lo conocemos; copiado del criterio de la federación chilena, aproximado):
// primero los de la Selección del año y después por orden de fuerza (Ranking Nacional; en mayores, antes el ranking
// mundial). Cupo por categoría y rama, más grande si el torneo es en Argentina (aproximado).
export const CUPO_ARGENTINO = {
  juveniles: { local: 8, afuera: 4 },
  mayores: { local: 8, afuera: 4 },
};
// En un WTT juvenil en Argentina se anotan también los chicos que no están en la Selección: los primeros del Ranking
// Nacional de la categoría (hasta ese puesto), cada uno con esa chance.
export const ANOTADOS_FUERA_DE_LA_SELECCION = { hastaPuesto: 40, chance: 0.6 };

// Lo que cuesta un torneo (inscripción, pasaje y estadía, en dólares, aproximado), para la economía que viene. Con la
// Selección paga la federación. `europa` y `aCasa` son para quien vive en Europa (v0.134.0; ver engine/internacional/destinos.js): uno en Europa le sale como a uno de acá
// uno en América, y venir a uno de la Argentina, el pasaje de VIAJES_EUROPA.costoVuelta más la inscripción.
export const COSTO_DEL_TORNEO = { local: 150, america: 1500, otroContinente: 3500, europa: 1500, aCasa: 1950 };
