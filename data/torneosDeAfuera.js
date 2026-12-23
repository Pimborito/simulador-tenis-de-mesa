// Los torneos de afuera a los que se puede anotar el usuario (v0.89.0): cuántas semanas ve por delante, cómo se le cuenta la chance de entrar y los avisos.
// Los usa engine/carrera/torneosDeAfuera.js. El calendario, los costos y los cupos están en data/internacional/circuito.js.

export const TORNEOS_DE_AFUERA = {
  /** Cuántas semanas del calendario se ven, contando la de hoy. */
  semanasALaVista: 12,
  /** Cómo se cuenta la chance de entrar con el ranking de hoy (desde cuánto vale cada una). */
  entrada: [
    { desde: 0.95, clave: 'segura', texto: 'Entrás casi seguro' },
    { desde: 0.55, clave: 'probable', texto: 'Es probable que entres' },
    { desde: 0.15, clave: 'dificil', texto: 'Está difícil entrar' },
    { desde: 0, clave: 'casiImposible', texto: 'Con tu ranking de hoy es casi imposible' },
  ],
  /** Por qué no puede anotarse a uno por invitación (WTT Champions, Copa del Mundo y WTT Finals). */
  porInvitacion: {
    conPuesto: 'Invitan solo a los primeros {maximo} del ranking mundial, y estás {puesto}º',
    sinPuesto: 'Invitan solo a los primeros {maximo} del ranking mundial, y todavía no tenés puesto',
  },
  /** Por qué se anotó y no lo jugó. La plata se avisa aparte (freno `sinPlata`). */
  avisos: {
    cupoArgentino: 'No entraste a {torneo}: la federación llenó el cupo argentino con jugadores mejor ubicados.',
    cuadroLleno: 'No entraste a {torneo}: se anotaron demasiados con mejor ranking que vos.',
    sinRanking: 'No entraste a {torneo}: invitan solo a los primeros del ranking mundial.',
    ocupado: 'No fuiste a {torneo}: esa semana tenías {conQue}.',
    otroViaje: 'No fuiste a {torneo}: esa semana estabas de viaje con otra competencia.',
    sinCuadro: 'No entraste a {torneo}: no hubo lugar en tu categoría.',
  },
};
