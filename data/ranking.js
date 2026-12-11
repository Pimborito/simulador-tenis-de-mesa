// Ranking de la federación según la Normativa de Puntajes de FeTeMBA (julio 2024), que pasó el usuario.
// - Puntos por partido según la diferencia entre los puntajes publicados de los dos jugadores (tabla 4.3).
// - Cada competencia aplica su coeficiente al ganador y al perdedor (4.1).
// - El puntaje se acumula con decimales y se redondea al entero más cercano al publicar el ranking (4.1.1). Mínimo 0.
// - El puntaje no vence. Quien no juega 2 torneos seguidos queda inactivo: conserva el puntaje pero no figura.
// - Divisiones con los tamaños reales: Honor 24, 1ra 41, de 2da a 7ma 55 cada una y 8va el resto.
//   Honor queda fija en 24; las demás se escalan a la cantidad de rankeados del mundo con esas proporciones.
// - Un jugador nuevo entra con 500 puntos en 8va.

export const DIVISIONES = ['honor', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'septima', 'octava'];

export const NOMBRES_DIVISION = {
  honor: 'División de Honor', primera: '1ra', segunda: '2da', tercera: '3ra', cuarta: '4ta',
  quinta: '5ta', sexta: '6ta', septima: '7ma', octava: '8va',
};

// Tamaños reales de cada división en el ranking de activos (siempre así, confirmado por el usuario).
// null = el resto de los rankeados.
export const TAMANIOS_DIVISION = {
  honor: 24, primera: 41, segunda: 55, tercera: 55, cuarta: 55, quinta: 55, sexta: 55, septima: 55, octava: null,
};
// Rankeados del ranking real de referencia (Todo Competidor del 27/10/2026, 519 activos).
export const RANKEADOS_REFERENCIA = 519;

export const PUNTAJE_INICIAL_NUEVO = 500;

// Distribución real de puntajes del ranking de activos del 27/10/2026: [percentil desde arriba, puntaje].
// Se usa para que el mundo inicial arranque con la misma forma que el ranking real.
// Para actualizarla con un ranking nuevo, alcanza con reemplazar esta tabla.
export const DISTRIBUCION_REAL_PUNTAJES = [
  [0, 3403], [1, 3206], [2, 2518], [3, 2464], [4, 2321], [5, 2263], [6, 2206], [8, 2067], [10, 1970],
  [13, 1864], [16, 1740], [20, 1622], [25, 1470], [30, 1318], [35, 1226], [40, 1155], [45, 1088], [50, 1041],
  [55, 982], [60, 909], [65, 870], [70, 824], [75, 779], [80, 729], [85, 652], [90, 548], [95, 453], [100, 296],
];
export const FECHAS_PARA_INACTIVO = 2;
// Tabla de puntos base (×1) de la normativa. La 8va usa la misma tabla que el resto.
// hasta: diferencia máxima de puntaje del tramo.
// esperado: puntos cuando gana el de más puntaje. sorpresa: puntos cuando gana el de menos puntaje.
export const TABLA_PUNTOS = [
  { hasta: 24, esperado: 12, sorpresa: 12 },
  { hasta: 49, esperado: 11, sorpresa: 14 },
  { hasta: 74, esperado: 10, sorpresa: 16 },
  { hasta: 99, esperado: 9, sorpresa: 18 },
  { hasta: 149, esperado: 8, sorpresa: 22 },
  { hasta: 199, esperado: 7, sorpresa: 26 },
  { hasta: 299, esperado: 6, sorpresa: 30 },
  { hasta: 449, esperado: 4, sorpresa: 34 },
  { hasta: Infinity, esperado: 2, sorpresa: 38 },
];

// Coeficientes por competencia: ganado multiplica lo que suma el ganador, perdido lo que resta el perdedor.
// Todas las competencias oficiales suman al ranking. La Copa Ciudad y los eventos especiales fijan
// su coeficiente en las bases de cada torneo.
export const COEFICIENTES_COMPETENCIA = {
  todoCompetidor: { nombre: 'Súper Serie Todo Competidor', ganado: 1.5, perdido: 1 },
  menores: { nombre: 'Súper Serie Menores', ganado: 1, perdido: 1 },
  damasMaxis: { nombre: 'Súper Serie Damas y Maxis', ganado: 1.5, perdido: 1 },
  ligaIndividual: { nombre: 'Liga de Equipos (individuales)', ganado: 1.5, perdido: 1 },
  ligaDobles: { nombre: 'Liga de Equipos (dobles)', ganado: 0.5, perdido: 0.5 },
  grandSlam: { nombre: 'Grand Slam Todo Competidor', ganado: 2, perdido: 1 }, // reglamento de junio 2026, 6.3
};

// Cuántos torneos recientes se guardan por jugador para desempatar (4.1.3).
export const TORNEOS_PARA_DESEMPATE = 6;

// Carrera de Campeones (normativa 4.4): ranking de temporada por categoría según hasta dónde llegó
// cada jugador en cada torneo. Los primeros de cada categoría por edad y de División de Honor van al
// Campeonato Argentino (cuántos, en data/nacional.js). Se reinicia cada temporada.
// Los puntos van por "nivel" de resultado (escala deducida del PDF de la Carrera de Campeones 2026-2027,
// a revisar si aparece la normativa): 1 campeón, 2 final, 3 semifinal, 4 cuartos, 5 octavos, y así por
// ronda; los eliminados en zona siguen después de la última ronda de la llave (3º de zona y 4º de zona).
// En el Grand Slam la llave Elite B sigue la escala desde el nivel 6, y todo vale doble.
export const CARRERA_CAMPEONES = {
  puntosPorNivel: [38, 31, 25, 20, 16, 13, 10, 8, 6, 4, 3, 2, 1],
  multiplicadorGranSlam: 2,
  puntosPorWO: 1, // quien faltó a toda la fecha (normativa 4.4)
  guardadosAlCerrar: 20, // del orden final de cada categoría se guardan los primeros (alcanza para el Nacional)
};
