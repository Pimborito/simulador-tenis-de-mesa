// Liga de Equipos de FeTeMBA, según el reglamento del 2° semestre de 2026 que pasó el usuario
// (decisiones del 10/12/2026 en el registro del proyecto). Las fechas están en data/calendario.js; los
// sistemas de serie, la tabla y el W.O., en data/series.js (los comparte con la Copa de Clubes).

import { DIVISIONES } from './ranking.js';

// Las categorías de la Liga son las divisiones del ranking: de Honor a 8va.
export const CATEGORIAS_LIGA = DIVISIONES;

// Sistema de serie de cada categoría.
export const SISTEMA_DE_CATEGORIA = {
  honor: 'copaDavis', primera: 'copaDavis',
  segunda: 'olimpico', tercera: 'olimpico', cuarta: 'olimpico',
  quinta: 'copaCiudad', sexta: 'copaCiudad', septima: 'copaCiudad', octava: 'copaCiudad',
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

// Etapas: zonas de 4 (resto de 3) y pasan 2. Si una etapa tiene una sola zona, pasan 4 al play-off
// (semifinales); si hay 3 o menos equipos, pasan 2 (final). Simplificación para las categorías chicas.
export const FORMATO_LIGA = { tamanioZona: 4, pasan: 2, pasanConUnaZona: 4 };
