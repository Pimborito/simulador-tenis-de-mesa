// Ranking de la federación según la Normativa de Puntajes de FeTeMBA (julio 2024), que pasó el usuario.
// - Puntos por partido según la diferencia entre los puntajes publicados de los dos jugadores (tabla 4.3).
// - Cada competencia aplica su coeficiente al ganador y al perdedor (4.1).
// - El puntaje se acumula con decimales y se redondea al entero más cercano al publicar el ranking (4.1.1). Mínimo 0.
// - El puntaje no vence. Quien no juega 2 torneos seguidos queda inactivo: conserva el puntaje pero no figura.
// - División de Honor: los primeros 24. El resto de los rankeados se reparte en partes iguales de 1ra a 8va
//   (en la realidad son 50 por división; acá se adapta a la cantidad de jugadores del mundo).

export const DIVISIONES = ['honor', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'septima', 'octava'];

export const NOMBRES_DIVISION = {
  honor: 'División de Honor', primera: '1ra', segunda: '2da', tercera: '3ra', cuarta: '4ta',
  quinta: '5ta', sexta: '6ta', septima: '7ma', octava: '8va',
};

export const CUPO_HONOR = 24;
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
};

// Cuántos torneos recientes se guardan por jugador para desempatar (4.1.3).
export const TORNEOS_PARA_DESEMPATE = 6;
