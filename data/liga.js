// Liga de Equipos de FeTeMBA, según el reglamento del 2° semestre de 2026 que pasó el usuario
// (decisiones del 10/12/2026 en el registro del proyecto). Las fechas están en data/calendario.js.

import { DIVISIONES } from './ranking.js';

// Las categorías de la Liga son las divisiones del ranking: de Honor a 8va.
export const CATEGORIAS_LIGA = DIVISIONES;

// Sistema de serie de cada categoría.
export const SISTEMA_DE_CATEGORIA = {
  honor: 'copaDavis', primera: 'copaDavis',
  segunda: 'olimpico', tercera: 'olimpico', cuarta: 'olimpico',
  quinta: 'copaCiudad', sexta: 'copaCiudad', septima: 'copaCiudad', octava: 'copaCiudad',
};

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
};

// Lista de buena fe: mínimo y máximo de jugadores por equipo (el mínimo es lo que hace falta para jugar).
export const LISTA_BUENA_FE = {
  copaDavis: { minimo: 2, maximo: 6 },
  olimpico: { minimo: 3, maximo: 7 },
  copaCiudad: { minimo: 4, maximo: 8 },
};

// Tamaño con que los clubes suelen anotar a sus equipos (promedios de la lista de buena fe real de 2026).
export const TAMANIO_HABITUAL = {
  honor: 5, primera: 5, segunda: 6, tercera: 6, cuarta: 6, quinta: 7, sexta: 7, septima: 7, octava: 7,
};

export const EQUIPOS_POR_CLUB_Y_CATEGORIA = 2;

/** Un equipo se completa con jugadores de su categoría o de hasta tantas categorías más abajo. */
export const CATEGORIAS_PARA_COMPLETAR = 2;

/** Para anotar un equipo hacen falta tantos jugadores como el mínimo de la lista de su categoría o de hasta
 *  tantas más abajo (el núcleo). Si no, el equipo sería muy flojo para su categoría y no se anota. */
export const CATEGORIAS_DEL_NUCLEO = 1;
// Préstamos: de 2da a 8va, 1 jugador de otro club por equipo, si su club no tiene equipo en esa categoría.
export const CATEGORIAS_CON_PRESTAMO = ['segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'septima', 'octava'];
export const PRESTAMOS_POR_EQUIPO = 1;

// Regla FeTeMBA-TMT: con más de 2 categorías de diferencia, se juega como mucho 2 categorías por debajo
// de la del TMT (8va de FeTeMBA y 5ta de TMT: desde 7ma para arriba).
export const DIFERENCIA_MAXIMA_TMT = 2;

// Quiénes juegan la Liga: chance de anotarse cada semestre según la dedicación (escala del mundo: unos
// 70 equipos contra 266 reales). Los chicos de menos de 11, menos.
export const GANAS_DE_JUGAR_LIGA = { 2: 0.45, 3: 0.65, 4: 0.8, 5: 0.9 };
export const FACTOR_CHICOS_LIGA = { hastaEdad: 10, factor: 0.5 };

// Tabla de la zona y W.O.
export const PUNTOS_SERIE = { ganada: 2, perdida: 1, wo: 0 };
// W.O. de un equipo: pierde todos los partidos y cada jugador presente del rival suma estos puntos de ranking.
export const PUNTOS_RANKING_WO_EQUIPO = 18;

// Etapas: zonas de 4 (resto de 3) y pasan 2. Si una etapa tiene una sola zona, pasan 4 al play-off
// (semifinales); si hay 3 o menos equipos, pasan 2 (final). Simplificación para las categorías chicas.
export const FORMATO_LIGA = { tamanioZona: 4, pasan: 2, pasanConUnaZona: 4, mejorDe: 5 };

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
