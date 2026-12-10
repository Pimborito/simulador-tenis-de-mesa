// Calendario anual del circuito de la federación (FeTeMBA).
// 16 Súper Series por año: 8 de Todo Competidor, por división de ranking, y 8 por edades, donde se
// mezclan los niveles (dato del usuario, 10/12/2026). La Liga de Equipos se suma en la parte 4.
// Las semanas son aproximadas (temporada de marzo a noviembre) y están a verificar.
// granSlam: en los Grand Slam la Carrera de Campeones da puntos dobles; falta saber cuáles son.

export const CALENDARIO_ES_PROVISORIO = true;

export const TIPOS_FECHA = {
  todoCompetidor: { nombre: 'Súper Serie Todo Competidor' },
  edades: { nombre: 'Súper Serie por edades' },
};

const SEMANAS = [10, 12, 14, 17, 19, 21, 24, 26, 28, 31, 33, 35, 38, 40, 42, 45];

export const SUPER_SERIES = SEMANAS.map((semana, i) => ({
  numero: Math.floor(i / 2) + 1,
  semana,
  tipo: i % 2 === 0 ? 'todoCompetidor' : 'edades',
  granSlam: false,
}));
