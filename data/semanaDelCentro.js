// La semana del jugador en el centro de Mirandela (v0.82): la arma el cuerpo técnico, pero la adapta a cómo ve al jugador. Lo que hace el motor
// está en engine/carrera/semanaDelCentro.js; el centro y su profe, en data/internacional/europa.js. Las noches, el sábado a la tarde y el domingo
// son del jugador.

export const SEMANA_DEL_CENTRO = {
  // Para cada tipo de semana (los mismos que en data/planDelProfe.js): cuántas mañanas y tardes de lunes a viernes entrena, la intensidad de la
  // tarde (null: la del centro, más fuerte en las concentraciones) y si hace el físico del sábado. La mañana siempre es suave.
  modos: {
    normal: { mananas: 5, tardes: 5, intensidadTarde: null, fisico: true },
    ritmo: { mananas: 5, tardes: 5, intensidadTarde: null, fisico: true },
    torneo: { mananas: 3, tardes: 4, intensidadTarde: 'normal', fisico: false },
    cansado: { mananas: 3, tardes: 4, intensidadTarde: 'suave', fisico: false },
    fundido: { mananas: 1, tardes: 3, intensidadTarde: 'suave', fisico: false },
    volviendo: { mananas: 2, tardes: 4, intensidadTarde: 'suave', fisico: false },
    lesionado: { mananas: 0, tardes: 0, intensidadTarde: 'suave', fisico: false },
  },
  // En qué orden se conservan los turnos cuando hay menos: los últimos son los primeros que se sacan.
  ordenDeMananas: ['lunes', 'miercoles', 'viernes', 'martes', 'jueves'],
  ordenDeTardes: ['martes', 'jueves', 'lunes', 'miercoles', 'viernes'],
  // Lo que el jugador no puede poner en sus franjas mientras está en el centro.
  noDisponibles: ['club', 'clase', 'darClases', 'campamento'],
  // Lo que completa el centro si el jugador deja libres estas franjas.
  siQuedaLibre: [
    { dia: 'domingo', franja: 'manana', actividad: { tipo: 'descanso' } },
    { dia: 'domingo', franja: 'tarde', actividad: { tipo: 'analisisVideo' } },
  ],
};

// Lo que dice el cuerpo técnico. {torneo}, {cuando} y {zona} se llenan con los datos de la semana; {o}
// concuerda con el jugador o la jugadora (o/a).
export const TEXTOS_DEL_CENTRO = {
  presentacion: 'Esta es tu semana en el centro. Las noches, el sábado a la tarde y el domingo los manejás vos.',
  modo: {
    normal: 'Doble turno de lunes a viernes y físico el sábado.',
    concentracion: 'Concentración con la Selección: doble turno, con la tarde fuerte, y físico el sábado.',
    torneo: 'Se viene el {torneo} ({cuando}): bajamos la carga para que llegues fresc{o}.',
    cansado: 'Te vemos cansad{o}: menos turnos y todo suave.',
    fundido: 'Te vemos fundid{o}: lo mínimo en la mesa y a descansar.',
    volviendo: 'Estás volviendo de una lesión: menos turnos y todo suave.',
    lesionado: 'Con la lesión ({zona}) no se entrena: a descansar y recuperarte.',
  },
  estudio: 'Los martes y jueves a la mañana seguís la escuela a distancia.',
};
