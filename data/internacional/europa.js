// Mirandela y las ligas de Europa (v0.23; registro del proyecto: Decisiones y Mundo real, 11/12/2026). Se edita sin
// tocar la lógica (engine/internacional/mirandela.js, mercadoEuropa.js y ligasEuropa.js).
//
// Datos reales (Mundo real): el CTM Mirandela (Portugal) es la base de entrenamiento de la Selección. En 2021 hubo una
// concentración de casi 3 meses, con mayores y juveniles juntos, antes del Preolímpico. Varios seleccionados viven ahí
// mientras juegan las ligas de Portugal y Francia. Según el usuario, viven allá unos 6, de 22 a 26 años, y otros 6 a 8
// chicos de 16 a 19 años van por medio año y vuelven.
// Portugal 2025/26: la 1ª Divisão masculina tiene 22 jornadas de fase regular, bajan 2 a la Divisão de Honra y la final
// del play-off es al mejor de 3 encuentros (Sporting campeón por 11.ª vez seguida, contra São Roque). En damas,
// semifinales y final al mejor de 3 (Sporting, CTM Mirandela y GDCS Juncal arriba). Francia 2025/26: la Pro A
// masculina tiene 18 jornadas, semifinales de ida y vuelta (acá, al mejor de 3 encuentros) y final a un encuentro
// (SPO Rouen campeón, contra GV Hennebont).
// Lo demás es aproximado: tamaños de las divisiones, niveles, planteles y los clubes marcados con real: false, que son
// genéricos por ciudad hasta cargar los reales (ver Pendientes).

// El centro: CTM Mirandela. Todos los argentinos que están en Europa (los que viven allá y los concentrados) entrenan
// ahí. sparringMinimo: nivel del grupo de entrenamiento aunque haya pocos argentinos (los del club y los que pasan);
// con más argentinos fuertes, el sparring es el promedio de los mejores. profe: el entrenador del centro.
export const CENTRO_MIRANDELA = {
  nombre: 'CTM Mirandela',
  ciudad: 'Mirandela',
  pais: 'portugal',
  sparringMinimo: { m: 84, f: 80 },
  mejoresParaElSparring: 6,
  profe: { nombre: 'Cuerpo técnico del CTM Mirandela', nivel: 90, especialidad: 'tecnica', caracter: 'exigente', estiloQueForma: 'atacante' },
};

// La semana en Mirandela: doble turno de lunes a viernes (la mañana más suave, de técnica; la tarde normal, o fuerte
// en las concentraciones), físico el sábado a la mañana, análisis de video el domingo y el resto descanso. Los chicos
// que todavía van a la escuela la siguen a distancia dos mañanas por semana.
export const SEMANA_EN_MIRANDELA = {
  intensidadManana: 'suave',
  intensidadTarde: 'normal',
  intensidadTardeConcentracion: 'fuerte',
  mananasDeEstudio: ['martes', 'jueves'],
  edadEscolar: 18,
};

// Vivir afuera: las primeras semanas se extraña (estrés por semana, más cuanto más chico) y el ánimo baja un poco.
// estresPorEdad: [edad, estrés por semana] (se interpola).
export const VIDA_AFUERA = {
  semanasDeAdaptacion: 10,
  estresPorEdad: [[16, 2.5], [19, 1.6], [23, 0.8], [30, 0.4]],
  animoPorSemana: -0.5,
};

// Concentraciones de la Selección en Mirandela, antes de los torneos grandes de mayores y juveniles. antesDe: el torneo
// (un continental de data/internacional/continentales.js o un tipo del circuito de data/internacional/circuito.js).
// torneo: cómo lo nombra el cuerpo técnico ("el ..."). semanas: cuántas antes. categorias: de la Selección (data/internacional/seleccion.js), en las dos ramas.
// juveniles: en las largas se suman los chicos de la Selección Sub-19 desde esa edad, como en 2021.
// aceptan: chance de que vaya un convocado del mundo según su dedicación (el que vive afuera ya está ahí).
export const CONCENTRACIONES = [
  { antesDe: { continental: 'juegosPanamericanos' }, nombre: 'Concentración para los Juegos Panamericanos', torneo: 'torneo de los Juegos Panamericanos', semanas: 12, categorias: ['mayores'], juveniles: { categoria: 'sub19', edadMinima: 16 } },
  { antesDe: { circuito: 'mundial' }, nombre: 'Concentración para el Mundial', torneo: 'Mundial', semanas: 3, categorias: ['mayores'] },
  { antesDe: { continental: 'panamericanoJuvenil' }, nombre: 'Concentración para el Panamericano Juvenil', torneo: 'Panamericano Juvenil', semanas: 3, categorias: ['sub19', 'sub15'], edadMinima: 15 },
  { antesDe: { continental: 'panamericanoMayores' }, nombre: 'Concentración para el Panamericano', torneo: 'Panamericano', semanas: 4, categorias: ['mayores'] },
];
export const ACEPTAN_CONCENTRACION = { 2: 0.3, 3: 0.6, 4: 0.85, 5: 0.95 };

// Viajes: el de ida a Europa (y el de vuelta para jugar algo en Argentina) cansa como uno del circuito; cada partido de
// visitante de la liga cansa según el país (desde Mirandela, Francia queda lejos). Costos para la economía (como
// COSTO_DEL_TORNEO en data/internacional/circuito.js).
export const VIAJES_EUROPA = {
  cansancioIda: 15,
  cansancioVisitante: { portugal: 3, francia: 7 },
  costoVuelta: 1800,
};

// Temporada europea (aproximado, con las cantidades reales de jornadas). Las jornadas van en estas semanas; una liga
// con menos fechas las reparte entre ellas. Play-off: semifinales y final, cada una al mejor de los encuentros que
// diga la liga, en estas semanas (si se define antes, no se juegan las que sobran). En cierre: ascensos y descensos.
export const TEMPORADA_EUROPA = {
  semanaInicio: 37,
  jornadas: [38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  semanasSemifinal: [17, 18, 19],
  semanasFinal: [21, 22, 23],
  cierre: 26,
};

// Sistemas de serie de las ligas (data/series.js): 'europeo' (3 jugadores, 5 singles, gana el que llega a 3) y
// 'portugues' (3 jugadores con dobles, 7 partidos, gana el que llega a 4).
// Divisiones de cada liga, por rama, de arriba hacia abajo. Cada una:
// - equipos: lista de clubes (el primero, el más fuerte al empezar). real: false = genérico por ciudad. filial: equipo B
//   de un club que juega más arriba (no puede subir).
// - nivel: [nivel del mejor jugador del equipo más flojo, del más fuerte] (escala del juego; el puesto 300 del mundo
//   anda por 84,5 en caballeros y 83 en damas). Los demás del plantel van bajando de a caida niveles.
// - sistema y sistemaPlayoff; playoff: { equipos, semifinal: encuentros, final: encuentros } o null (título por tabla).
// - bajan: cuántos descienden a la división de abajo (y suben otros tantos de ella).
// - sueldo: euros por mes de un extranjero (para la economía).
export const LIGAS_EUROPA = {
  portugal: {
    nombre: 'Portugal',
    m: [
      {
        clave: 'primera', nombre: '1ª Divisão', nivel: [80, 90], caida: 2, sistema: 'portugues', sistemaPlayoff: 'europeo',
        playoff: { equipos: 4, semifinal: 3, final: 3 }, bajan: 2, sueldo: 1200,
        equipos: [
          { nombre: 'Sporting CP' }, { nombre: 'CD São Roque' }, { nombre: 'CD 1.º de Maio' }, { nombre: 'CTM Mirandela' },
          { nombre: 'AD Galomar' }, { nombre: 'Equipo de Oporto', real: false }, { nombre: 'Equipo de Braga', real: false },
          { nombre: 'Equipo de Coimbra', real: false }, { nombre: 'Equipo de Lisboa', real: false }, { nombre: 'Equipo de Aveiro', real: false },
          { nombre: 'Equipo de Viana do Castelo', real: false }, { nombre: 'Equipo de Leiria', real: false },
        ],
      },
      {
        // En 2025/26 bajaron Arrabães y Novelense: arrancan acá.
        clave: 'honra', nombre: 'Divisão de Honra', nivel: [72, 80], caida: 2, sistema: 'portugues', playoff: null, bajan: 0, sueldo: 400,
        equipos: [
          { nombre: 'CCR Arrabães' }, { nombre: 'AR Novelense' }, { nombre: 'CTM Mirandela B', filial: true }, { nombre: 'Sporting CP B', filial: true },
          { nombre: 'Equipo de Guimarães', real: false }, { nombre: 'Equipo de Setúbal', real: false }, { nombre: 'Equipo de Faro', real: false },
          { nombre: 'Equipo de Viseu', real: false }, { nombre: 'Equipo de Vila Real', real: false }, { nombre: 'Equipo de Bragança', real: false },
          { nombre: 'Equipo de Funchal', real: false }, { nombre: 'Equipo de Ponta Delgada', real: false },
        ],
      },
    ],
    f: [
      {
        clave: 'primera', nombre: '1ª Divisão Feminina', nivel: [74, 86], caida: 2.5, sistema: 'europeo', sistemaPlayoff: 'europeo',
        playoff: { equipos: 4, semifinal: 3, final: 3 }, bajan: 0, sueldo: 700,
        equipos: [
          { nombre: 'Sporting CP' }, { nombre: 'CTM Mirandela' }, { nombre: 'GDCS Juncal' }, { nombre: 'Equipo de Oporto', real: false },
          { nombre: 'Equipo de Braga', real: false }, { nombre: 'Equipo de Lisboa', real: false }, { nombre: 'Equipo de Coimbra', real: false },
          { nombre: 'Equipo de Funchal', real: false },
        ],
      },
    ],
  },
  francia: {
    nombre: 'Francia',
    m: [
      {
        clave: 'proA', nombre: 'Pro A', nivel: [90, 99], caida: 2, sistema: 'europeo', sistemaPlayoff: 'europeo',
        playoff: { equipos: 4, semifinal: 3, final: 1 }, bajan: 1, sueldo: 3000,
        equipos: [
          { nombre: 'SPO Rouen' }, { nombre: 'GV Hennebont TT' }, { nombre: 'Alliance Nîmes-Montpellier' }, { nombre: 'AS Pontoise-Cergy TT' },
          { nombre: 'Chartres ASTT' }, { nombre: 'Les Loups d’Angers' }, { nombre: 'Equipo de Lyon', real: false },
          { nombre: 'Equipo de Caen', real: false }, { nombre: 'Equipo de Istres', real: false }, { nombre: 'Equipo de Roanne', real: false },
        ],
      },
      {
        clave: 'proB', nombre: 'Pro B', nivel: [83, 91], caida: 2, sistema: 'europeo', playoff: null, bajan: 2, sueldo: 1500,
        equipos: [
          { nombre: 'Equipo de Metz', real: false }, { nombre: 'Equipo de Nantes', real: false }, { nombre: 'Equipo de Saint-Denis', real: false },
          { nombre: 'Equipo de Toulouse', real: false }, { nombre: 'Equipo de Grand-Quevilly', real: false }, { nombre: 'Equipo de Bruille', real: false },
          { nombre: 'Equipo de Lille', real: false }, { nombre: 'Equipo de Marseille', real: false }, { nombre: 'Equipo de Nice', real: false },
          { nombre: 'Equipo de Bordeaux', real: false },
        ],
      },
      {
        clave: 'nacional1', nombre: 'Nationale 1', nivel: [76, 84], caida: 2, sistema: 'europeo', playoff: null, bajan: 0, sueldo: 600,
        equipos: [
          { nombre: 'Equipo de Reims', real: false }, { nombre: 'Equipo de Dijon', real: false }, { nombre: 'Equipo de Brest', real: false },
          { nombre: 'Equipo de Tours', real: false }, { nombre: 'Equipo de Limoges', real: false }, { nombre: 'Equipo de Pau', real: false },
          { nombre: 'Equipo de Amiens', real: false }, { nombre: 'Equipo de Montpellier', real: false }, { nombre: 'Equipo de Strasbourg', real: false },
          { nombre: 'Equipo de Clermont-Ferrand', real: false },
        ],
      },
    ],
    f: [
      {
        clave: 'proA', nombre: 'Pro A Dames', nivel: [86, 96], caida: 2.5, sistema: 'europeo', sistemaPlayoff: 'europeo',
        playoff: { equipos: 4, semifinal: 3, final: 1 }, bajan: 1, sueldo: 1800,
        equipos: [
          { nombre: 'Metz TT' }, { nombre: 'TT Saint-Quentin' }, { nombre: 'TT Lys-lez-Lannoy' }, { nombre: 'Equipo de Poitiers', real: false },
          { nombre: 'Equipo de Montpellier', real: false }, { nombre: 'Equipo de Nantes', real: false }, { nombre: 'Equipo de Lyon', real: false },
          { nombre: 'Equipo de Paris', real: false }, { nombre: 'Equipo de Saint-Denis', real: false }, { nombre: 'Equipo de Rennes', real: false },
        ],
      },
      {
        clave: 'proB', nombre: 'Pro B Dames', nivel: [79, 87], caida: 2.5, sistema: 'europeo', playoff: null, bajan: 2, sueldo: 800,
        equipos: [
          { nombre: 'Equipo de Bordeaux', real: false }, { nombre: 'Equipo de Toulouse', real: false }, { nombre: 'Equipo de Lille', real: false },
          { nombre: 'Equipo de Grenoble', real: false }, { nombre: 'Equipo de Angers', real: false }, { nombre: 'Equipo de Caen', real: false },
          { nombre: 'Equipo de Mulhouse', real: false }, { nombre: 'Equipo de Nice', real: false }, { nombre: 'Equipo de Orléans', real: false },
          { nombre: 'Equipo de Le Mans', real: false },
        ],
      },
      {
        clave: 'nacional1', nombre: 'Nationale 1 Dames', nivel: [72, 80], caida: 2.5, sistema: 'europeo', playoff: null, bajan: 0, sueldo: 300,
        equipos: [
          { nombre: 'Equipo de Reims', real: false }, { nombre: 'Equipo de Dijon', real: false }, { nombre: 'Equipo de Brest', real: false },
          { nombre: 'Equipo de Tours', real: false }, { nombre: 'Equipo de Limoges', real: false }, { nombre: 'Equipo de Pau', real: false },
          { nombre: 'Equipo de Amiens', real: false }, { nombre: 'Equipo de Avignon', real: false }, { nombre: 'Equipo de Strasbourg', real: false },
          { nombre: 'Equipo de Besançon', real: false },
        ],
      },
    ],
  },
};

// Planteles: jugadores por equipo (los que se anotan para cada serie son los que vienen, hasta el máximo del sistema).
// parteLocales: parte del plantel del país de la liga; el resto, extranjeros del resto del mundo. ausencia: chance de
// que un jugador de la lista liviana falte a una serie. renovacion: cada temporada, chance de cambiar al más flojo.
// edades: de los jugadores nuevos, con su peso.
export const PLANTELES_EUROPA = {
  jugadores: 5,
  maximoConChicos: 7,
  parteLocales: 0.65,
  toleranciaDeNivel: 3, // un libre del resto del mundo entra al plantel si su nivel está a menos de esto del lugar
  ausencia: 0.08,
  renovacion: 0.5,
  edades: { 19: 1, 20: 2, 21: 3, 22: 3, 23: 4, 24: 4, 25: 4, 26: 4, 27: 3, 28: 3, 29: 3, 30: 2, 31: 2, 32: 1, 33: 1, 34: 0.5 },
};

// Mercado de pases (supuesto, calibrado con lo que contó el usuario). Dos ventanas por año, después del Campeonato
// Argentino (julio) y en enero:
// - Contratos por temporada (en la de julio): ofertas a argentinos de edadOferta con nivel para alguna división (el
//   mínimo de la división, menos margen), más seguido cuanto más nivel y más fama internacional. La división es la
//   más alta a la que llega; Portugal pesa más porque la base es Mirandela. Aceptan según la edad y la dedicación. Al
//   vencer, renuevan con chance renovacion si siguen teniendo nivel y edad.
// - Medio año (en las dos ventanas): el cuerpo técnico manda a los chicos de edadMedioAnio con más futuro (de la
//   Selección Sub-19 y del Ranking Nacional), cupo por ventana y rama; juegan en el equipo B del CTM Mirandela (o en el de
//   damas). Vuelven al terminar el medio año.
export const MERCADO_EUROPA = {
  semanas: { julio: 31, enero: 5 },
  duracionMedioAnio: 26,
  edadOferta: [19, 31],
  margen: 0,
  chanceOferta: 0.06,
  chanceOfertaPorNivel: 0.025, // por cada nivel arriba del mínimo de la división
  chanceOfertaPorFama: 0.3, // con la reputación internacional al máximo
  // Regulador (v0.24): la chance de los del mundo se multiplica según cuántos residentes con contrato por temporada
  // hay ([residentes, factor]), para que no varíen tanto con el sorteo (antes, de 3 a 10). Al del usuario no lo toca.
  ajustePorResidentes: [[2, 1.8], [6, 1], [9, 0.4], [11, 0.1]],
  pesoPais: { portugal: 2, francia: 1 },
  aceptaPorEdad: [[19, 0.3], [21, 0.45], [22, 0.6], [26, 0.6], [28, 0.3], [31, 0.1]],
  aceptaPorDedicacion: { 2: 0.1, 3: 0.4, 4: 0.85, 5: 1 },
  renovacion: 0.6,
  edadMaximaRenovacion: 30,
  // Al del usuario se lo ofrecen estas semanas antes de que termine (v0.135.0): cuando lo ve faltan 4, y puede contestar hasta el último día.
  semanasParaRenovar: 5,
  edadMedioAnio: [16, 19],
  cupoMedioAnio: { m: 3, f: 1 },
  aceptaMedioAnio: 0.8,
  // Las ofertas al jugador del usuario se pueden aceptar hasta estas semanas después de la ventana.
  semanasParaResponder: 3,
  // Al crear el mundo ya viven allá unos cuantos (los mejores de esas edades que acepten).
  residentesIniciales: 6,
  edadResidentesIniciales: [21, 28],
};

// Club de Mirandela donde juegan los chicos de medio año: por rama, la liga, la división y el equipo.
export const EQUIPO_DE_LOS_CHICOS = {
  m: { pais: 'portugal', division: 'honra', equipo: 'CTM Mirandela B' },
  f: { pais: 'portugal', division: 'primera', equipo: 'CTM Mirandela' },
};
