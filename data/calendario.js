// Calendario anual de la federación (FeTeMBA), tomado del calendario real de 2026 (primer semestre v6
// y segundo semestre v3, que pasó el usuario el 10/12/2026). Se repite cada año en las mismas semanas.
// La temporada va de julio a junio: el primer semestre del año cierra una temporada y el segundo abre
// la siguiente (por eso la Carrera de Campeones se cierra a mitad de año).
//
// Cada evento queda cargado aunque su parte del juego todavía no exista; `implementado` en TIPOS_EVENTO
// dice cuáles se juegan hoy. Para activar uno nuevo alcanza con programar su lógica y marcarlo.

export const SEMANAS_POR_ANIO = 52;
// Primera semana de la temporada (julio). Al terminar la semana anterior se cierra la temporada.
export const SEMANA_INICIO_TEMPORADA = 27;

export const TIPOS_EVENTO = {
  superSerieTC: { nombre: 'Súper Serie Todo Competidor', implementado: true },
  superSerieMenores: { nombre: 'Súper Serie Menores', implementado: true },
  superSerieMaxi: { nombre: 'Súper Serie Maxi', implementado: true },
  grandSlam: { nombre: 'Grand Slam', implementado: true },
  grandPrix: { nombre: 'Grand Prix de FeTeMBA (Menores y TC)', implementado: false, pendiente: 'formato' },
  ligaEquipos: { nombre: 'Liga de Equipos', implementado: true },
  copaClubes: { nombre: 'Copa de Clubes', implementado: false, pendiente: 'normativa, parte 4' },
  tmtProTour: { nombre: 'Torneo Pro Tour TMT', implementado: false, pendiente: 'normativa, parte 3 (entrada de jugadores nuevos)' },
  interescuelas: { nombre: 'Interescuelas', implementado: false, pendiente: 'arranque de la carrera' },
  cursoEntrenadores: { nombre: 'Curso de Entrenadores', implementado: false, pendiente: 'etapa entrenador' },
  capacitacion: { nombre: 'Capacitación y Training Camp con entrenador extranjero', implementado: false, pendiente: 'etapa entrenador' },
  libroPases: { nombre: 'Libro de pases', implementado: false, pendiente: 'cambio de club' },
};

// Fecha de 2026 (primer día del evento), tipo, detalle y datos propios del evento (en la Liga, la etapa).
const EVENTOS_2026 = [
  ['2026-01-02', 'libroPases', 'Apertura 1° libro de pases'],
  ['2026-02-28', 'tmtProTour', '1° Torneo Pro Tour TMT'],
  ['2026-03-07', 'cursoEntrenadores', 'Nivel 1, módulo 1: Iniciación al tenis de mesa'],
  ['2026-03-14', 'superSerieMenores', ''],
  ['2026-03-15', 'superSerieMaxi', ''],
  ['2026-03-28', 'superSerieTC', ''],
  ['2026-04-03', 'superSerieTC', 'Viernes, junto con la Liga'],
  ['2026-04-03', 'ligaEquipos', 'Fecha 1, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-04-11', 'cursoEntrenadores', 'Nivel 1, módulo 2: Fundamentos técnicos básicos'],
  ['2026-04-19', 'interescuelas', ''],
  ['2026-04-25', 'superSerieMenores', ''],
  ['2026-04-26', 'superSerieMaxi', ''],
  ['2026-05-01', 'superSerieTC', 'Viernes, junto con la Liga'],
  ['2026-05-01', 'ligaEquipos', 'Fecha 2, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-05-09', 'cursoEntrenadores', 'Nivel 1, módulo 3: Entrenador de club'],
  ['2026-05-10', 'interescuelas', ''],
  ['2026-05-16', 'superSerieTC', ''],
  ['2026-05-23', 'grandPrix', ''],
  ['2026-06-06', 'cursoEntrenadores', 'Nivel 1, módulo 4: Entrenador Nivel 1'],
  ['2026-06-07', 'interescuelas', ''],
  ['2026-06-13', 'ligaEquipos', 'Fecha 1, zonas campeonato', { etapa: 'campeonato' }],
  ['2026-06-20', 'grandSlam', 'Todo Competidor'],
  ['2026-06-27', 'ligaEquipos', 'Play-off', { etapa: 'playoff' }],
  ['2026-07-25', 'tmtProTour', '2° Torneo Pro Tour TMT'],
  ['2026-08-04', 'cursoEntrenadores', 'Nivel 1, módulo 1'],
  ['2026-08-08', 'superSerieMenores', ''],
  ['2026-08-09', 'superSerieMaxi', ''],
  ['2026-08-15', 'capacitacion', 'Capacitaciones de entrenadores y Training Camp de Menores'],
  ['2026-08-16', 'interescuelas', ''],
  ['2026-08-22', 'superSerieTC', ''],
  ['2026-08-29', 'ligaEquipos', 'Fecha 1, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-09-05', 'cursoEntrenadores', 'Nivel 2, módulo 2'],
  ['2026-09-13', 'interescuelas', ''],
  ['2026-09-19', 'superSerieMenores', ''],
  ['2026-09-20', 'superSerieMaxi', ''],
  ['2026-09-26', 'ligaEquipos', 'Fecha 2, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-10-10', 'grandSlam', 'Todo Competidor'],
  ['2026-10-24', 'ligaEquipos', 'Fecha 3, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-10-25', 'interescuelas', ''],
  ['2026-10-31', 'superSerieMaxi', ''],
  ['2026-11-15', 'interescuelas', ''],
  ['2026-11-21', 'ligaEquipos', 'Zonas campeonato', { etapa: 'campeonato' }],
  ['2026-11-28', 'superSerieTC', ''],
  ['2026-12-12', 'superSerieMenores', ''],
  ['2026-12-13', 'copaClubes', 'Play-off (junto con la Liga)'],
  ['2026-12-19', 'ligaEquipos', 'Play-off', { etapa: 'playoff' }],
];

/** Semana del año (1 a 52) de una fecha ISO. */
function semanaDeFecha(iso) {
  const fecha = new Date(`${iso}T12:00:00Z`);
  const inicio = Date.UTC(fecha.getUTCFullYear(), 0, 1);
  const diaDelAnio = Math.floor((fecha.getTime() - inicio) / 86400000);
  return Math.min(SEMANAS_POR_ANIO, Math.floor(diaDelAnio / 7) + 1);
}

export const EVENTOS_CALENDARIO = EVENTOS_2026.map(([fecha, tipo, detalle, datos = {}]) => ({
  fecha: fecha.slice(5), // mes-día; el año lo pone la partida
  semana: semanaDeFecha(fecha),
  tipo,
  detalle,
  ...datos,
}));

/** Nombre de la temporada (julio a junio) para un año y semana: por ejemplo '2026-2027'. */
export function nombreTemporada(anio, semana) {
  const inicio = semana >= SEMANA_INICIO_TEMPORADA ? anio : anio - 1;
  return `${inicio}-${inicio + 1}`;
}
