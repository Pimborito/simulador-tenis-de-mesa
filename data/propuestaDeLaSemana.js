// La propuesta de la semana del entrenador principal (v0.84): qué haría con sus alumnos según su propio ojo. Lo que hace el motor está en
// engine/entrenador/propuestaDeLaSemana.js. Con pocos cursos y alumnos nuevos se equivoca más; el ruido base es el de data/consejos.js.

export const PROPUESTA_DE_LA_SEMANA = {
  // Multiplica el ruido según el nivel de curso que tiene hecho (0 a 3). La práctica y la lectura táctica cuentan aparte, en su nivel como profe.
  ruidoPorCurso: [1.5, 1.25, 1.05, 0.85],
  // Y según las semanas que lleva con ese alumno: al nuevo todavía no lo conoce.
  ruidoPorSemanasConElAlumno: [[0, 1.3], [26, 1.05], [104, 0.85]],
  // Cuántas cosas que gastan tiempo propone para un mismo alumno.
  maximoPorAlumno: 2,
  // Con el tiempo que sobra, hasta estos videos con los alumnos con los que tiene menos relación (el resto queda libre para lo que él quiera).
  videosDeMas: 2,
  // Primero lo de más prioridad. `estresMucho` deriva al psicólogo (desde CONSEJOS.umbrales.estresMuyAlto y edadPsicologo).
  prioridad: { lesionado: 100, estresMucho: 95, volviendo: 88, cansado: 85, estres: 80, acompanar: 75, animo: 60, pedido: 55, debilidad: 50, video: 45, recuperado: 40, videoDeMas: 30 },
  // Cuando él mismo está cargado (ESTRES_DEL_ENTRENADOR.aflojarDesde; v0.112.0): deja estas acciones libres, salvo para lo que tiene al menos esta prioridad, y no rellena
  // el tiempo que sobra.
  descanso: { accionesLibres: 1, urgenteDesde: 80 },
  // Qué tan seguro está, de menos a más: hasta esta seguridad (0 a 1).
  certezas: [
    { clave: 'corazonada', hasta: 0.35, nombre: 'Corazonada', texto: 'Es una corazonada: revisalo en su ficha.' },
    { clave: 'probable', hasta: 0.75, nombre: 'Probable', texto: 'Te parece, pero no estás del todo seguro.' },
    { clave: 'clara', hasta: 1, nombre: 'Clara', texto: 'Lo tenés claro.' },
  ],
  // Cómo es su ojo en general, con las mismas marcas.
  ojo: {
    corazonada: 'Todavía estás aprendiendo a leer a tus alumnos: revisá la propuesta antes de usarla.',
    probable: 'Vas conociendo a tu grupo, aunque algunas cosas se te escapan.',
    clara: 'Conocés bien a tu grupo: rara vez se te pasa algo.',
  },
};

// Por qué algo quedó afuera.
export const MOTIVOS_AFUERA = {
  sinTiempo: 'No te alcanza el tiempo de la semana',
  sinPlata: 'No te alcanza la plata',
  otraProvincia: 'Queda en otra provincia que {otra}',
  yaTiene: 'Ya le dedicás bastante esta semana',
  descanso: 'Venís con mucho estrés: mejor dejate ese rato libre',
};

// Lo que se dice cuando está cargado: según si le queda tiempo libre o ya lo gastó, y si todavía puede irse de vacaciones.
export const TEXTOS_DEL_DESCANSO = {
  conTiempo: 'Venís con mucho estrés: esta semana dejate un rato libre.',
  sinTiempo: 'Venís con mucho estrés y tenés la semana llena: si podés, sacá algo.',
  vacaciones: 'Todavía no te tomaste las vacaciones de este año.',
};

// Lo que piensa el usuario de cada alumno, por tema: { titulo, textos: [variantes] }. {o} y {lo} concuerdan con el alumno o la alumna (o/a, lo/la).
export const TEXTOS_DE_LA_PROPUESTA = {
  lesionado: { titulo: '{alumno}: la lesión', textos: ['{alumno} sigue con la lesión de {zona}: una sesión de kinesiología le acorta la vuelta.', 'Con kinesiología, {alumno} vuelve antes de la lesión de {zona}.'] },
  volviendo: { titulo: '{alumno}: la vuelta', textos: ['{alumno} está volviendo de la lesión: otra sesión de kinesiología {lo} cuida de una recaída.'] },
  cansado: { titulo: '{alumno}: carga alta', textos: ['A {alumno} se {lo} ve cansad{o}: sesiones livianas esta semana.', '{alumno} viene con mucha carga: conviene aflojarle.'] },
  recuperado: { titulo: '{alumno}: vuelve a lo suyo', textos: ['{alumno} ya descansó: vuelve a las sesiones del grupo.'] },
  estresMucho: { titulo: '{alumno}: muy estresad{o}', textos: ['A {alumno} no le alcanza con una charla: conviene derivar{lo} al psicólogo.', 'A {alumno} se {lo} ve muy mal: que {lo} vea el psicólogo.'] },
  estres: { titulo: '{alumno}: la cabeza', textos: ['A {alumno} se {lo} ve estresad{o}: una charla le va a venir bien.', '{alumno} anda tens{o}: hacete un rato para hablar.'] },
  animo: { titulo: '{alumno}: el ánimo', textos: ['{alumno} viene con poco ánimo: una charla puede levantar{lo}.'] },
  acompanar: { titulo: '{torneo}', textos: ['Tus alumnos pueden jugar {torneo}: con vos en el banco cumplen mejor el plan.'] },
  pedido: { titulo: '{alumno}: su pedido', textos: ['{alumno} pidió {ejercicio} y le sirve.'] },
  debilidad: { titulo: '{alumno}: {atributo}', textos: ['A {alumno} le falta {atributo}: {ejercicio}.', 'Lo más flojo de {alumno} es {atributo}: {ejercicio}.'] },
  video: { titulo: '{alumno}: leer el juego', textos: ['A {alumno} le cuesta leer los partidos: un video esta semana.'] },
  videoDeMas: { titulo: '{alumno}: un video', textos: ['Te queda tiempo: mirar un video con {alumno} suma lectura del juego y {lo} acerca a vos.'] },
};
