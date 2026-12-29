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
  grandPrix: { nombre: 'Grand Prix (Menores y TC)', implementado: true },
  challenger: { nombre: 'Challenger (Menores y TC)', implementado: true },
  regionalAbierto: { nombre: 'Regional Abierto', implementado: true },
  ligaEquipos: { nombre: 'Liga de Equipos', implementado: true },
  copaClubes: { nombre: 'Copa de Clubes', implementado: true },
  campeonatoArgentino: { nombre: 'Campeonato Argentino (FATM)', implementado: true },
  abiertoRepublica: { nombre: 'Abierto de la República (FATM)', implementado: true },
  tmtProTour: { nombre: 'Torneo Pro Tour TMT', implementado: false, pendiente: 'normativa, parte 3 (entrada de jugadores nuevos)' },
  interescuelas: { nombre: 'Interescuelas', implementado: true },
  cursoEntrenadores: { nombre: 'Curso de Entrenadores', implementado: true },
  capacitacion: { nombre: 'Capacitación y Training Camp con entrenador extranjero', implementado: true },
  libroPases: { nombre: 'Libro de pases', implementado: true },
};

/** El año real del que salen las fechas: el día de la semana de cada una es el de ese año. */
export const ANIO_DEL_CALENDARIO = 2026;

// Fecha de 2026 (primer día del evento), tipo, detalle y datos propios del evento (en la Liga y la Copa, la
// etapa; entreSemana: se juega un día de semana a la noche, no el fin de semana; en los Regionales, la sede).
// Las Súper Series de FeTeMBA que valen como Regional Abierto están en data/rankingNacional.js.
const EVENTOS_2026 = [
  ['2026-01-02', 'libroPases', 'Apertura 1° libro de pases'],
  // Módulos de los cursos de entrenador: el Nivel 1 (4 módulos y una segunda edición del módulo 1) y el módulo 2 del Nivel 2 son reales;
  // el resto de los módulos de los niveles 2 y 3 son inventados, en fines de semana sin torneos grandes (ver data/entrenador.js).
  ['2026-01-17', 'cursoEntrenadores', 'Nivel 2, módulo 1 (inventado)'],
  ['2026-01-24', 'cursoEntrenadores', 'Nivel 3, módulo 1 (inventado)'],
  ['2026-02-21', 'cursoEntrenadores', 'Nivel 2, módulo 3 (inventado)'],
  ['2026-03-21', 'cursoEntrenadores', 'Nivel 2, módulo 4 (inventado)'],
  ['2026-07-11', 'cursoEntrenadores', 'Nivel 3, módulo 2 (inventado)'],
  ['2026-07-18', 'cursoEntrenadores', 'Nivel 3, módulo 3 (inventado)'],
  ['2026-11-07', 'cursoEntrenadores', 'Nivel 3, módulo 4 (inventado)'],
  ['2026-07-01', 'libroPases', 'Apertura 2° libro de pases (inventada: antes de la Liga del 2° semestre)'],
  ['2026-02-28', 'tmtProTour', '1° Torneo Pro Tour TMT'],
  ['2026-02-15', 'challenger', 'Del 15 al 17 de febrero (la sede se sortea entre las afiliadas)'],
  ['2026-03-07', 'cursoEntrenadores', 'Nivel 1, módulo 1: Iniciación al tenis de mesa'],
  ['2026-03-14', 'superSerieMenores', ''],
  ['2026-03-15', 'superSerieMaxi', ''],
  ['2026-03-28', 'superSerieTC', ''],
  ['2026-04-03', 'superSerieTC', 'Viernes, junto con la Liga'],
  ['2026-04-03', 'ligaEquipos', 'Fecha 1, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-04-11', 'cursoEntrenadores', 'Nivel 1, módulo 2: Fundamentos técnicos básicos'],
  ['2026-04-18', 'capacitacion', 'Capacitación de entrenadores de otoño'],
  ['2026-04-19', 'interescuelas', ''],
  ['2026-04-25', 'superSerieMenores', ''],
  ['2026-04-26', 'superSerieMaxi', ''],
  ['2026-05-01', 'superSerieTC', 'Viernes, junto con la Liga'],
  ['2026-05-01', 'ligaEquipos', 'Fecha 2, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-05-08', 'challenger', 'Del 8 al 10 de mayo (la sede se sortea entre las afiliadas)'],
  ['2026-05-09', 'cursoEntrenadores', 'Nivel 1, módulo 3: Entrenador de club'],
  ['2026-05-10', 'interescuelas', ''],
  ['2026-05-16', 'superSerieTC', ''],
  ['2026-05-23', 'grandPrix', 'Del 23 al 25 de mayo (la sede se sortea entre las afiliadas)'],
  ['2026-06-06', 'cursoEntrenadores', 'Nivel 1, módulo 4: Entrenador Nivel 1'],
  ['2026-06-07', 'interescuelas', ''],
  ['2026-06-13', 'challenger', 'Del 13 al 15 de junio (la sede se sortea entre las afiliadas)'],
  ['2026-06-13', 'ligaEquipos', 'Fecha 1, zonas campeonato', { etapa: 'campeonato' }],
  ['2026-06-20', 'grandSlam', 'Todo Competidor'],
  ['2026-06-27', 'ligaEquipos', 'Play-off', { etapa: 'playoff' }],
  ['2026-07-22', 'campeonatoArgentino', '71° Campeonato Argentino, del 22 al 26 de julio (la sede rota cada año)'],
  ['2026-07-25', 'tmtProTour', '2° Torneo Pro Tour TMT'],
  ['2026-08-04', 'cursoEntrenadores', 'Nivel 1, módulo 1'],
  ['2026-08-08', 'superSerieMenores', ''],
  ['2026-08-09', 'superSerieMaxi', ''],
  ['2026-08-15', 'capacitacion', 'Capacitaciones de entrenadores y Training Camp de Menores'],
  ['2026-08-16', 'interescuelas', ''],
  ['2026-08-22', 'superSerieTC', ''],
  ['2026-08-29', 'ligaEquipos', 'Fecha 1, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-09-04', 'grandPrix', 'Del 4 al 6 de septiembre (la sede se sortea entre las afiliadas)'],
  ['2026-09-05', 'cursoEntrenadores', 'Nivel 2, módulo 2'],
  ['2026-09-13', 'interescuelas', ''],
  ['2026-09-19', 'superSerieMenores', ''],
  ['2026-09-20', 'superSerieMaxi', ''],
  ['2026-09-26', 'ligaEquipos', 'Fecha 2, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-10-10', 'grandSlam', 'Todo Competidor'],
  ['2026-10-17', 'capacitacion', 'Capacitación de entrenadores de primavera'],
  ['2026-10-23', 'challenger', 'Del 23 al 25 de octubre (la sede se sortea entre las afiliadas)'],
  ['2026-10-24', 'ligaEquipos', 'Fecha 3, zonas clasificación', { etapa: 'clasificacion' }],
  ['2026-10-25', 'interescuelas', ''],
  ['2026-10-31', 'superSerieMaxi', ''],
  ['2026-11-15', 'interescuelas', ''],
  ['2026-11-21', 'ligaEquipos', 'Zonas campeonato', { etapa: 'campeonato' }],
  ['2026-11-28', 'superSerieTC', ''],
  ['2026-12-05', 'abiertoRepublica', 'Del 5 al 8 de diciembre, en el CeNARD (Buenos Aires)'],
  ['2026-12-12', 'superSerieMenores', ''],
  ['2026-12-19', 'ligaEquipos', 'Play-off', { etapa: 'playoff' }],
];

// Copa de Clubes: la fase regular se juega entre semana a la noche, de local y visitante, con fechas que arma
// el fixture (en la realidad, de abril a junio la Etapa 1 y de septiembre a noviembre la Etapa 2). Las fechas
// de la fase regular son del juego (una cada 2 semanas, los martes); el play-off es el real.
const COPA_2026 = [
  ['2026-04-07', 'copaClubes', 'Etapa 1, fecha 1 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-04-21', 'copaClubes', 'Etapa 1, fecha 2 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-05-05', 'copaClubes', 'Etapa 1, fecha 3 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-05-19', 'copaClubes', 'Etapa 1, fecha 4 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-06-02', 'copaClubes', 'Etapa 1, fecha 5 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-06-16', 'copaClubes', 'Etapa 1, fecha 6 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-06-30', 'copaClubes', 'Etapa 1, fecha 7 (zonas geográficas)', { etapa: 'etapa1', entreSemana: true }],
  ['2026-09-08', 'copaClubes', 'Etapa 2, fecha 1 (zonas A, B y C)', { etapa: 'etapa2', entreSemana: true }],
  ['2026-09-22', 'copaClubes', 'Etapa 2, fecha 2 (zonas A, B y C)', { etapa: 'etapa2', entreSemana: true }],
  ['2026-10-06', 'copaClubes', 'Etapa 2, fecha 3 (zonas A, B y C)', { etapa: 'etapa2', entreSemana: true }],
  ['2026-10-20', 'copaClubes', 'Etapa 2, fecha 4 (zonas A, B y C)', { etapa: 'etapa2', entreSemana: true }],
  ['2026-11-03', 'copaClubes', 'Etapa 2, fecha 5 (zonas A, B y C)', { etapa: 'etapa2', entreSemana: true }],
  ['2026-11-17', 'copaClubes', 'Reclasificación', { etapa: 'reclasificacion', entreSemana: true }],
  ['2026-12-13', 'copaClubes', 'Play-off (junto con la Liga)', { etapa: 'playoff' }],
];

// Regionales Abiertos de las otras afiliadas que tienen padrón en el juego (planilla del Ranking Nacional 2026).
// Los de afiliadas que el juego no tiene (Neuquén, Río Negro, Santa Cruz y Misiones) no se juegan.
const REGIONALES_2026 = [
  ['2026-04-11', 'regionalAbierto', 'Mendoza', { sede: 'fmtm' }],
  ['2026-05-02', 'regionalAbierto', 'Salta', { sede: 'astm' }],
  ['2026-05-02', 'regionalAbierto', 'Rosario', { sede: 'asateme' }],
  ['2026-06-27', 'regionalAbierto', 'Córdoba', { sede: 'fecoteme' }],
  ['2026-08-15', 'regionalAbierto', 'Santiago del Estero', { sede: 'antm' }],
  ['2026-10-10', 'regionalAbierto', 'Mendoza', { sede: 'fmtm' }],
  ['2026-10-17', 'regionalAbierto', 'Rosario', { sede: 'asateme' }],
];

/** Semana del año (1 a 52) de una fecha ISO (también la usan los calendarios de afuera). */
export function semanaDeFecha(iso) {
  const fecha = new Date(`${iso}T12:00:00Z`);
  const inicio = Date.UTC(fecha.getUTCFullYear(), 0, 1);
  const diaDelAnio = Math.floor((fecha.getTime() - inicio) / 86400000);
  return Math.min(SEMANAS_POR_ANIO, Math.floor(diaDelAnio / 7) + 1);
}

export const EVENTOS_CALENDARIO = [...EVENTOS_2026, ...COPA_2026, ...REGIONALES_2026].sort((a, b) => a[0].localeCompare(b[0])).map(([fecha, tipo, detalle, datos = {}]) => ({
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
