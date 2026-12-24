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
  // federación espera de esa categoría en ese torneo: sin medallas pierde `pesoDeLaDiferencia`, con el doble de lo esperado gana otro tanto.
  aprobacion: {
    inicial: 60, despideDebajoDe: 20, avisaDebajoDe: 35,
    puntosPorMedalla: { oro: 3, plata: 2, bronce: 1 },
    // De dónde parte lo que se espera (puntos por competencia): lo que saca la delegación automática (medido v0.112.0, 2 mundos de
    // 24 años). Desde ahí sigue a las últimas `ediciones` de cada torneo (v0.113.0): el que viene ganando tiene que seguir ganando,
    // y a una camada floja se le pide menos. Un número fijo se quedaba viejo: en Mayores se pasaba solo y en menores no se alcanzaba.
    esperado: {
      sub11: { sudamericanoMenores: 1.45, panamericanoMenores: 1.6 },
      sub13: { sudamericanoMenores: 1.35, panamericanoMenores: 1.5 },
      sub15: { sudamericanoJuvenil: 0.95, panamericanoJuvenil: 0.8 },
      sub19: { sudamericanoJuvenil: 0.75, panamericanoJuvenil: 0.7, juegosJuventud: 0.7 },
      mayores: { sudamericanoMayores: 0.7, panamericanoMayores: 0.35, juegosSuramericanos: 0.7, juegosPanamericanos: 0.25 },
    },
    ediciones: 6, // cuántas ediciones de cada torneo mira
    pesoDelPuntoDePartida: 3, // cuántas ediciones vale el punto de partida, que no se va nunca
    pesoDeLaDiferencia: 10, // puntos de aprobación por cada 100 % de diferencia con lo esperado
    maximaDiferencia: 1.5, // lo más que cuenta un torneo muy bueno (en veces lo esperado por encima)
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
