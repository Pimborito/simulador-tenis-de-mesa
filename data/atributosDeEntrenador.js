// Los atributos del entrenador (v0.162.0): 9, en tres grupos. Arrancan según su vida de jugador (se reparten alrededor del nivel que ya salía
// de ella, los cursos y la práctica: el nivel general es el promedio) y suben con lo que hace cada semana. Valores del juego.

export const GRUPOS_DE_ATRIBUTOS = { ensenar: 'Enseñar', partido: 'Partido', personas: 'Personas y club' };

export const ATRIBUTOS_DE_ENTRENADOR = {
  tecnica: { nombre: 'Técnica', grupo: 'ensenar', seSube: 'Armando las sesiones de tus alumnos.' },
  fisico: { nombre: 'Físico', grupo: 'ensenar', seSube: 'Poniendo trabajo físico en las sesiones y derivando al kinesiólogo.' },
  cabeza: { nombre: 'Cabeza', grupo: 'ensenar', seSube: 'Con charlas y derivando al psicólogo, sobre todo a un alumno estresado.' },
  lectura: { nombre: 'Lectura táctica', grupo: 'partido', seSube: 'Analizando videos, armando planes de partido y con capacitaciones.' },
  banco: { nombre: 'Banco', grupo: 'partido', seSube: 'Yendo a los torneos, con tiempos muertos e indicaciones y dirigiendo la Selección.' },
  planificacion: { nombre: 'Planificación', grupo: 'partido', seSube: 'Armando las sesiones y siguiendo los consejos del principal.' },
  trato: { nombre: 'Trato', grupo: 'personas', seSube: 'Con charlas, aceptando pedidos, llevándote bien con el principal y quedándote con tus alumnos.' },
  ojo: { nombre: 'Ojo para talentos', grupo: 'personas', seSube: 'Yendo a ver chicos y jugadores, y con la escuelita o el centro de alto rendimiento.' },
  gestion: { nombre: 'Gestión', grupo: 'personas', seSube: 'Con tu club, la escuelita o un torneo que organices.' },
};

// El reparto del arranque: cuánto pesa la diferencia entre sus aptitudes de jugador y lo máximo que un atributo se aparta del nivel general.
export const ARRANQUE_DE_ATRIBUTOS = {
  peso: 0.5, apartaHasta: 10,
  cabezaPorPresion: 15, // lo que suma a Cabeza haber vivido la presión (conoceLaCabeza, 0 a 1)
  bancoPorPartidos: 0.02, bancoMaximoPorPartidos: 10,
  gestionPorTitulo: 10, // con Administración
  // Arrancar de ayudante sin vida de jugador (DE_AYUDANTE de data/carrera.js).
  porPasado: {
    comedor: { trato: 12, planificacion: 8, banco: -10 },
    club: { trato: 6, cabeza: 4, gestion: 4 },
    granTorneo: { banco: 12, lectura: 8, trato: -10, planificacion: -6 },
  },
};

export const APRENDIZAJE = {
  porVez: 0.06, // lo que sube una vez, con el atributo bajo
  maximo: 99,
  minimo: 20,
  tramo: 79, // lo que falta para el máximo se compara con esto: cuanto más alto, menos sube
  topePorSemana: 2, // veces por semana que cuenta una misma fuente
  alumnoEstresado: 2, // la charla o la derivación a uno estresado vale doble
  semanasConElMismo: 52, // desde acá cuenta como alumno de años
  relacionBuenaConElPrincipal: 60,
  // Cuánto vale cada fuente (en veces) y lo que multiplican algunas carreras.
  pesos: { tmt: 4, club: 1, escuelita: 1, centro: 1, alumnosDeAnios: 0.5, principal: 0.5 },
  porCarrera: { educacionFisica: { fisico: 1.5 }, kinesiologia: { fisico: 1.5 }, administracion: { gestion: 1.5 } },
  ejerciciosFisicos: ['fisicoVelocidad', 'fisicoFondo'],
};
