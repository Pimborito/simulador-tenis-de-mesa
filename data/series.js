// Series entre equipos (Liga de Equipos, Copa de Clubes y Campeonato Argentino): sistemas de juego, tabla, W.O. y cómo vive cada
// jugador jugar en equipo. Reglamentos de FeTeMBA que pasó el usuario (Liga 2° semestre 2026, Copa de
// Clubes 2026 y Superliga 2022/2023); decisiones del 10/12/2026 en el registro del proyecto.

// Partidos de cada sistema, en orden. Cada lado pone jugadores en sus lugares (A, B, C, D contra X, Y, Z, W;
// acá los dos lados usan las mismas letras: 'A' es el A de un equipo y el X del otro).
// - single: [lugar del local, lugar del visitante].
// - dobles: con lugares fijos (pareja) o libre (el capitán elige la pareja al llegar al dobles).
export const SISTEMAS = {
  // Honor y 1ra (Copa Davis modificado): A-X, B-Y, dobles, A-Y, B-X. Dobles libre.
  copaDavis: {
    nombre: 'Copa Davis modificado',
    singlistas: ['A', 'B'],
    partidos: [
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['B', 'B'] },
      { tipo: 'dobles', libre: true },
      { tipo: 'single', lugares: ['A', 'B'] },
      { tipo: 'single', lugares: ['B', 'A'] },
    ],
  },
  // 2da a 4ta (Olímpico modificado): dobles (B y C), A-X, C-Z, A-Y, B-X.
  // A juega 2 singles y no el dobles; los doblistas (B y C) juegan un single cada uno.
  olimpico: {
    nombre: 'Olímpico modificado',
    singlistas: ['A'],
    pareja: ['B', 'C'],
    partidos: [
      { tipo: 'dobles', pareja: ['B', 'C'] },
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['C', 'C'] },
      { tipo: 'single', lugares: ['A', 'B'] },
      { tipo: 'single', lugares: ['B', 'A'] },
    ],
  },
  // 5ta a 8va (Copa Ciudad): 4 singles (nadie juega 2) y el dobles al final, libre.
  copaCiudad: {
    nombre: 'Copa Ciudad',
    singlistas: ['A', 'B', 'C', 'D'],
    partidos: [
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['B', 'B'] },
      { tipo: 'single', lugares: ['C', 'C'] },
      { tipo: 'single', lugares: ['D', 'D'] },
      { tipo: 'dobles', libre: true },
    ],
  },
  // Copa de Clubes del juego (sistema de la Superliga 2022/2023): dobles (B y C), A-X, C-Z, A-Y, B-X, igual
  // que el Olímpico, pero en los singles 2, 3 y 4 puede entrar un reemplazo (A', B' o C'): cualquier anotado
  // que todavía no jugó en la serie. Cada reemplazo juega un solo partido. Sin límite de categoría.
  superliga: {
    nombre: 'Superliga',
    singlistas: ['A'],
    pareja: ['B', 'C'],
    partidos: [
      { tipo: 'dobles', pareja: ['B', 'C'] },
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['C', 'C'], reemplazo: true },
      { tipo: 'single', lugares: ['A', 'B'], reemplazo: true },
      { tipo: 'single', lugares: ['B', 'A'], reemplazo: true },
    ],
  },
  // Campeonato Argentino (reglamento FATM 2026, 6.1): A-X, B-Y, dobles libre, A o A' contra Y o Y', B o B'
  // contra X o X'. En los dos últimos singles puede entrar cualquier integrante que todavía no jugó.
  // A y B los pone la federación por el orden del equipo (ver engine/nacional/delegaciones.js).
  argentino: {
    nombre: 'Campeonato Argentino',
    singlistas: ['A', 'B'],
    singlistasPorOrden: true,
    partidos: [
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['B', 'B'] },
      { tipo: 'dobles', libre: true },
      { tipo: 'single', lugares: ['A', 'B'], reemplazo: true },
      { tipo: 'single', lugares: ['B', 'A'], reemplazo: true },
    ],
  },
  // Ligas de Europa (v0.23, aproximado): 3 jugadores, 5 singles, gana el que llega a 3 (Francia y el play-off de
  // Portugal).
  europeo: {
    nombre: 'Europeo (5 singles)',
    singlistas: ['A', 'B', 'C'],
    partidos: [
      { tipo: 'single', lugares: ['A', 'B'] },
      { tipo: 'single', lugares: ['B', 'A'] },
      { tipo: 'single', lugares: ['C', 'C'] },
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['B', 'B'] },
    ],
  },
  // Fase regular de Portugal (aproximado, las series terminan 4-0 o 4-1): 3 jugadores, 6 singles y un dobles libre,
  // gana el que llega a 4.
  portugues: {
    nombre: 'Portugal (7 partidos)',
    singlistas: ['A', 'B', 'C'],
    partidos: [
      { tipo: 'single', lugares: ['A', 'B'] },
      { tipo: 'single', lugares: ['B', 'A'] },
      { tipo: 'single', lugares: ['C', 'C'] },
      { tipo: 'dobles', libre: true },
      { tipo: 'single', lugares: ['A', 'A'] },
      { tipo: 'single', lugares: ['C', 'B'] },
      { tipo: 'single', lugares: ['B', 'C'] },
    ],
  },
};

// Jugadores por serie de cada sistema: mínimo para jugar y máximo de anotados (en la Liga es también el
// tamaño de la lista de buena fe).
export const LISTA_BUENA_FE = {
  copaDavis: { minimo: 2, maximo: 6 },
  olimpico: { minimo: 3, maximo: 7 },
  copaCiudad: { minimo: 4, maximo: 8 },
  superliga: { minimo: 3, maximo: 6 },
  argentino: { minimo: 2, maximo: 6 },
  europeo: { minimo: 3, maximo: 5 },
  portugues: { minimo: 3, maximo: 5 },
};

// Tabla de la zona y W.O.
export const PUNTOS_SERIE = { ganada: 2, perdida: 1, wo: 0 };
// W.O. de un equipo: pierde todos los partidos y cada jugador presente del rival suma estos puntos de ranking.
export const PUNTOS_RANKING_WO_EQUIPO = 18;

// Partidos de las series: al mejor de 5 sets.
export const MEJOR_DE_SERIE = 5;

// Pedirle el dobles al capitán (v0.87.0, engine/equipos/capitan.js). El capitán acepta si el equipo no pierde mucho: `nivelesDeDiferencia` es cuánto puede
// bajar, en niveles y sumando los partidos de la serie, la formación con el que lo pide contra la que él armaría.
export const PEDIDO_DE_DOBLES = {
  nivelesDeDiferencia: 3,
  textos: {
    aceptado: 'El capitán te puso en el dobles con {companero}.',
    yaJuega: 'El capitán ya te tenía en el dobles, con {companero}.',
    rechazado: 'El capitán eligió a {pareja} para el dobles.',
  },
};

// Cómo vive cada jugador jugar en equipo (rasgo oculto, aprobado por el usuario el 10/12/2026).
// reaccion: de -1 (se suelta) a 1 (se presiona). Pesa en los nervios de los puntos clave y en el estrés de
// cada serie; más cuanto más importa el partido. La cabeza achica el efecto (ver habilidadEfectiva) y
// jugar series lo va suavizando.
export const REACCION_EQUIPO = {
  reparto: { seSuelta: 0.55, neutro: 0.3, sePresiona: 0.15 },
  intensidad: { seSuelta: [-1, -0.35], neutro: [-0.15, 0.15], sePresiona: [0.35, 1] },
  nervios: 3, // niveles de más (o de menos) en los puntos clave, con reacción 1
  factorDecisivo: 1.7, // partido que define la serie (2-2, o match point en el play-off)
  factorPlayoff: 1.3,
  estresPorSerie: 3, // estrés que suma (o resta) cada serie, con reacción 1
  suavizadoPorSerie: 0.01, // cada serie acerca la reacción a 0
};
