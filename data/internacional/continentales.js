// Torneos continentales de América, que se juegan partido por partido con el motor real (v0.21). Calendario
// internacional 2026 (registro del proyecto: Mundo real); las fechas se repiten cada año. Los formatos y los cupos
// por país son aproximados. Se edita sin tocar la lógica (engine/internacional/continental.js).

// Cada torneo:
// - fecha: mes-día del comienzo; cadaAnios/desde: si no se juega todos los años (los Juegos).
// - region: quiénes juegan ('sudamerica': los países de Sudamérica; 'america': todos).
// - categorias: de la Selección (data/internacional/seleccion.js); cada una en damas y caballeros.
// - pruebas: equipos, dobles, mixto e individual (se juegan en ese orden: el cansancio se acumula).
// - cupos: por país y categoría (CUPOS).
// - puntos: tabla del ranking mundial (data/internacional/rankingMundial.js) para el individual de las categorías
//   con ranking; null si no suma. continental: cuenta como el continental del ranking (como mucho uno).
// - medallas: tabla de BONO_MEDALLAS (data/reputacion.js) para la fama.
// - paseDirecto: oro o plata individual da pase directo a la Selección del año siguiente.
// - clasificaMundialJuvenil: los primeros del individual de cada categoría van al Mundial Juvenil.
export const TORNEOS_CONTINENTALES = {
  sudamericanoMenores: {
    nombre: 'Sudamericano Sub-11 y Sub-13', fecha: '03-14', region: 'sudamerica', categorias: ['sub11', 'sub13'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: null, medallas: 'sudamericanoMenores', paseDirecto: true,
  },
  sudamericanoJuvenil: {
    nombre: 'Sudamericano Sub-15 y Sub-19', fecha: '03-28', region: 'sudamerica', categorias: ['sub15', 'sub19'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: 'sudamericanoJuvenil', medallas: 'sudamericanoJuvenil', paseDirecto: true,
  },
  juegosJuventud: {
    nombre: 'Juegos Suramericanos de la Juventud', fecha: '04-13', cadaAnios: 4, desde: 2026, region: 'sudamerica', categorias: ['sub19'],
    pruebas: ['dobles', 'mixto', 'individual'], cupos: 'juegos', puntos: null, medallas: 'sudamericanoJuvenil',
  },
  sudamericanoMayores: {
    nombre: 'Sudamericano de Mayores', fecha: '06-15', region: 'sudamerica', categorias: ['mayores'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: 'sudamericano', medallas: 'sudamericano', paseDirecto: true,
  },
  juegosPanamericanos: {
    nombre: 'Juegos Panamericanos', fecha: '08-01', cadaAnios: 4, desde: 2027, region: 'america', categorias: ['mayores'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'juegos', puntos: 'continental', continental: true, medallas: 'juegosPanamericanos',
  },
  panamericanoJuvenil: {
    nombre: 'Panamericano Sub-15 y Sub-19', fecha: '08-23', region: 'america', categorias: ['sub15', 'sub19'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: 'continentalJuvenil', continental: true,
    medallas: 'continentalJuvenil', paseDirecto: true, clasificaMundialJuvenil: 2,
  },
  panamericanoMenores: {
    nombre: 'Panamericano Sub-11 y Sub-13', fecha: '09-07', region: 'america', categorias: ['sub11', 'sub13'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: null, medallas: 'continentalMenores', paseDirecto: true,
  },
  juegosSuramericanos: {
    nombre: 'Juegos Suramericanos', fecha: '09-21', cadaAnios: 4, desde: 2026, region: 'sudamerica', categorias: ['mayores'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'juegos', puntos: 'sudamericano', medallas: 'juegosSuramericanos',
  },
  panamericanoMayores: {
    nombre: 'Panamericano de Mayores', fecha: '10-18', region: 'america', categorias: ['mayores'],
    pruebas: ['equipos', 'dobles', 'mixto', 'individual'], cupos: 'campeonato', puntos: 'continental', continental: true,
    medallas: 'continental', paseDirecto: true,
  },
};

// Cupos por país, categoría y rama: en los campeonatos van los 4 de la Selección; en los Juegos, menos.
// equipo: integrantes (mínimo 3, sistema olímpico); parejas y mixtos: cuántas.
export const CUPOS = {
  campeonato: { individual: 4, parejas: 2, mixtos: 2, equipo: 4 },
  juegos: { individual: 2, parejas: 1, mixtos: 1, equipo: 3 },
};

// Sistema de las series por equipos (data/series.js): el olímpico de la ITTF (dobles y cuatro singles).
export const SISTEMA_EQUIPOS = 'olimpico';

// Chance de que un país vaya a un torneo: base más su actividad (Brasil y los de actividad alta van siempre).
export const ASISTENCIA = { base: 0.55, porActividad: 0.5 };

// Cansancio del viaje (se suma al llegar) y de los viajes del circuito resumido.
export const CANSANCIO_VIAJE = { continental: 12, circuito: 15 };
