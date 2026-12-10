// Ranking de la federación (decisiones del 10/12/2026, registro del proyecto).
// - Puntos por partido según la diferencia de puntaje entre los dos jugadores.
// - El ganador suma el valor de la tabla × 1,5; el perdedor resta × 1.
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
export const FACTOR_GANADOR = 1.5;
export const FACTOR_PERDEDOR = 1;

// TABLA PROVISORIA, a reemplazar por la tabla real de la federación (la consigue el usuario).
// hasta: diferencia máxima de puntaje del tramo.
// esperado: puntos cuando gana el de más puntaje. sorpresa: puntos cuando gana el de menos puntaje.
export const TABLA_PUNTOS = [
  { hasta: 24, esperado: 8, sorpresa: 8 },
  { hasta: 49, esperado: 7, sorpresa: 10 },
  { hasta: 99, esperado: 6, sorpresa: 13 },
  { hasta: 149, esperado: 5, sorpresa: 16 },
  { hasta: 199, esperado: 4, sorpresa: 20 },
  { hasta: 299, esperado: 3, sorpresa: 25 },
  { hasta: 399, esperado: 2, sorpresa: 30 },
  { hasta: 499, esperado: 1, sorpresa: 35 },
  { hasta: Infinity, esperado: 0, sorpresa: 40 },
];
export const TABLA_ES_PROVISORIA = true;

// Qué torneos suman al ranking. A confirmar con el usuario si los torneos por edad también suman.
export const SUMAN_RANKING = { todoCompetidor: true, edad: true };
