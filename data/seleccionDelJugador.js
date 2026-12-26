// Lo que le cuenta la Selección al jugador del usuario (v0.109.0; lo usa engine/carrera/seleccionDelJugador.js): cuándo se le avisa y los textos.
// {categoria} es 'Sub-15', {o} y {lo} salen de su concordancia y {cuando} es 'esta semana' o 'en 3 semanas'.

export const SELECCION_DEL_JUGADOR = {
  /** Hasta qué puesto del ranking que convoca (sin los que se pasan de edad) se le avisa que quedó afuera (más abajo no lo esperaba nadie). Las reservas se avisan siempre. */
  cercaHastaElPuesto: 12,
  /** Con cuántas semanas se le avisa que la Selección lo lleva a un torneo. */
  semanasAntesDelTorneo: 3,

  /** Al cerrarse la lista de un selectivo: { titulo, texto } según en qué quedó. */
  lista: {
    porRanking: { titulo: 'Te convocó la Selección', texto: 'Estás en la lista del selectivo {categoria}: entraste por el Ranking Nacional, {puesto}º entre los que pueden jugarlo. Se juega {cuando} y arma la Selección de {anio}.' },
    elegido: { titulo: 'Te convocó la Selección', texto: 'Estás en la lista del selectivo {categoria}: te eligió el cuerpo técnico. Se juega {cuando} y arma la Selección de {anio}.' },
    paseDirecto: { titulo: 'Ya tenés tu lugar en la Selección', texto: 'Por tu medalla de este año entrás directo a la Selección {categoria} de {anio}: no tenés que jugar el selectivo.' },
    reserva: { titulo: 'Quedaste como reserva', texto: 'No entraste en la lista del selectivo {categoria}, pero sos el {lugar}º de los que esperan: si alguno no puede ir, te llaman. {ranking}' },
    afuera: { titulo: 'Quedaste afuera del selectivo', texto: 'No entraste en la lista del selectivo {categoria}. {ranking}' },
  },
  /** Cómo le fue en el ranking que convoca. */
  ranking: {
    conPuesto: 'Estabas {puesto}º en el Ranking Nacional entre los que pueden jugarlo y por ranking se entró hasta el {corte}º.',
    sinPuesto: 'No tenías puesto en el Ranking Nacional y por ranking se entró hasta el {corte}º.',
  },
  /** Después de jugarse el selectivo. */
  resultado: {
    titular: { titulo: '¡Estás en la Selección!', texto: 'Te ganaste un lugar en la Selección {categoria} de {anio}.' },
    suplente: { titulo: 'Sos suplente de la Selección', texto: 'Quedaste como suplente de la Selección {categoria} de {anio}: viajás si falta alguno de los titulares.' },
    afuera: { titulo: 'No entraste a la Selección', texto: 'El selectivo no te alcanzó para la Selección {categoria} de {anio}.' },
    noJugo: { titulo: 'No jugaste el selectivo', texto: 'Estabas convocad{o} al selectivo {categoria}, pero no pudiste ir y tu lugar lo ocupó otro.' },
    noQuiso: { titulo: 'No fuiste al selectivo', texto: 'Avisaste que no ibas al selectivo {categoria} y tu lugar lo ocupó otro.' },
  },
  /** Los torneos a los que lo lleva la federación. */
  torneo: {
    va: { titulo: 'Viajás con la Selección', texto: 'Estás en la delegación {categoria} para {torneo}: se juega {cuando}. Esa semana no jugás lo de acá.' },
    lesionado: { titulo: 'La Selección te espera', texto: 'Tenés lugar en la delegación {categoria} para {torneo}, que se juega {cuando}, pero estás lesionad{o}: si no llegás, va un suplente.' },
    suplente: { titulo: 'Sos suplente para un torneo', texto: 'Sos suplente {categoria} para {torneo}, que se juega {cuando}: viajás si falta alguno de los titulares.' },
    candidato: { titulo: 'La Selección te tiene en cuenta', texto: 'Podés ir a {torneo}, que se juega {cuando}: van hasta {lugares} argentinos por categoría, los mejor ubicados, y el cuadro se arma esa semana.' },
  },
  /** Cuando avisó que no va, la semana en que se juega. */
  noVa: {
    selectivo: 'Avisaste que no vas al selectivo {categoria}. Hasta que pase la semana podés cambiar de idea.',
    torneo: '{torneo}: avisaste que no vas con la Selección. Hasta que pase la semana podés cambiar de idea.',
  },
  /** En qué está con cada selectivo antes de que se cierre la lista. */
  abierta: 'La lista se cierra {cuando}: entran los primeros {porRanking} del Ranking Nacional y los que elija el cuerpo técnico.',
  cuando: { hoy: 'esta semana', una: 'la semana que viene', varias: 'en {n} semanas' },
};
