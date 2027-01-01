// Etapa entrenador (v0.26): cursos de entrenador, escalera (ayudante, entrenador principal), alumnos, scouting y
// prestigio. Valores del juego; lo que dice la realidad está aclarado en cada bloque. Se editan sin tocar la lógica.

// Cursos de entrenador. Real: los niveles siguen el esquema internacional (Nivel 1 iniciación, Nivel 2
// perfeccionamiento, Nivel 3 alto rendimiento; cada uno pide el anterior y horas de práctica) y el Nivel 1 de FeTeMBA tiene
// 4 módulos (Calendario de 2026). Los módulos de los niveles 2 y 3 en el calendario, la práctica que piden y lo que dan
// son del juego. Cada módulo es un fin de semana (ver FRANJAS_DEL_MODULO). Lo normal: un jugador arranca con el nivel 1;
// los niveles 2 y 3 se hacen ya como entrenador y abren la Selección y los torneos internacionales.
export const CURSOS = {
  modulosPorNivel: 4,
  niveles: {
    1: { nombre: 'Entrenador Nivel 1', alcance: 'Iniciación', edadMinima: 16, requiere: null, practicaMinima: 0 },
    2: { nombre: 'Entrenador Nivel 2', alcance: 'Perfeccionamiento', edadMinima: 18, requiere: 1, practicaMinima: 120 }, // franjas de práctica
    3: { nombre: 'Entrenador Nivel 3', alcance: 'Alto rendimiento', edadMinima: 21, requiere: 2, practicaMinima: 500 },
  },
  // Un módulo se lleva sábado y domingo a la mañana: esas franjas no se entrena ni se juega.
  franjasDelModulo: [['sabado', 'manana'], ['sabado', 'tarde'], ['domingo', 'manana']],
  // Lo que da cada nivel al completarlo: lectura táctica y nivel como profe (ver NIVEL_DE_ENTRENADOR).
  porNivel: { 1: { lecturaTactica: 2, nivelDeProfe: 2, cumplePlan: 0.04 }, 2: { lecturaTactica: 3, nivelDeProfe: 4, cumplePlan: 0.04 }, 3: { lecturaTactica: 4, nivelDeProfe: 6, cumplePlan: 0.04 } },
  // Lo que habilitan (ver engine/entrenador/cursos.js, puedeSerTecnicoDe).
  alcances: { 2: ['seleccionJuvenil'], 3: ['seleccionJuvenil', 'seleccionMayor', 'torneosInternacionales'] },
  // Capacitaciones y Training Camp con entrenador extranjero (calendario real): un fin de semana que suma contactos y
  // algo de lectura táctica, sin pedir nivel.
  capacitacion: { lecturaTactica: 0.6, contactos: 1 },
};

// Rol en el club y escalera. Se empieza de ayudante del profe principal (lo normal al pasar a entrenador); con la
// práctica, los cursos y la reputación llegan ofertas de principal en el mismo club o en otro.
export const ROLES = {
  ayudante: {
    nombre: 'Ayudante', cupo: 2, edadMaximaAlumno: 17, practicaPorSemana: 6,
    sueldo: 1, // multiplica ENTRENADOR.sueldoSemanalBase (data/economia.js)
    accionesPorSemana: 8,
  },
  principal: {
    nombre: 'Entrenador principal', cupoBase: 6, cupoPorNivel: 2, practicaPorSemana: 8,
    sueldo: 1.8,
    accionesPorSemana: 5,
  },
};

// Cuánto tarda en llegar una oferta de principal: semanasMinimas en el rol de ayudante, menos lo que sacan los cursos y la
// práctica de antes (clases dadas como jugador), sin bajar de la mínima. La oferta se decide cada vez que se abre el
// libro de pases (dos por año), solo entre los clubes a los que les cumple lo que piden (data/puestoDePrincipal.js).
export const ESCALERA = {
  semanasMinimas: 156, // unos 3 años sin cursos ni práctica
  reduccionPorNivel: 26, // semanas por cada nivel de curso
  franjasPorSemanaDePractica: 8, // las franjas de práctica de antes se pasan a semanas con esto
  minimaAbsoluta: 52,
  // propioClub: la chance de que su club le ofrezca el puesto con una relación normal con el principal; con `alcance` puntos más o menos que la
  // relación inicial llega al máximo que suma o resta (medido v0.140.0 en dos años y medio o más: trabajando bien queda entre 66 y 85; atendiendo a los chicos sin hacerle caso, en 63; haciendo lo mínimo, entre 35 y 50).
  // Otros clubes: en cada libro de pases se fijan en él `clubesAfuera`, y cada uno lo llama con `base`, más hasta `porRelacion` cuando mejor se lleva con sus alumnos, más el prestigio.
  oferta: { propioClub: { normal: 0.5, porRelacion: 0.25, alcance: 15 }, base: 0.15, porRelacion: 0.25, porPrestigio: 0.006, maximo: 0.7, clubesAfuera: 2 },
  // Si el club ya tiene principal que se queda, el usuario lo reemplaza (el otro se va a otro club).
};

// Alumnos: el ayudante cuida a unos chicos que le asigna el principal; el principal tiene a todo el grupo.
export const ALUMNOS = {
  relacionInicial: { media: 50, desvio: 10 }, // con un alumno nuevo
  relacion: { porPedidoAceptado: 0.8, porPedidoRechazado: -0.3, porCharla: 1.2, porVideo: 0.6, porSemanaSinNoticias: -0.05 },
  // Cuánto cumple el alumno el plan del time-out (ver engine/entrenador/timeout.js): sube con la relación y con lo
  // que sabe el entrenador.
  cumplePlan: { base: 0.35, porRelacion: 0.004, porLectura: 0.003, maximo: 0.95 },
  estresDeAlerta: 70, // desde acá el estrés se avisa (y se puede dar una charla o derivar al psicólogo)
  // Un alumno cuenta como formado cuando lleva tanto con el entrenador y llegó a este nivel.
  formado: { semanas: 52, nivel: 55 },
  edadMinimaParaPedir: 15,
};

// El entrenador en el banco (v0.42): lo que puede hacer mientras sigue un partido de su alumno en vivo.
export const EN_VIVO = {
  timeOutsPorPartido: 1, // como en la realidad: uno por jugador por partido
};

// Presencia del entrenador en las competencias de sus alumnos (v0.45): estar cuesta una acción y el viaje, que paga el entrenador
// (el alumno no lo paga). Sin él, el alumno juega igual con el plan previo pero lo cumple menos (`factorAusente` multiplica lo que
// cumple), no hay time-out ni coucheo. Solo en las `importantes` se puede seguir un partido en vivo, y uno por ronda (un solo banco).
export const PRESENCIA = {
  acciones: 1,
  factorAusente: 0.6,
  enVivoPorEvento: 3, // partidos que alcanza a seguir en un mismo evento, nunca dos de la misma ronda
  // Lo que hace el decisor automático desde el banco: time-out al ir tantos puntos abajo; entre sets calma desde ese estrés y motiva por debajo de ese ánimo.
  automatico: { puntosParaTimeOut: 4, estresParaCalmar: 55, animoParaMotivar: 50 },
  // Cuántos viajes de scouting (ENTRENADOR.viajeDeScouting) cuesta ir: la Liga y la Copa son en clubes de la zona.
  viajes: { porDefecto: 1, ligaEquipos: 0.5, copaClubes: 0.5, campeonatoArgentino: 2, abiertoRepublica: 2, grandSlam: 2 },
  // Dónde se juega cada tipo de evento, para saber cuáles se pueden combinar en la misma semana (v0.48). 'zona': en la zona del entrenador
  // (Buenos Aires: se combinan entre sí); 'delEvento': la sede del evento del calendario (un Regional, en la provincia de esa afiliada);
  // 'sinDefinir': la sede se sortea al jugarse (Grand Prix, Challenger) o rota cada año (Campeonato Argentino): no se sabe antes y no bloquea.
  // Dos competencias con lugar conocido y distinto (otra afiliada = otra provincia) no se pueden ir a las dos: el motor no reconoce distancias
  // fuera de AMBA, pero sí la provincia de cada afiliada (AFILIADAS de data/nacional.js).
  lugares: { porDefecto: 'zona', regionalAbierto: 'delEvento', grandPrix: 'sinDefinir', challenger: 'sinDefinir', campeonatoArgentino: 'sinDefinir' },
  importantes: ['ligaEquipos', 'copaClubes', 'campeonatoArgentino', 'abiertoRepublica', 'grandSlam', 'superSerieTC', 'superSerieMenores', 'superSerieMaxi'],
  // Tipos de evento en que juegan los alumnos y a los que se puede ir (los cursos, el libro de pases, etc. no).
  conPartidos: ['superSerieTC', 'superSerieMenores', 'superSerieMaxi', 'grandSlam', 'grandPrix', 'challenger', 'regionalAbierto', 'ligaEquipos', 'copaClubes', 'campeonatoArgentino', 'abiertoRepublica', 'interescuelas'],
};

// Coucheo entre sets (v0.42): una cosa por pausa. Todo escala con lo que el alumno cumple al entrenador (planDelEntrenador.cumple: relación,
// lectura táctica y cursos). Los efectos duran el resto del partido; el empuje de motivar se enfría a la mitad en cada pausa.
export const COUCHEO = {
  tipos: ['indicacion', 'motivar', 'calmar'],
  // Calmar: baja los nervios en los puntos clave; sirve más cuanto más estrés trae (desde estresMinimo casi no hace nada).
  calmar: { nervios: 2.4, estresMinimo: 20, estresPleno: 80 },
  // Motivar: suma habilidad en todos los golpes; sirve más al desanimado. Con estrés alto, la presión extra lo pone peor.
  motivar: { empuje: 1.2, animoPleno: 30, animoNulo: 90, estresDePresion: 60, presion: 1.6 },
  enfriamientoDelEmpuje: 0.5,
};

// Acciones de la semana del entrenador: cada una gasta del tiempo libre (ver ROLES.accionesPorSemana).
export const ACCIONES = {
  charla: { costo: 1 }, // estrés -6, ánimo +3, relación +
  familia: { costo: 1 }, // v0.177.0: estar con su pareja y sus hijos
  psicologo: { costo: 1 }, // deriva al alumno: estrés -14
  kinesiologia: { costo: 1 }, // deriva al alumno a una sesión de kinesiología (v0.39)
  video: { costo: 1 }, // análisis de video del alumno: lectura táctica
  publicar: { costo: 1 }, // publicar en sus redes (v0.41): amplía el alcance y cumple lo que piden los sponsors; hasta REDES.publicar.maximoPorSemana por semana
  scouting: { costo: 2 }, // ir a ver a un chico
  convocar: { costo: 1 }, // técnico de la Selección: la lista de convocados a un selectivo o la alineación de un torneo
  mirarSeleccionable: { costo: 2 }, // técnico de la Selección: ir a ver a un jugador para convocarlo
};

// Nivel del entrenador como profe (lo que aporta a la calidad de la sesión: 0,7 + nivel/100 × 0,6): sale del nivel que
// tuvo como jugador, la lectura táctica y los cursos (la práctica solo cuenta para poder anotarse a los cursos).
export const NIVEL_DE_ENTRENADOR = { base: 20, porNivelComoJugador: 0.22, porLecturaTactica: 0.1, minimo: 20, maximo: 95 };

// Scouting de talentos: cada observación achica el error con que se estima el potencial. Se ve a chicos de hasta 17 años
// de otros clubes y del Interescuelas/TMT; el informe da un rango de potencial (techo medio estimado).
export const SCOUTING = {
  candidatos: 8, // chicos que se pueden mirar cada semana
  edadMaxima: 17,
  errorInicial: 16, // desvío del potencial con una sola mirada
  observacionesMaximasUtiles: 8,
  reducePorLectura: 0.004, // la lectura táctica achica el error
  // Reclutar a un chico: acepta según el club (más nivel que el suyo) y el prestigio; si ya compite en la federación
  // hay que esperar al libro de pases.
  // Los lugares para reclutar son aparte del grupo que le da el club (v0.102.1): los que ocupan los chicos que trajo él. Suben con el nivel de curso.
  reclutar: { lugares: 3, lugaresPorNivel: 1, base: 0.25, porPrestigio: 0.005, porNivelDelClub: 0.02, maximo: 0.9, minimo: 0.05 },
};

// Prestigio del entrenador (0 a 100): lo que ganan sus alumnos. Cada título suma según el tipo y baja de a poco.
export const PRESTIGIO = {
  porTitulo: {
    superSeries: 0.4, tmt: 0.05, interescuelas: 0.1, ligaEquipos: 0.6, copaClubes: 0.4, nacionales: 4, abiertos: 2, europa: 3,
    grandSlam: 2, grandSlamEliteB: 0.8, grandSlamCampeonato: 0.6, grandSlamChallenger: 0.4, grandSlamQually: 0.3, grandSlamPreQually: 0.2, // sus seis llaves (v0.95.0)
  },
  porPodio: 0.15,
  porAlumnoFormado: 1,
  bajaPorSemana: 0.004, // parte que baja por semana
  /**
   * Hasta acá cada logro suma entero; de ahí para arriba, cada vez menos cuanto más cerca está de 100 (v0.136.0): a mitad de camino, la mitad. Medido con el decisor
   * automático en cuatro carreras de 20 años: se quedan entre 55 y 71 de promedio y tocan hasta 84; pasar de 90 es para el que gana mucho y seguido.
   */
  sumaEnteroHasta: 50,
  inicial: { porReputacionDeJugador: 0.3 }, // lo que arrastra de su reputación local como jugador
};

// El retiro del entrenador está en data/retiro.js.
