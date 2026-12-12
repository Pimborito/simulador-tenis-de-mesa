// Técnico de la Selección (v0.34): el entrenador principal dirige una categoría de la Selección Argentina (las dos ramas).
// Elige a quiénes convoca a los selectivos, cómo alinea a la delegación en cada torneo continental y a quién va a mirar.
// La federación lo evalúa por las medallas y lo echa si la aprobación cae. Valores del juego (lo real es que cada
// categoría tiene su cuerpo técnico; el reglamento de los selectivos está en data/internacional/seleccion.js). Se edita
// sin tocar la lógica (engine/entrenador/seleccionTecnica.js).

export const TECNICO = {
  // Qué pide cada categoría: el alcance del curso (ver CURSOS.alcances en data/entrenador.js) y el prestigio mínimo.
  categorias: {
    sub11: { alcance: 'seleccionJuvenil', prestigioMinimo: 3 },
    sub13: { alcance: 'seleccionJuvenil', prestigioMinimo: 5 },
    sub15: { alcance: 'seleccionJuvenil', prestigioMinimo: 8 },
    sub19: { alcance: 'seleccionJuvenil', prestigioMinimo: 12 },
    mayores: { alcance: 'seleccionMayor', prestigioMinimo: 20 },
  },
  // La oferta llega cuando abre el libro de pases, al principal que cumple lo que pide alguna categoría y no dirige ninguna.
  oferta: { base: 0.15, porPrestigio: 0.005, maximo: 0.6 },
  // Sueldo de la federación por semana, como parte del sueldo base del entrenador (ENTRENADOR.sueldoSemanalBase).
  sueldo: { sub11: 0.15, sub13: 0.2, sub15: 0.25, sub19: 0.35, mayores: 0.6 },
  // Aprobación de la federación (0 a 100). Después de cada torneo continental de su categoría se mueve según lo que
  // sacó la delegación por competencia (los puntos de cada medalla, divididos por las competencias) contra lo que la
  // federación espera de esa categoría: sin medallas pierde `pesoDeLaDiferencia`, con el doble de lo esperado gana otro tanto.
  aprobacion: {
    inicial: 60, despideDebajoDe: 20, avisaDebajoDe: 35,
    puntosPorMedalla: { oro: 3, plata: 2, bronce: 1 },
    // Lo que se espera (puntos por competencia): cerca del 85 % de lo que saca la delegación automática en 6 años de juego
    // (medido v0.37.1: sub11 2,0, sub13 2,8, sub15 2,1, sub19 1,7, mayores 0,3). Argentina lidera las menores y es una más
    // entre las fuertes en Mayores. Con los valores de la v0.34 la aprobación se clavaba en 95 en Sub-11, Sub-15 y Sub-19.
    esperado: { sub11: 1.8, sub13: 2.4, sub15: 1.9, sub19: 1.4, mayores: 0.3 },
    pesoDeLaDiferencia: 15, // puntos de aprobación por cada 100 % de diferencia con lo esperado
    vueltaAlPromedioPorTorneo: 0.1, // parte de la distancia a 50 que se recupera
  },
  // Torneos del circuito con cuadro de su categoría (v0.35): ahí no se espera nada de Argentina, así que las medallas solo
  // suman (sube: puntos de aprobación por cada punto de medalla) y no tener ninguna no resta. prestigio: cuánto más vale
  // cada medalla que en un continental.
  circuito: {
    mundial: { sube: 8, prestigio: 2 },
    juegosOlimpicos: { sube: 20, prestigio: 4 },
    mundialJuvenil: { sube: 6, prestigio: 1.5 },
  },
  // Prestigio del entrenador por medalla de su delegación, por la categoría.
  prestigio: {
    porMedalla: { oro: 1.2, plata: 0.6, bronce: 0.3 },
    porCategoria: { sub11: 0.3, sub13: 0.4, sub15: 0.5, sub19: 0.8, mayores: 1.8 },
  },
  // Lo que ve de los jugadores: sin haberlos mirado, el nivel que sale de su Rating FATM; con una mirada, el nivel real con
  // este error (en niveles), que se achica con cada mirada (misma curva del scouting, ver SCOUTING en data/entrenador.js).
  vista: { errorDeLaPrimeraMirada: 4, observacionesMaximasUtiles: 8 },
  historialDeTorneos: 20, // torneos que se guardan en su historial
};
