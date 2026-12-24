// Los consejos del principal del club a su ayudante (v0.83): qué ve en los alumnos que le asignó y qué le conviene hacer con cada uno. Lo que hace el
// motor está en engine/entrenador/consejosDelPrincipal.js. Mira con el ruido, el sesgo y los umbrales de data/consejos.js, así que puede equivocarse.

export const CONSEJOS_DEL_PRINCIPAL = {
  maximoPorSemana: 3,
  maximoPorAlumno: 2,
  // A los alumnos del ayudante los ve menos que a los suyos: multiplica el ruido.
  factorDeRuido: 1.25,
  relacionInicial: 50,
  prioridad: { lesionado: 100, volviendo: 88, cansado: 85, estres: 80, acompanar: 75, animo: 60, pedido: 55, debilidad: 50, video: 45 },
};

// Lo que dice antes cuando no lo vio claro.
export const DUDAS_DEL_PRINCIPAL = ['Me puedo equivocar, pero fijate.', 'No estoy del todo seguro.', 'Lo vi poco esta semana, pero me parece.'];

// {o} y {lo} concuerdan con el alumno o la alumna (o/a, lo/la).
// Por tema: { titulo, carácter: [variantes] }. {alumno} su nombre, {zona} la zona lesionada, {atributo}, {ejercicio} y {torneo}.
export const TEXTOS_DEL_PRINCIPAL = {
  lesionado: {
    titulo: '{alumno}: la lesión',
    exigente: ['{alumno} está lesionad{o} y eso no se arregla solo. Manda{lo} al kinesiólogo ya.', 'Con la lesión de {zona}, a {alumno} {lo} quiero en kinesiología esta semana.'],
    equilibrado: ['{alumno} está lesionad{o}: conviene derivar{lo} a kinesiología.', 'Ocupate de la lesión de {alumno}. Con kinesiología vuelve antes.'],
    contenedor: ['Acompañá a {alumno} con la lesión: una sesión de kinesiología le va a hacer bien.', '{alumno} la está pasando mal con la lesión de {zona}. Deriva{lo} a kinesiología y que no se apure.'],
  },
  volviendo: {
    titulo: '{alumno}: la vuelta',
    exigente: ['{alumno} vuelve de una lesión. No me {lo} rompas de nuevo: kinesiología.', 'Que {alumno} no saltee la kinesiología ahora que vuelve.'],
    equilibrado: ['{alumno} está volviendo de una lesión: otra sesión de kinesiología {lo} protege.', 'Cuidá la vuelta de {alumno}, seguí con kinesiología.'],
    contenedor: ['{alumno} vuelve con miedo a lesionarse. La kinesiología {lo} va a dejar más tranquil{o}.', 'De a poco con {alumno}: kinesiología y sin apuro.'],
  },
  cansado: {
    titulo: '{alumno}: carga alta',
    exigente: ['{alumno} está pasad{o}. Una semana liviana y vuelve a rendir.', 'Le estás dando mucho a {alumno}. Aflojá esta semana.'],
    equilibrado: ['Veo cansad{o} a {alumno}: armale sesiones livianas esta semana.', '{alumno} viene cargad{o}. Conviene bajarle la exigencia unos días.'],
    contenedor: ['{alumno} está agotad{o}, se le nota en la cara. Dale una semana tranquila.', 'Cuidame a {alumno}, que está cansad{o}: algo liviano y que disfrute.'],
  },
  estres: {
    titulo: '{alumno}: la cabeza',
    exigente: ['{alumno} no tiene la cabeza en el entrenamiento. Sentate a hablar.', 'Hablá con {alumno}, que así no va a rendir.'],
    equilibrado: ['{alumno} anda estresad{o}: tené una charla esta semana.', 'Fijate en {alumno}: está tens{o}. Una charla le vendría bien.'],
    contenedor: ['A {alumno} le está pasando algo. Hacete un rato para charlar.', '{alumno} necesita que {lo} escuchen. Charlá un rato, sin hablar de tenis de mesa si hace falta.'],
  },
  animo: {
    titulo: '{alumno}: el ánimo',
    exigente: ['{alumno} viene entrenando sin ganas. Hablalo y ponele un objetivo.'],
    equilibrado: ['{alumno} está bajonead{o}: una charla puede levantar{lo}.', 'Veo a {alumno} con poco ánimo. Hablale.'],
    contenedor: ['{alumno} anda triste. Una charla tuya vale más que diez ejercicios.'],
  },
  acompanar: {
    titulo: 'Acompañalos: {torneo}',
    exigente: ['Esta semana es {torneo}. Un profe tiene que estar en el banco: andá.', 'En {torneo} te quiero con los chicos.'],
    equilibrado: ['Esta semana es {torneo}: si podés, acompañá a los chicos.', 'Conviene que vayas a {torneo}. Con vos en el banco cumplen mejor el plan.'],
    contenedor: ['Los chicos juegan {torneo}. Verte ahí les va a dar confianza.', 'Si podés ir a {torneo}, andá. Se sienten más seguros con vos cerca.'],
  },
  pedido: {
    titulo: '{alumno}: su pedido',
    exigente: ['{alumno} te pidió {ejercicio} y tiene razón, le hace falta. Dáselo.'],
    equilibrado: ['{alumno} pidió {ejercicio}: le sirve, yo se lo aceptaría.', 'Aceptale a {alumno} lo de {ejercicio}, es un buen pedido.'],
    contenedor: ['{alumno} se animó a pedirte {ejercicio}. Decile que sí, que le va a servir y {lo} va a motivar.'],
  },
  debilidad: {
    titulo: '{alumno}: {atributo}',
    exigente: ['A {alumno} le falta {atributo} y se nota en cada partido. Meté {ejercicio}.', '{alumno} no avanza por {atributo}. Trabajalo con {ejercicio}.'],
    equilibrado: ['{alumno} está floj{o} en {atributo}: sumale {ejercicio} al plan.', 'Yo trabajaría {atributo} con {alumno}. {ejercicio} es lo indicado.'],
    contenedor: ['{alumno} puede mejorar mucho en {atributo}. Probá con {ejercicio}, sin presionar.'],
  },
  video: {
    titulo: '{alumno}: leer el juego',
    exigente: ['{alumno} pega bien pero no piensa. Sentate a mirar un video.'],
    equilibrado: ['A {alumno} le cuesta leer los partidos: analizá un video esta semana.'],
    contenedor: ['Mirá un video con {alumno}. Le va a gustar y va a entender mejor el juego.'],
  },
};

// Cómo viene para quedarse con su puesto, según la relación (desde cuánto más o menos que la inicial se nota). La chance está en ESCALERA de
// data/entrenador.js.
export const PUESTO_DEL_PRINCIPAL = {
  seNota: 5,
  textos: {
    cerca: 'Le hacés caso y lo valora: te tiene en cuenta para dejarte su lugar.',
    posible: 'Podría dejarte su lugar. Si seguís lo que te aconseja, es más probable.',
    lejos: 'Siente que no lo escuchás: hoy es difícil que te deje su lugar.',
  },
  faltaTiempo: 'Antes tenés que cumplir {semanas} más de ayudante.',
};
