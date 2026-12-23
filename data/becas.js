// Las becas y las giras que un entrenador les paga a sus alumnos (v0.98.0; las usa engine/entrenador/becas.js). La gira es un torneo de afuera (los costos,
// los cupos y el calendario están en data/internacional/circuito.js); la beca, una temporada entrenando en Mirandela (data/internacional/europa.js).
// Los montos en dólares y euros son supuestos, como COSTO_DEL_TORNEO.

export const BECAS = {
  /** Lo que gasta del tiempo de la semana organizar cada una. */
  acciones: { gira: 1, beca: 1 },
  gira: {
    porAnio: 2,
    relacion: 4, // lo que sube la relación con el alumno que viaja
    /** El prestigio según hasta dónde llega: campeón, final, semifinal y cuartos. Antes de eso, nada. */
    prestigioPorRonda: [3, 1.8, 1, 0.4],
  },
  beca: {
    semanas: 44,
    edad: [15, 21],
    relacionMinima: 45, // con menos, el alumno no acepta irse por su cuenta
    pasajeEnDolares: 1800,
    estadiaPorSemanaEnEuros: 110,
    relacion: 10,
    /** El prestigio al volver, según cuántos niveles subió: [desde, prestigio]. */
    prestigioPorMejora: [[7, 2.5], [5, 1.5], [3, 0.5]],
  },
  /** Cuántas se guardan en el historial. */
  historial: 20,
  rondas: ['se llevó el título', 'llegó a la final', 'llegó a las semifinales', 'llegó a los cuartos de final'],
  textos: {
    giraBuena: '{alumno} {resultado} en {torneo}. Tu nombre circula: el viaje rindió.',
    giraFloja: '{alumno} jugó {torneo} y quedó afuera temprano. Sumó roce, pero nada más.',
    cupoArgentino: '{alumno} no entró a {torneo}: la federación llenó el cupo argentino con jugadores mejor ubicados. No pagaste el viaje.',
    cuadroLleno: '{alumno} no entró a {torneo}: se anotaron demasiados con mejor ranking. No pagaste el viaje.',
    noFue: '{alumno} no pudo ir a {torneo}. No pagaste el viaje.',
    seFue: '{alumno} viajó a Mirandela: se queda {semanas} semanas entrenando con el centro.',
    becaBuena: '{alumno} volvió de Mirandela con {mejora} niveles más. La beca rindió.',
    becaFloja: '{alumno} volvió de Mirandela y casi no mejoró. La plata de la beca no se recupera.',
    dejo: '{alumno} dejó de jugar durante la beca. La plata no se recupera.',
  },
};
