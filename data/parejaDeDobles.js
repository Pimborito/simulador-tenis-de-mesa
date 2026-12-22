// La pareja de dobles del usuario (v0.88.0): a quién puede invitar, qué tan probable es que acepte, cuándo se corta y los textos.
// La usa engine/carrera/parejaDeDobles.js. Lo que suma una pareja al jugar (manos y entendimiento) está en data/dobles.js.

export const PAREJA_DE_DOBLES = {
  /** Cuántos se le muestran para invitar: como máximo tantos de los que ya jugaron con él y de los de su club, y hasta el total con los de nivel parecido. */
  candidatos: { conocidos: 4, delClub: 5, total: 12 },
  /**
   * Chance de que acepte. Parte de `base`; baja `porNivel` por cada nivel que el invitado le lleva, y suma por conocerse. Los niveles son los de
   * `nivelGeneral` (un adulto medio anda por 58).
   */
  acepta: { base: 0.75, porNivel: 0.06, delMismoClub: 0.12, conTodoElEntendimiento: 0.3, manosOpuestas: 0.05, cansado: -0.3, cansancioAlto: 70, minimo: 0.02, maximo: 0.97 },
  /** Cómo se le cuenta esa chance (desde cuánto vale cada una). */
  probabilidades: [
    { desde: 0.7, clave: 'alta', texto: 'Seguramente acepte' },
    { desde: 0.35, clave: 'media', texto: 'Puede que acepte' },
    { desde: 0, clave: 'baja', texto: 'Difícil que acepte' },
  ],
  /** Semanas que tienen que pasar para volver a invitar a quien dijo que no o a quien dejó. */
  semanasParaInsistir: 12,
  /** Cuándo la corta el compañero: si pasa tanto sin jugar juntos, o, con chance por semana, si le saca mucho nivel. */
  corta: { semanasSinJugar: 52, nivelesDeDiferencia: 12, chancePorSemana: 0.08 },
  respuestas: {
    acepta: ['Dale, juguemos juntos.', 'Me gusta la idea: somos pareja.', 'Sí, anotanos en el próximo.'],
    nivel: 'Gracias, pero busco a alguien más cerca de mi nivel.',
    cansancio: 'Ahora estoy muy cansad{o}: prefiero no sumar dobles.',
    otro: 'Por ahora prefiero elegir pareja en cada torneo.',
  },
  /** Lo que se le avisa al usuario al cerrar la semana. */
  avisos: {
    lesion: '{nombre} está lesionad{o} y no pudo jugar el {torneo} con vos: el torneo te armó otra pareja.',
    viaje: '{nombre} estaba de viaje y no pudo jugar el {torneo} con vos: el torneo te armó otra pareja.',
    ocupado: '{nombre} jugó otra competencia esa semana y no pudo ir al {torneo} con vos: el torneo te armó otra pareja.',
    cansancio: '{nombre} llegó cansad{o} y se bajó del {torneo}: el torneo te armó otra pareja.',
    otraCategoria: 'A {nombre} y a vos les tocaban categorías de dobles distintas en el {torneo}: el torneo te armó otra pareja.',
    seRetiro: '{nombre} dejó de jugar: te quedaste sin pareja de dobles.',
    sinCategoria: '{nombre} y vos ya no comparten categoría de dobles: la pareja se terminó.',
    sinJugar: 'Hace un año que no juegan juntos y {nombre} buscó otra pareja.',
    nivel: '{nombre} creció mucho y se fue a jugar con alguien de su nivel.',
  },
};
