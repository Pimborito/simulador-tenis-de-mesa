// Ranking mundial (ITTF/WTT) y torneos resumidos. Datos reales de la ITTF juntados el 10/12/2026 (registro del
// proyecto: Mundo real); lo que dice "aproximado" no lo encontramos y se puede corregir sin tocar la lógica
// (engine/internacional/rankingMundial.js y engine/internacional/torneoResumido.js).

// Puntos por ronda alcanzada, de la mejor a la peor: campeón, final, semifinal, cuartos, octavos, 16avos, 32avos,
// 64avos. Una ronda sin puntos en la tabla no suma.
export const PUNTOS_POR_TORNEO = {
  juegosOlimpicos: [2000, 1400, 700, 350, 175, 90, 45, 20],
  mundial: [2000, 1400, 700, 350, 175, 90, 45, 10],
  grandSmash: [2000, 1400, 700, 350, 175, 90, 20],
  finales: [1500, 1050, 525, 265, 100],
  copaDelMundo: [1500, 1050, 525, 265, 130],
  champions: [1000, 700, 350, 175, 90, 15],
  starContender: [600, 420, 210, 105, 55, 25, 5],
  continental: [500, 350, 175, 90, 45, 10],
  contender: [400, 280, 140, 70, 35, 4],
  feeder: [125, 90, 45, 25, 15, 8, 2],
  // Juveniles (por categoría). El campeón Sub-19 del Mundial Juvenil suma 3000, el de un Youth Star Contender 2250 y
  // el de un Youth Contender 750; el resto de las rondas, con la misma forma que los mayores (aproximado), y las
  // mismas tablas para Sub-17 y Sub-15 (aproximado).
  mundialJuvenil: [3000, 2100, 1050, 525, 265, 135, 70, 15],
  youthStarContender: [2250, 1575, 790, 395, 200, 100, 25],
  youthContender: [750, 525, 265, 130, 65, 35, 8],
  continentalJuvenil: [750, 525, 265, 130, 65, 15],
  // Sudamericanos y Juegos Suramericanos (aproximado: la ITTF da menos que a los continentales).
  sudamericano: [200, 140, 70, 35, 18, 5],
  sudamericanoJuvenil: [300, 210, 105, 55, 25, 8],
};

// Cómo se arma el ranking: los mejores resultados del último año (52 semanas); en mayores, como mucho un
// continental.
export const REGLAS_RANKING = {
  mayores: { mejores: 8, maximoContinentales: 1, semanasDeValidez: 52 },
  juveniles: { mejores: 10, maximoContinentales: 1, semanasDeValidez: 52 },
};

// Categorías juveniles del ranking mundial (edad máxima en el año). Cada chico juega su categoría y la de arriba.
export const CATEGORIAS_JUVENILES = {
  sub15: { nombre: 'Sub-15', edadMaxima: 14 },
  sub17: { nombre: 'Sub-17', edadMaxima: 16 },
  sub19: { nombre: 'Sub-19', edadMaxima: 18 },
};

// Probabilidad de que gane el de más nivel según la diferencia, medida con el motor de partido (mejor de 5 y de
// 7, con niveles de 90 para arriba, 11/12/2026). Los torneos resumidos la usan en lugar de jugar punto por punto.
export const PROBABILIDAD_POR_DIFERENCIA = [
  [0, 0.5], [2, 0.555], [4, 0.635], [6, 0.7], [8, 0.77], [10, 0.87], [12, 0.93], [14, 0.96], [17, 0.99], [20, 0.998],
];
