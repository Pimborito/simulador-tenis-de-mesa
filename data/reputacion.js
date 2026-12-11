// Reputación y seguidores (propuesta del usuario, aprobada el 11/12/2026; registro del proyecto: Decisiones).
// Todo inventado y calibrable sin tocar la lógica (engine/reputacion.js).
//
// Reputación: de 0 a 100 en cada ámbito (local, nacional e internacional), para todos los jugadores. Se arma con:
// - lo que da el ranking de ese ámbito hoy (FeTeMBA, Ranking Nacional, ranking mundial);
// - una parte reciente que suman los logros (títulos, podios, medallas, triunfos sobre famosos) y que se va
//   olvidando semana a semana;
// - un legado que no se pierde (una parte de cada logro; mucho más en las medallas de Mundial y Juegos).
// Más adelante la usan los sponsors, los clubes que buscan al jugador y la etapa de entrenador.

export const AMBITOS = ['local', 'nacional', 'internacional'];

// Lo que da el puesto en el ranking de cada ámbito: maximo / (1 + (puesto - 1) / escala) ^ exponente.
export const DESDE_RANKING = {
  local: { maximo: 35, escala: 8, exponente: 0.9 }, // ranking de FeTeMBA
  nacional: { maximo: 40, escala: 4, exponente: 0.8 }, // Ranking Nacional, ponderado por categoría
  internacional: { maximo: 55, escala: 12, exponente: 0.7 }, // ranking mundial mayor
};

// Peso de cada categoría del Ranking Nacional (la que más da de cada jugador): el Todo Competidor es el que más
// fama da; menores y Maxi, menos. Se busca por el comienzo de la clave de la categoría.
export const PESO_CATEGORIA_NACIONAL = [['tc', 1], ['sub23', 0.5], ['sub21', 0.5], ['sub19', 0.5], ['sub17', 0.4], ['sub15', 0.35], ['sub13', 0.25], ['sub11', 0.2], ['maxi', 0.25]];

// El ranking mundial juvenil también da fama afuera, pero menos (lo mejor de sus categorías, por este peso).
export const PESO_RANKING_JUVENIL = 0.4;

// La fama de arriba se nota abajo: un top 50 del mundo es famoso en Argentina, y un campeón nacional en su club.
export const CASCADA = { nacionalDesdeInternacional: 0.6, localDesdeNacional: 0.6 };

// Logros en torneos de Argentina: el bono sale de la fuerza del cuadro (nivel medio de los 4 mejores), así un
// título de Honor da mucho más que uno de Sub-11, y se multiplica por la importancia del torneo. [nivel del cuadro,
// bono del campeón].
export const BONO_POR_CUADRO = [[30, 0.15], [50, 0.5], [65, 1.2], [75, 2.2], [85, 4], [95, 6]];
export const IMPORTANCIA_DEL_TORNEO = {
  tmt: 0.3, interescuelas: 0.15, superSerie: 1, grandSlam: 1.5, // FeTeMBA y TMT: cuentan en lo local
  campeonatoArgentino: 2, abiertoRepublica: 1.5, grandPrix: 1, challenger: 0.6, regionalAbierto: 0.4, // FATM: en lo nacional
  ligaEquipos: 1, copaClubes: 1, // en lo local
  ligaEuropa: 0.6, // en lo internacional (la fuerza es el nivel de la división)
};
// Títulos de equipo y de dobles (v0.24, aprobado por el usuario): valen la mitad de un título individual del mismo
// torneo y categoría.
export const PARTE_TITULO_EQUIPO = 0.5;
// Parte del bono del campeón según el puesto: campeón, finalista, semifinalistas.
export const PARTE_POR_PUESTO = [1, 0.55, 0.3];

// Logros afuera: los puntos del ranking mundial ganados en el torneo, divididos por esto (ganar un Grand Smash da
// 8; un Feeder, 0,5). El ranking ya da su parte: esto es el empujón del resultado reciente.
export const DIVISOR_PUNTOS_MUNDIALES = 250;
// Medallas que quedan en la historia: oro, plata y bronce (los dos semifinalistas).
export const BONO_MEDALLAS = {
  juegosOlimpicos: [30, 22, 15],
  mundial: [22, 15, 10],
  continental: [5, 3, 2],
  mundialJuvenil: [8, 5, 3],
  continentalJuvenil: [3, 2, 1],
  // Torneos de América que se juegan partido por partido (data/internacional/continentales.js).
  juegosPanamericanos: [7, 4.5, 3],
  juegosSuramericanos: [3, 2, 1.2],
  sudamericano: [2.5, 1.5, 1],
  sudamericanoJuvenil: [1.5, 1, 0.6],
  continentalMenores: [1.2, 0.8, 0.5],
  sudamericanoMenores: [0.8, 0.5, 0.3],
};
// Parte de la medalla según la prueba (el individual da la medalla entera).
export const PARTE_MEDALLA_POR_PRUEBA = { individual: 1, equipos: 0.7, dobles: 0.5, mixto: 0.5 };

// Qué parte de cada logro queda para siempre (legado); el resto es reciente y se olvida.
export const PARTE_LEGADO = { titulo: 0.1, medalla: 0.6 };

// Cuánto queda de la parte reciente de una semana a la otra (la mitad se olvida en medio año, más o menos).
export const OLVIDO_SEMANAL = 0.973;

// Ganarle a alguien bastante más famoso en ese ámbito: (diferencia - margen) × factor, con tope.
export const TRIUNFO_SOBRE_FAMOSO = { margen: 10, factor: 0.08, tope: 3 };

// Seguidores en redes (con la v0.20 solo el número; publicar, el community manager y los sponsors llegan con la
// economía). Crecen hacia el objetivo de su fama: base + maximo × (fama / 100) ^ exponente. La fama es la mayor de
// las reputaciones de cada ámbito multiplicada por su peso: ser famoso afuera da muchos más seguidores que serlo en
// Buenos Aires. Suben rápido y bajan lento.
export const SEGUIDORES = {
  base: 50, maximo: 4000000, exponente: 5,
  pesoPorAmbito: { local: 0.45, nacional: 0.6, internacional: 1 },
  acercamientoSemanal: { sube: 0.04, baja: 0.004 },
  inicialPorFama: 0.8, // al empezar la partida, cada uno arranca con esta parte de su objetivo
};
