// Las intenciones del detalle simple de los partidos en vivo (v0.91.0): el usuario dice qué busca con el golpe y el jugador elige con qué pegar y a dónde,
// con su estilo, su plan y lo que le aconsejó el profe. Lo que hace el motor está en engine/partido/intencion.js.
//
// riesgo: cuánto prefiere los golpes de riesgo (positivo) o los seguros (negativo). afinidad: cuánto mira que el golpe le quede bien a la pelota que
// llega; con esos números, quien lee la pelota al elegir la intención gana lo mismo que quien juega en táctico con las ayudas a la vista (pruebas/revisiones/
// detalle-del-partido.js). alHueco: si manda la pelota siempre al lugar más descubierto del rival.

export const INTENCIONES = {
  atacar: { nombre: 'Atacar', riesgo: 3, afinidad: 12, alHueco: false },
  asegurar: { nombre: 'Asegurar', riesgo: -1.6, afinidad: 15, alHueco: false },
  mover: { nombre: 'Mover al rival', riesgo: 0, afinidad: 8, alHueco: true },
};

/** Lo que se le dice al usuario de cada intención según el golpe que le toca. */
export const TEXTOS_DE_INTENCION = {
  saque: { atacar: 'Un saque difícil, para definir en la tercera.', asegurar: 'Un saque que controlás bien, sin regalar el punto.', mover: 'Sacás lejos de donde está parado.' },
  recepcion: { atacar: 'Atacás el saque para tomar la iniciativa.', asegurar: 'Devolvés sin arriesgar.', mover: 'Devolvés donde no está.' },
  tercera: { atacar: 'Vas a buscar el punto.', asegurar: 'Seguís el punto con una pelota segura.', mover: 'La mandás al hueco para hacerlo correr.' },
  peloteo: { atacar: 'Pegás para ganar el punto.', asegurar: 'La ponés y esperás una mejor.', mover: 'La mandás al hueco para hacerlo correr.' },
};

/** Cuánto pesa de más el golpe que le aconsejó el profe (el saque y la tercera del plan, la recepción del ajuste entre sets). */
export const PESO_DEL_CONSEJO = 1.5;
/** Mirando el partido (v0.168.0) el que juega es su jugador: a la recepción que le dijo el profe entre sets le hace caso casi siempre. */
export const PESO_DEL_CONSEJO_MIRANDO = 12;
