// Eventos de vida (v0.32): cosas que le pasan al usuario fuera de la cancha, con opciones que cambian la plata, el estrés, la
// relación con el profe, la reputación, la ocupación o el prestigio. Todo se edita acá sin tocar la lógica (engine/eventos.js).
//
// Cada evento:
//   id, titulo, texto
//   etapas: ['jugador'] | ['entrenador'] | las dos
//   cuando: condiciones (todas tienen que cumplirse): edadMin, edadMax, reputacionLocalMin, relacionProfeMin, estresMin,
//           prestigioMin, saldoRealMax (saldo en pesos de 2026), ocupacion (hace alguna de las que dice: ver loQueHace), sinVacaciones (no está de vacaciones de la escuela), clubPropio (true o false),
//           ayudante (true: trabaja de ayudante con un principal) y relacionPrincipalMax (cómo se lleva con él, hasta ese número; v0.140),
//           seguidoresMin y conSponsor (true o false: tiene algún contrato; v0.41)
//   peso: qué tan seguido sale frente a los demás; enfriamiento: años antes de que pueda repetirse
//   opciones: [{ id, texto, efectos, porDefecto? }]; si no contesta, vale la opción porDefecto
// Efectos (plata en pesos de 2026; se escala con el índice de inflación):
//   plata (+ entra, - sale; una opción que no puede pagar no se ofrece), estres, relacionProfe, reputacion { ambito, bono },
//   vida (el cambio de estudio y de trabajo, como lo pide estudiarYTrabajar), prestigio, capacitacion (módulos de capacitación sumados), ayudaDeLaFamilia (plata que pone la familia: baja lo que
//   le queda de ayuda; solo antes de los 24), marca (deja esa marca, memoria para otros eventos), quitarMarca,
//   lesion ('leve': una lesión corta fuera de la cancha; no se ofrece si ya está lesionado), estresAlumnos y relacionAlumnos
//   (a todos sus alumnos), relacionPrincipal (con el principal de su club; v0.140), aprobacion (la del técnico de la Selección), seguidores (cambio relativo: 0,1 es un 10 % más), faltaDeSponsor
//   (una falta con cada marca que lo patrocina; con dos rescinde) y visibilidadDelClub (puntos de visibilidad en redes del club propio)
//
// Cadenas (marcas): pareja → convivencia → hijo (o ruptura); talentoBecado → becadoTriunfo; pruebaEnElExterior. Las marcas
// 'hijo', 'becadoTriunfo' y 'pruebaEnElExterior' no se sacan nunca (las metas las leen).

export const EVENTOS = {
  // Probabilidad por semana de que pase algún evento (alrededor de dos y medio por año) y tope de eventos sin contestar.
  chanceSemanal: 0.05,
  semanasDeEnfriamientoGlobal: 5, // entre un evento y el siguiente

  // Qué hace el decisor automático: pesos con los que puntúa cada opción.
  decisor: { porPlata: 1, porEstres: 0.6, porEstresAlto: 1.6, estresAltoDesde: 55, porRelacion: 0.5, porReputacion: 1, porPrestigio: 1, porCapacitacion: 1.5, porLesion: 1, porAprobacion: 0.1, porMarca: 2, porSeguidores: 4, porFalta: 1.5, porVisibilidad: 0.05, plataDeReferencia: 100000 },

  // Lo que sale de su casa (v0.177.0): no se sortea; lo plantea engine/carrera/hogar.js cuando corresponde. {pareja} y {hijo} son los nombres. Ninguna opción
  // cuesta plata (lo que cuesta un nacimiento se cobra solo).
  delHogar: [
    {
      id: 'tenerUnHijo', titulo: '¿Tener un hijo?',
      texto: 'Con {pareja} salió el tema de tener un hijo.{lugar}',
      etapas: ['jugador', 'entrenador'], enfriamiento: 0,
      opciones: [
        { id: 'si', texto: 'Sí, buscarlo', efectos: { hogar: 'buscarHijo', estres: -3 } },
        { id: 'todaviaNo', texto: 'Todavía no', efectos: { hogar: 'todaviaNo' }, porDefecto: true },
        { id: 'noQuiero', texto: 'No quiero tener hijos', efectos: { hogar: 'noQuiero', estres: 2 } },
      ],
    },
    {
      id: 'nacimiento', titulo: 'Nació {hijo}',
      texto: 'Ya está en casa. Todo va a cambiar, y {pareja} y vos duermen poco.',
      etapas: ['jugador', 'entrenador'], enfriamiento: 0,
      opciones: [{ id: 'recibirlo', texto: 'Disfrutar el momento', efectos: {}, porDefecto: true }],
    },
    {
      id: 'crisisDeLaPareja', titulo: '{pareja} quiere hablar',
      texto: 'Hace tiempo que casi no se ven. Así no puede seguir.',
      etapas: ['jugador', 'entrenador'], enfriamiento: 1,
      opciones: [
        { id: 'hacerTiempo', texto: 'Hacer tiempo para la pareja', efectos: { hogar: 'tiempoParaLaPareja', estres: 4 } },
        { id: 'dejarlo', texto: 'Ahora no puedo', efectos: { estres: 6 }, porDefecto: true },
        { id: 'separarse', texto: 'Separarse', efectos: { hogar: 'separarse', estres: 12 } },
      ],
    },
    {
      id: 'separacion', titulo: 'Se terminó',
      texto: 'La relación se apagó de tanto no verse. Cada uno sigue por su lado.',
      etapas: ['jugador', 'entrenador'], enfriamiento: 0,
      opciones: [{ id: 'aceptarlo', texto: 'Seguir adelante', efectos: { estres: 14 }, porDefecto: true }],
    },
    {
      id: 'unHijoQueExtrania', titulo: '{hijo} te extraña',
      texto: 'Casi no te ve, y se nota.',
      etapas: ['jugador', 'entrenador'], enfriamiento: 1,
      opciones: [
        { id: 'hacerTiempo', texto: 'Hacerle un lugar', efectos: { hogar: 'tiempoParaElHijo', estres: 3 } },
        { id: 'masAdelante', texto: 'Ya habrá tiempo', efectos: { estres: 6 }, porDefecto: true },
      ],
    },
  ],
  lista: [
    {
      id: 'epocaDeExamenes', titulo: 'Época de exámenes',
      texto: 'Se juntan las pruebas del colegio o de la facultad con las semanas de entrenamiento.',
      etapas: ['jugador'], cuando: { edadMin: 12, edadMax: 26, ocupacion: ['escuela', 'facultad'], sinVacaciones: true }, peso: 1.2, enfriamiento: 1,
      opciones: [
        { id: 'estudiar', texto: 'Estudiar a full', efectos: { estres: 8 }, porDefecto: true },
        { id: 'faltarAlEntrenamiento', texto: 'Faltar a un entrenamiento para estudiar', efectos: { estres: 2, relacionProfe: -4 } },
      ],
    },
    {
      id: 'viajeConAmigos', titulo: 'Te invitan a un viaje con amigos',
      texto: 'Tus amigos arman un fin de semana largo y te piden que vayas.',
      etapas: ['jugador'], cuando: { edadMin: 15, edadMax: 35 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'ir', texto: 'Ir y desconectar', efectos: { estres: -15, plata: -150000 } },
        { id: 'quedarse', texto: 'Quedarte entrenando', efectos: { relacionProfe: 2, estres: 3 }, porDefecto: true },
      ],
    },
    {
      id: 'arregloEnCasa', titulo: 'Un gasto inesperado en casa',
      texto: 'Se rompe algo importante en la casa y hay que arreglarlo ya.',
      etapas: ['jugador'], cuando: { edadMin: 12, edadMax: 24 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'pagarVos', texto: 'Poner la plata vos', efectos: { plata: -250000, estres: 2 } },
        { id: 'pedirALaFamilia', texto: 'Que lo pague la familia', efectos: { ayudaDeLaFamilia: 250000, estres: 3 }, porDefecto: true },
      ],
    },
    {
      id: 'rivalEnRedes', titulo: 'Un rival te provoca en las redes',
      texto: 'Alguien de tu categoría publica algo para hacerte quedar mal.',
      etapas: ['jugador'], cuando: { edadMin: 14, reputacionLocalMin: 25 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'responder', texto: 'Responderle', efectos: { estres: 6, reputacion: { ambito: 'local', bono: 1 }, seguidores: 0.06 } },
        { id: 'ignorar', texto: 'Ignorarlo', efectos: { estres: -2 }, porDefecto: true },
      ],
    },
    {
      id: 'tecnicaNueva', titulo: 'Tu profe quiere probar una técnica nueva',
      texto: 'Te propone cambiar algo de tu golpe, con unas semanas de incomodidad.',
      etapas: ['jugador'], cuando: { edadMin: 12, relacionProfeMin: 55 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'aceptar', texto: 'Confiar en él', efectos: { relacionProfe: 5, estres: 3 }, porDefecto: true },
        { id: 'negarse', texto: 'Seguir como estás', efectos: { relacionProfe: -6 } },
      ],
    },
    {
      id: 'ofertaDeTrabajo', titulo: 'Te ofrecen un trabajo estable',
      texto: 'Un conocido te ofrece un puesto con horario fijo y buen sueldo, que te dejaría menos tiempo para entrenar.',
      etapas: ['jugador'], cuando: { edadMin: 18, edadMax: 35, ocupacion: ['dedicacion'], saldoRealMax: 1000000 }, peso: 1.5, enfriamiento: 2,
      opciones: [
        { id: 'aceptar', texto: 'Aceptar el trabajo', efectos: { vida: { trabajo: 'completo' }, estres: -3 } },
        { id: 'rechazar', texto: 'Seguir dedicándote al tenis de mesa', efectos: { estres: 4 }, porDefecto: true },
      ],
    },
    {
      id: 'rifaDelClub', titulo: 'Ganás la rifa del club',
      texto: 'Tu número salió sorteado en la cena de fin de año.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 12 }, peso: 0.6, enfriamiento: 4,
      opciones: [{ id: 'cobrar', texto: 'Qué suerte', efectos: { plata: 150000, estres: -3 }, porDefecto: true }],
    },
    {
      id: 'gastoImprevisto', titulo: 'Se rompe algo que necesitás',
      texto: 'El celular o la moto te dejan a pie justo esta semana.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 18 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'arreglar', texto: 'Arreglarlo ya', efectos: { plata: -200000 }, porDefecto: true },
        { id: 'aguantar', texto: 'Arreglártelas sin eso un tiempo', efectos: { estres: 6 } },
      ],
    },
    {
      id: 'charlaEnUnClub', titulo: 'Te piden una charla para entrenadores',
      texto: 'Un club vecino te invita a dar una charla sobre tu forma de trabajar.',
      etapas: ['entrenador'], cuando: { prestigioMin: 8 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'aceptar', texto: 'Dar la charla', efectos: { prestigio: 2, estres: 4 }, porDefecto: true },
        { id: 'rechazar', texto: 'Dejarlo para otra vez', efectos: {} },
      ],
    },
    {
      id: 'entrevistaEnLaRadio', titulo: 'Una radio local te entrevista',
      texto: 'Quieren hablar de tus alumnos y de cómo se forma un jugador.',
      etapas: ['entrenador'], cuando: { prestigioMin: 15 }, peso: 0.8, enfriamiento: 3,
      opciones: [
        { id: 'aceptar', texto: 'Aceptar la entrevista', efectos: { prestigio: 1.5, estres: 2, reputacion: { ambito: 'local', bono: 1 } }, porDefecto: true },
        { id: 'rechazar', texto: 'No dar entrevistas', efectos: {} },
      ],
    },
    {
      id: 'capacitacionIntensiva', titulo: 'Una capacitación intensiva para entrenadores',
      texto: 'Un entrenador de afuera dicta tres días de capacitación y quedan pocos lugares.',
      etapas: ['entrenador'], cuando: { edadMin: 20 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'anotarse', texto: 'Anotarte', efectos: { plata: -400000, capacitacion: 1, prestigio: 1, estres: 3 } },
        { id: 'dejarla', texto: 'No ahora', efectos: {}, porDefecto: true },
      ],
    },
    {
      id: 'alLimite', titulo: 'Venís al límite',
      texto: 'Entre las clases, los alumnos y todo lo demás, el cuerpo te pide una pausa.',
      etapas: ['entrenador'], cuando: { estresMin: 70 }, peso: 2, enfriamiento: 1,
      opciones: [
        { id: 'descansar', texto: 'Tomarte unos días', efectos: { estres: -25, plata: -100000 }, porDefecto: true },
        { id: 'seguir', texto: 'Seguir sin parar', efectos: { estres: 5, prestigio: -0.5 } },
      ],
    },
    {
      id: 'auspicioParaElClub', titulo: 'Una marca quiere auspiciar tu club',
      texto: 'Una marca de materiales ofrece un auspicio por ver su logo en el local.',
      etapas: ['entrenador'], cuando: { clubPropio: true, prestigioMin: 10 }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'aceptar', texto: 'Aceptar', efectos: { plata: 600000, reputacion: { ambito: 'local', bono: 1 } }, porDefecto: true },
        { id: 'rechazar', texto: 'Mantener el club sin marcas', efectos: { estres: -2 } },
      ],
    },

    // ── Pareja y vida personal ──
    {
      id: 'conocesAAlguien', titulo: 'Conocés a alguien',
      texto: 'Una persona que conociste en una reunión de amigos te escribe para salir.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 17, edadMax: 38, sinMarca: ['pareja'], marcaVieja: { ruptura: 2 } }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'salir', texto: 'Salir y ver qué pasa', efectos: { marca: 'pareja', hogar: 'conocer', plata: -60000, estres: -5 } },
        { id: 'dejarPasar', texto: 'Seguís con lo tuyo', efectos: { estres: 1 }, porDefecto: true },
      ],
    },
    {
      id: 'cenaOEntrenar', titulo: 'Cena importante o entrenamiento',
      texto: 'Tu pareja organizó una cena el mismo día de un entrenamiento fuerte.',
      etapas: ['jugador'], cuando: { conMarca: ['pareja'] }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'ir', texto: 'Ir a la cena', efectos: { estres: -8, relacionProfe: -3, plata: -50000 } },
        { id: 'entrenar', texto: 'Entrenar y compensarlo después', efectos: { estres: 4, relacionProfe: 2 }, porDefecto: true },
      ],
    },
    {
      id: 'rupturaDeLaPareja', titulo: 'Tu pareja te plantea un quiebre',
      texto: 'Entre viajes, entrenamientos y horarios, la relación se desgastó y hay que hablarlo.',
      etapas: ['jugador', 'entrenador'], cuando: { conMarca: ['pareja'], sinMarca: ['convivencia'], marcaDesde: { pareja: 2 } }, peso: 0.8, enfriamiento: 4,
      opciones: [
        { id: 'hablarlo', texto: 'Hablarlo y buscar un punto medio', efectos: { estres: 4, plata: -40000 }, porDefecto: true },
        { id: 'terminar', texto: 'Terminar la relación', efectos: { hogar: 'separarse', estres: 12 } },
      ],
    },
    {
      id: 'vivirJuntos', titulo: 'Te proponen vivir juntos',
      texto: 'Tu pareja quiere dar el paso de alquilar un lugar entre los dos.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 20, conMarca: ['pareja'], sinMarca: ['convivencia'], marcaDesde: { pareja: 2 } }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'aceptar', texto: 'Mudarse juntos', efectos: { marca: 'convivencia', hogar: 'convivir', plata: -200000, estres: -6 } },
        { id: 'esperar', texto: 'Esperar un tiempo más', efectos: { estres: 2 }, porDefecto: true },
      ],
    },
    {
      id: 'tiempoEnFamilia', titulo: 'Tu hijo te pide tiempo',
      texto: 'Hay un partido de tu hijo el mismo fin de semana que tu torneo o tus alumnos.',
      etapas: ['jugador', 'entrenador'], cuando: { conMarca: ['hijo'], marcaDesde: { hijo: 2 } }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'estarPresente', texto: 'Estar con tu hijo', efectos: { estres: -10, relacionProfe: -2, prestigio: -0.2 } },
        { id: 'cumplirElCompromiso', texto: 'Cumplir con tu compromiso', efectos: { estres: 5 }, porDefecto: true },
      ],
    },

    // ── Mudanza y estudio ──
    {
      id: 'mudarseCercaDelClub', titulo: 'Un departamento cerca del club',
      texto: 'Se libera un lugar a pocas cuadras del club. Te ahorrarías horas de viaje todas las semanas.',
      etapas: ['jugador'], cuando: { edadMin: 17, edadMax: 32, sinMarca: ['mudado'] }, peso: 0.8, enfriamiento: 6,
      opciones: [
        { id: 'mudarse', texto: 'Mudarte', efectos: { marca: 'mudado', plata: -400000, estres: -6, relacionProfe: 3 } },
        { id: 'quedarse', texto: 'Seguir donde estás', efectos: {}, porDefecto: true },
      ],
    },
    {
      id: 'becaDeEstudio', titulo: 'Te ofrecen una beca de estudio',
      texto: 'Una universidad privada te ofrece una beca por tus resultados deportivos, con exigencia de asistencia.',
      etapas: ['jugador'], cuando: { edadMin: 17, edadMax: 25, reputacionLocalMin: 20, ocupacion: ['escuela', 'facultad'] }, peso: 0.8, enfriamiento: 5,
      opciones: [
        { id: 'aceptar', texto: 'Aceptar la beca', efectos: { plata: 300000, estres: 5, reputacion: { ambito: 'local', bono: 1 } } },
        { id: 'rechazar', texto: 'Seguir como estás', efectos: {}, porDefecto: true },
      ],
    },
    {
      id: 'cambioDeCarrera', titulo: 'La facultad se te hace cuesta arriba',
      texto: 'Entre las materias y el tenis de mesa no llegás a todo, y tenés que decidir si seguís igual o aflojás.',
      etapas: ['jugador'], cuando: { edadMin: 18, edadMax: 25, ocupacion: ['facultad'] }, peso: 0.7, enfriamiento: 4,
      opciones: [
        { id: 'aflojar', texto: 'Seguir a medio ritmo', efectos: { vida: { estudio: 'medio' }, estres: -4 } },
        { id: 'seguir', texto: 'Seguir como hasta ahora', efectos: { estres: 2 }, porDefecto: true },
      ],
    },

    // ── Selección y circuito ──
    {
      id: 'selectivoConPocoAviso', titulo: 'Un selectivo con pocos días de aviso',
      texto: 'Te avisan que se adelantó una fecha de concentración y tenés que organizar el viaje de apuro.',
      etapas: ['jugador'], cuando: { edadMin: 12, edadMax: 30, reputacionLocalMin: 35 }, peso: 0.9, enfriamiento: 3,
      opciones: [
        { id: 'viajar', texto: 'Armar el viaje como sea', efectos: { plata: -150000, estres: 5, reputacion: { ambito: 'nacional', bono: 1 } } },
        { id: 'no', texto: 'Dejar pasar esta fecha', efectos: { estres: -1, relacionProfe: -2 }, porDefecto: true },
      ],
    },
    {
      id: 'concentracionEnLaSeleccion', titulo: 'Concentración extra en la Selección',
      texto: 'El cuerpo técnico suma unos días de trabajo en conjunto antes del torneo.',
      etapas: ['jugador'], cuando: { enSeleccion: true }, peso: 1.2, enfriamiento: 2,
      opciones: [
        { id: 'ir', texto: 'Ir a los días de trabajo', efectos: { estres: 5, relacionProfe: 1, reputacion: { ambito: 'nacional', bono: 1 } }, porDefecto: true },
        { id: 'quedarte', texto: 'Quedarte en tu club', efectos: { estres: -2, relacionProfe: 2 } },
      ],
    },
    {
      id: 'pruebaEnElExterior', titulo: 'Un club del exterior te invita a una prueba',
      texto: 'Un club de afuera quiere verte entrenar unos días con su plantel.',
      etapas: ['jugador'], cuando: { edadMin: 16, edadMax: 30, reputacionLocalMin: 55, sinMarca: ['pruebaEnElExterior'], europa: false }, peso: 0.7, enfriamiento: 5,
      opciones: [
        { id: 'viajar', texto: 'Viajar a probarte', efectos: { marca: 'pruebaEnElExterior', plata: -600000, estres: 5, reputacion: { ambito: 'internacional', bono: 1 } } },
        { id: 'rechazar', texto: 'Agradecer y quedarte', efectos: {}, porDefecto: true },
      ],
    },
    {
      id: 'reclamoDeLosPadres', titulo: 'Los padres de los convocados reclaman',
      texto: 'Algunos padres cuestionan quiénes quedaron en la delegación y piden hablar con vos.',
      etapas: ['entrenador'], cuando: { tecnico: true }, peso: 1.5, enfriamiento: 2,
      opciones: [
        { id: 'escuchar', texto: 'Recibirlos y explicar los criterios', efectos: { estres: 5, aprobacion: 3 }, porDefecto: true },
        { id: 'sostener', texto: 'Sostener la decisión sin reunión', efectos: { aprobacion: -4, estres: 1 } },
      ],
    },

    // ── De ayudante, con el principal del club ──
    {
      id: 'cubrirAlPrincipal', titulo: 'El principal te pide que lo cubras',
      texto: 'Tiene un compromiso y necesita que alguien dé sus clases del sábado.',
      etapas: ['entrenador'], cuando: { ayudante: true }, peso: 1.5, enfriamiento: 2,
      opciones: [
        { id: 'cubrirlo', texto: 'Cubrirlo', efectos: { relacionPrincipal: 5, estres: 5 }, porDefecto: true },
        { id: 'cobrarle', texto: 'Cubrirlo si te lo paga', efectos: { relacionPrincipal: 1, plata: 40000, estres: 4 } },
        { id: 'noPoder', texto: 'Decirle que no podés', efectos: { relacionPrincipal: -4, estres: -2 } },
      ],
    },
    {
      id: 'desacuerdoConElPrincipal', titulo: 'No están de acuerdo con un chico',
      texto: 'El principal quiere que uno de tus alumnos juegue todos los torneos. Vos creés que ahora le conviene entrenar.',
      etapas: ['entrenador'], cuando: { ayudante: true, alumnosMin: 1 }, peso: 1.5, enfriamiento: 2,
      opciones: [
        { id: 'hacerleCaso', texto: 'Hacer lo que dice', efectos: { relacionPrincipal: 4, relacionAlumnos: -3 } },
        { id: 'hablarlo', texto: 'Buscar un punto medio', efectos: { relacionPrincipal: 1, estres: 4 }, porDefecto: true },
        { id: 'defenderlo', texto: 'Defender al chico', efectos: { relacionPrincipal: -5, relacionAlumnos: 5 } },
      ],
    },
    {
      id: 'elMeritoDelPrincipal', titulo: 'Se lleva el mérito',
      texto: 'El club publica lo bien que anda un alumno tuyo y solo nombra al principal.',
      etapas: ['entrenador'], cuando: { ayudante: true, alumnosMin: 1 }, peso: 1.5, enfriamiento: 3,
      opciones: [
        { id: 'dejarloPasar', texto: 'Dejarlo pasar', efectos: { relacionPrincipal: 3, estres: 5 }, porDefecto: true },
        { id: 'decirselo', texto: 'Decírselo a solas', efectos: { relacionPrincipal: -1, estres: 1 } },
        { id: 'aclararlo', texto: 'Aclararlo en público', efectos: { relacionPrincipal: -8, prestigio: 1, reputacion: { ambito: 'local', bono: 1 } } },
      ],
    },
    {
      id: 'charlaConElPrincipal', titulo: 'El principal quiere hablar con vos',
      texto: 'Te cita a solas: no le gusta cómo venís trabajando.',
      etapas: ['entrenador'], cuando: { ayudante: true, relacionPrincipalMax: 40 }, peso: 3, enfriamiento: 1,
      opciones: [
        { id: 'escucharlo', texto: 'Escucharlo y prometer cambios', efectos: { relacionPrincipal: 8, estres: 5 }, porDefecto: true },
        { id: 'discutirle', texto: 'Decirle que está equivocado', efectos: { relacionPrincipal: -6, estres: -3 } },
      ],
    },

    // ── Alumnos y club propio ──
    {
      id: 'padreSeQueja', titulo: 'Un padre se queja del plan',
      texto: 'El padre de un alumno cree que entrenan poco el torneo y mucho la técnica.',
      etapas: ['entrenador'], cuando: { alumnosMin: 1 }, peso: 1.2, enfriamiento: 2,
      opciones: [
        { id: 'escuchar', texto: 'Escucharlo y explicarle el plan', efectos: { relacionAlumnos: 3, estres: 4 }, porDefecto: true },
        { id: 'sostener', texto: 'Mantener el plan sin cambios', efectos: { relacionAlumnos: -2, prestigio: -0.2 } },
      ],
    },
    {
      id: 'talentoSinPlata', titulo: 'Un alumno con talento y sin plata',
      texto: 'Una chica de tu grupo promete mucho, pero su familia no puede pagar las cuotas ni los torneos.',
      etapas: ['entrenador'], cuando: { alumnosMin: 2, prestigioMin: 5, sinMarca: ['talentoBecado'] }, peso: 0.9, enfriamiento: 4,
      opciones: [
        { id: 'becarla', texto: 'Becarla de tu bolsillo', efectos: { marca: 'talentoBecado', plata: -250000, prestigio: 0.5, relacionAlumnos: 2 } },
        { id: 'noPoder', texto: 'No podés sostenerlo', efectos: { estres: 3 }, porDefecto: true },
      ],
    },
    {
      id: 'elBecadoDevuelve', titulo: 'Tu alumna becada gana un torneo',
      texto: 'La alumna a la que ayudaste te dedica su primer título importante.',
      etapas: ['entrenador'], cuando: { conMarca: ['talentoBecado'], marcaDesde: { talentoBecado: 2 } }, peso: 2, enfriamiento: 1,
      opciones: [
        { id: 'celebrar', texto: 'Celebrarlo con ella y su familia', efectos: { quitarMarca: 'talentoBecado', marca: 'becadoTriunfo', prestigio: 2, estres: -8, reputacion: { ambito: 'local', bono: 1 } }, porDefecto: true },
      ],
    },
    {
      id: 'aumentoDeAlquiler', titulo: 'Te aumentan el alquiler del local',
      texto: 'El dueño del salón actualiza el precio y te da pocos días para contestar.',
      etapas: ['entrenador'], cuando: { clubPropio: true }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'pagar', texto: 'Aceptar el nuevo valor', efectos: { plata: -200000 }, porDefecto: true },
        { id: 'negociar', texto: 'Negociar con el dueño', efectos: { plata: -80000, estres: 5 } },
      ],
    },
    {
      id: 'inspeccionDelClub', titulo: 'Una inspección en el club',
      texto: 'Pasan a revisar las instalaciones: pisos, salidas y matafuegos.',
      etapas: ['entrenador'], cuando: { clubPropio: true }, peso: 0.8, enfriamiento: 3,
      opciones: [
        { id: 'adecuar', texto: 'Hacer las mejoras que piden', efectos: { plata: -300000, prestigio: 0.3 }, porDefecto: true },
        { id: 'postergar', texto: 'Pedir una prórroga', efectos: { estres: 6 } },
      ],
    },
    {
      id: 'socioConflictivo', titulo: 'Un socio arma un conflicto en el club',
      texto: 'Un socio discute con otros por los turnos de las mesas y los demás esperan que intervengas.',
      etapas: ['entrenador'], cuando: { clubPropio: true, alumnosMin: 1 }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'mediar', texto: 'Hablar con todos y poner reglas', efectos: { estres: 4, relacionAlumnos: 2 }, porDefecto: true },
        { id: 'sancionar', texto: 'Suspender al socio por unas semanas', efectos: { relacionAlumnos: -1, estres: 2, plata: -40000 } },
      ],
    },

    // ── Cuerpo y Europa ──
    {
      id: 'partidoDeFutbol', titulo: 'Un fútbol con amigos',
      texto: 'Te invitan a un partido de fútbol del fin de semana.',
      etapas: ['jugador'], cuando: { edadMin: 15, edadMax: 35, sinLesion: true }, peso: 0.9, enfriamiento: 2,
      opciones: [
        { id: 'jugar', texto: 'Jugar el partido', efectos: { estres: -6, lesion: 'leve' } },
        { id: 'no', texto: 'Cuidar el cuerpo y no ir', efectos: { estres: 1 }, porDefecto: true },
      ],
    },
    {
      id: 'dolorDeEspalda', titulo: 'Dolor de espalda de tanto estar parado',
      texto: 'Entre las clases y las horas en el piso del club, la espalda te empieza a avisar.',
      etapas: ['entrenador'], cuando: { estresMin: 40, edadMin: 30 }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'kinesiologo', texto: 'Hacer unas sesiones de kinesiología', efectos: { plata: -150000, estres: -6 } },
        { id: 'aguantar', texto: 'Aguantar con analgésicos', efectos: { estres: 7 }, porDefecto: true },
      ],
    },
    {
      id: 'extranarLaCasa', titulo: 'Extrañás a la familia',
      texto: 'Pasa una fecha importante en casa y tu torneo de la semana próxima te impide viajar.',
      etapas: ['jugador'], cuando: { europa: true }, peso: 1.5, enfriamiento: 2,
      opciones: [
        { id: 'llamar', texto: 'Hacer una videollamada larga con todos', efectos: { estres: -6 }, porDefecto: true },
        { id: 'viajar', texto: 'Sacar un pasaje y volver unos días', efectos: { plata: -900000, estres: -12, relacionProfe: -2 } },
      ],
    },

    // ── Redes y sponsors (v0.41) ──
    {
      id: 'comentarioPolemico', titulo: 'Un comentario tuyo se vuelve tema',
      texto: 'Algo que escribiste en las redes cae mal y la gente empieza a discutirlo.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 14, seguidoresMin: 400 }, peso: 0.8, enfriamiento: 2,
      opciones: [
        { id: 'disculparse', texto: 'Pedir disculpas', efectos: { estres: 3, seguidores: -0.03 }, porDefecto: true },
        { id: 'sostenerlo', texto: 'Sostener lo que dijiste', efectos: { estres: 5, seguidores: 0.12, faltaDeSponsor: 1 } },
        { id: 'borrarlo', texto: 'Borrarlo y no decir nada', efectos: { estres: 1, seguidores: -0.01 } },
      ],
    },
    {
      id: 'sponsorPideDeMas', titulo: 'Tu sponsor te pide una acción extra',
      texto: 'Una de las marcas que te patrocinan quiere que vayas a un evento suyo, fuera de lo que dice el contrato.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 14, conSponsor: true }, peso: 1, enfriamiento: 1,
      opciones: [
        { id: 'ir', texto: 'Ir al evento', efectos: { plata: 120000, estres: 4, seguidores: 0.03 }, porDefecto: true },
        { id: 'negarse', texto: 'Decir que no', efectos: { faltaDeSponsor: 1 } },
      ],
    },
    {
      id: 'entrevistaEnUnMedio', titulo: 'Te piden una entrevista',
      texto: 'Un medio deportivo quiere una nota con vos.',
      etapas: ['jugador', 'entrenador'], cuando: { edadMin: 14, seguidoresMin: 800 }, peso: 0.9, enfriamiento: 2,
      opciones: [
        { id: 'aceptar', texto: 'Dar la entrevista', efectos: { estres: 3, seguidores: 0.15, reputacion: { ambito: 'local', bono: 0.8 }, prestigio: 0.5 }, porDefecto: true },
        { id: 'declinar', texto: 'Agradecer y declinar', efectos: {} },
      ],
    },
    {
      id: 'videoDelClub', titulo: 'Un video del club se hace conocido',
      texto: 'Un video de una clase de tu club empieza a circular en las redes.',
      etapas: ['entrenador'], cuando: { clubPropio: true }, peso: 1, enfriamiento: 2,
      opciones: [
        { id: 'impulsarlo', texto: 'Pagar para que llegue a más gente', efectos: { plata: -80000, visibilidadDelClub: 25 } },
        { id: 'dejarlo', texto: 'Dejar que siga solo', efectos: { visibilidadDelClub: 10 }, porDefecto: true },
      ],
    },
  ],
};
