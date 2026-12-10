// Calendario anual del circuito de la federación (FeTeMBA).
// 16 Súper Series por año: 8 de Todo Competidor, por división de ranking, y 8 por edades, donde se
// mezclan los niveles (dato del usuario, 10/12/2026). La Liga de Equipos se suma en la parte 4.
// La temporada va de marzo a diciembre (dato del usuario); las semanas exactas son aproximadas.
// Aparte hay 2 Grand Slam por año, con otro formato (pendiente: el usuario lo explica); en la Carrera
// de Campeones dan puntos dobles.

export const CALENDARIO_ES_PROVISORIO = true;

export const TIPOS_FECHA = {
  todoCompetidor: { nombre: 'Súper Serie Todo Competidor' },
  edades: { nombre: 'Súper Serie por edades' },
};

const SEMANAS = [10, 12, 15, 18, 20, 23, 26, 28, 31, 34, 36, 39, 42, 44, 47, 50];

export const SUPER_SERIES = SEMANAS.map((semana, i) => ({
  numero: Math.floor(i / 2) + 1,
  semana,
  tipo: i % 2 === 0 ? 'todoCompetidor' : 'edades',
}));
