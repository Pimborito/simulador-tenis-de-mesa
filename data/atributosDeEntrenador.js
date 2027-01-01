// Los atributos del entrenador (v0.162.0): 9, en tres grupos. Arrancan según su vida de jugador (se reparten alrededor del nivel que ya salía
// de ella, los cursos y la práctica: el nivel general es el promedio) y suben con lo que hace cada semana. Valores del juego.

export const GRUPOS_DE_ATRIBUTOS = { ensenar: 'Enseñar', partido: 'Partido', personas: 'Personas y club' };

export const ATRIBUTOS_DE_ENTRENADOR = {
  tecnica: { nombre: 'Técnica', grupo: 'ensenar', seSube: 'Armando las sesiones de tus alumnos.', pesaEn: 'Cuánto mejoran tus alumnos en los golpes.' },
  fisico: { nombre: 'Físico', grupo: 'ensenar', seSube: 'Poniendo trabajo físico en las sesiones y derivando al kinesiólogo.', pesaEn: 'Cuánto mejoran en piernas y resistencia.' },
  cabeza: { nombre: 'Cabeza', grupo: 'ensenar', seSube: 'Con charlas y derivando al psicólogo, sobre todo a un alumno estresado.', pesaEn: 'Cuánto mejoran en lo mental.' },
  lectura: { nombre: 'Lectura táctica', grupo: 'partido', seSube: 'Analizando videos, armando planes de partido y teniendo un analista.', pesaEn: 'El plan de partido que les das.' },
  banco: { nombre: 'Banco', grupo: 'partido', seSube: 'Yendo a los torneos, con tiempos muertos e indicaciones y dirigiendo la Selección.', pesaEn: 'Cuánto te hacen caso en tiempos muertos e indicaciones.' },
  planificacion: { nombre: 'Planificación', grupo: 'partido', seSube: 'Armando las sesiones y siguiendo los consejos del principal.', pesaEn: 'Cuánto se cansan y se lesionan tus alumnos.' },
  trato: { nombre: 'Trato', grupo: 'personas', seSube: 'Con charlas, aceptando pedidos, llevándote bien con el principal y quedándote con tus alumnos.', pesaEn: 'Qué tan rápido crece la relación.' },
  ojo: { nombre: 'Ojo para talentos', grupo: 'personas', seSube: 'Yendo a ver chicos y jugadores, y con la escuelita o el centro de alto rendimiento.', pesaEn: 'Qué tan preciso es el scouting.' },
  gestion: { nombre: 'Gestión', grupo: 'personas', seSube: 'Con tu club, la escuelita o un torneo que organices.', pesaEn: 'Cuántos socios atrae tu club.' },
};

// El tipo de entrenador (v0.166.0): cada uno llega más alto en un grupo de atributos. El natural sale de cómo arrancaron los suyos (su
// vida de jugador o su pasado); puede elegir otro, con un tope más bajo. Se elige una vez por vida.
export const TIPOS_DE_ENTRENADOR = {
  formador: { grupo: 'ensenar', nombre: { m: 'Formador', f: 'Formadora' }, texto: 'Llega más alto en Técnica, Físico y Cabeza.' },
  estratega: { grupo: 'partido', nombre: { m: 'Estratega', f: 'Estratega' }, texto: 'Llega más alto en Lectura táctica, Banco y Planificación.' },
  conductor: { grupo: 'personas', nombre: { m: 'Conductor', f: 'Conductora' }, texto: 'Llega más alto en Trato, Ojo para talentos y Gestión.' },
};
/** Hasta dónde llega un atributo: los de su tipo (según sea o no el natural) y los demás. */
export const TOPES_POR_TIPO = { natural: 97, elegido: 93, resto: 85 };
/** Quien arrancó de ayudante tiene el natural de su pasado. */
export const TIPO_NATURAL_POR_PASADO = { comedor: 'conductor', club: 'conductor', granTorneo: 'estratega' };

// El reparto del arranque: cuánto pesa la diferencia entre sus aptitudes de jugador y lo máximo que un atributo se aparta del nivel general.
export const ARRANQUE_DE_ATRIBUTOS = {
  peso: 0.5, apartaHasta: 10,
  cabezaPorPresion: 15, // lo que suma a Cabeza haber vivido la presión (conoceLaCabeza, 0 a 1)
  bancoPorPartidos: 0.02, bancoMaximoPorPartidos: 3,
  // Trato sale de su nivel como jugador, corregido por cómo se llevaba con su profe: la relación sola (otra escala) decidía el tipo natural (v0.180.0).
  tratoPorRelacion: 0.15, relacionNormal: 65,
  // Lo que suma cada grupo al arrancar para que los tres compitan parejo como tipo natural; se reparte entre sus atributos.
  ajusteDeGrupo: { formador: 3, estratega: -4, conductor: 1 },
  gestionPorTitulo: 10, // con Administración
  // Arrancar de ayudante sin vida de jugador (DE_AYUDANTE de data/carrera.js).
  porPasado: {
    comedor: { trato: 12, planificacion: 8, banco: -10 },
    club: { trato: 6, cabeza: 4, gestion: 4 },
    granTorneo: { banco: 12, lectura: 8, trato: -10, planificacion: -6 },
  },
};

export const APRENDIZAJE = {
  porVez: 0.1, // lo que sube una vez, con el atributo bajo y sin nada aprendido
  frenoPorLoAprendido: 160, // con esta cantidad de puntos aprendidos entre los 9, todo sube a la mitad
  maximo: 99,
  minimo: 20,
  tramo: 79, // lo que falta para el máximo se compara con esto: cuanto más alto, menos sube
  frenaDesde: 10, // a cuántos puntos del tope de su tipo empieza a costar más
  topePorSemana: 2, // veces por semana que cuenta una misma fuente
  alumnoEstresado: 2, // la charla o la derivación a uno estresado vale doble
  semanasConElMismo: 52, // desde acá cuenta como alumno de años
  relacionBuenaConElPrincipal: 60,
  // Cuánto vale cada fuente (en veces) y lo que multiplican algunas carreras.
  pesos: { tmt: 4, equipo: 0.5, club: 1, escuelita: 1, centro: 1, alumnosDeAnios: 0.5, principal: 0.5 },
  porCarrera: { educacionFisica: { fisico: 1.5 }, kinesiologia: { fisico: 1.5 }, administracion: { gestion: 1.5 } },
  ejerciciosFisicos: ['fisicoVelocidad', 'fisicoFondo'],
};

// Lo que pesa cada atributo (v0.163.0). Técnica, Físico, Cabeza, Lectura y Ojo valen como nivel (reemplazan al general o a su lectura de
// jugador). Banco, Planificación, Trato y Gestión son un multiplicador: con `centro` no cambia nada y llega a `maximo` a `tramo` puntos.
export const EFECTOS_DE_ATRIBUTOS = {
  centro: 55, tramo: 40, maximo: 0.15,
  categorias: { tecnico: 'tecnica', fisico: 'fisico', mental: 'cabeza' },
  semanasDePlanificacion: 2, // lo que le dura al alumno la semana bien (o mal) planificada
};

// La capacitación de un fin de semana, con el tema que elija (v0.164.0): `veces` es lo que suma de golpe (como tantas veces de APRENDIZAJE.porVez).
export const CAPACITACION_CON_TEMA = { veces: 30, temaPorDefecto: 'lectura' };
