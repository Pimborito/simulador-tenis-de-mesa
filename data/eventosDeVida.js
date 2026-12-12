// Eventos de vida (v0.32): cosas que le pasan al usuario fuera de la cancha, con opciones que cambian la plata, el estrés, la
// relación con el profe, la reputación, la ocupación o el prestigio. Todo se edita acá sin tocar la lógica (engine/eventos.js).
//
// Cada evento:
//   id, titulo, texto
//   etapas: ['jugador'] | ['entrenador'] | las dos
//   cuando: condiciones (todas tienen que cumplirse): edadMin, edadMax, reputacionLocalMin, relacionProfeMin, estresMin,
//           prestigioMin, saldoRealMax (saldo en pesos de 2026), ocupacion (una de las que dice), clubPropio (true o false)
//   peso: qué tan seguido sale frente a los demás; enfriamiento: años antes de que pueda repetirse
//   opciones: [{ id, texto, efectos, porDefecto? }]; si no contesta, vale la opción porDefecto
// Efectos (plata en pesos de 2026; se escala con el índice de inflación):
//   plata (+ entra, - sale; una opción que no puede pagar no se ofrece), estres, relacionProfe, reputacion { ambito, bono },
//   ocupacion, prestigio, capacitacion (módulos de capacitación sumados), ayudaDeLaFamilia (plata que pone la familia: baja lo que
//   le queda de ayuda; solo antes de los 24)

export const EVENTOS = {
  // Probabilidad por semana de que pase algún evento (alrededor de dos por año) y tope de eventos sin contestar.
  chanceSemanal: 0.04,
  semanasDeEnfriamientoGlobal: 5, // entre un evento y el siguiente

  // Qué hace el decisor automático: pesos con los que puntúa cada opción.
  decisor: { porPlata: 1, porEstres: 0.6, porEstresAlto: 1.6, estresAltoDesde: 55, porRelacion: 0.5, porReputacion: 1, porPrestigio: 1, porCapacitacion: 1.5, plataDeReferencia: 100000 },

  lista: [
    {
      id: 'sponsorDelBarrio', titulo: 'Un comercio del barrio te ofrece auspicio',
      texto: 'Una casa de deportes del barrio vio tus resultados y quiere ponerte su logo en la remera a cambio de una ayuda.',
      etapas: ['jugador'], cuando: { edadMin: 12, reputacionLocalMin: 30 }, peso: 1, enfriamiento: 3,
      opciones: [
        { id: 'aceptar', texto: 'Aceptar el auspicio', efectos: { plata: 400000, reputacion: { ambito: 'local', bono: 1 } }, porDefecto: true },
        { id: 'rechazar', texto: 'Agradecer y rechazar', efectos: {} },
      ],
    },
    {
      id: 'epocaDeExamenes', titulo: 'Época de exámenes',
      texto: 'Se juntan las pruebas del colegio o de la facultad con las semanas de entrenamiento.',
      etapas: ['jugador'], cuando: { edadMin: 12, edadMax: 26, ocupacion: ['escuela', 'facultad'] }, peso: 1.2, enfriamiento: 1,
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
        { id: 'responder', texto: 'Responderle', efectos: { estres: 6, reputacion: { ambito: 'local', bono: 1 } } },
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
        { id: 'aceptar', texto: 'Aceptar el trabajo', efectos: { ocupacion: 'trabajo', estres: -3 } },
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
  ],
};
