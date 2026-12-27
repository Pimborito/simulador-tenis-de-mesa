// El minuto (time-out) en los partidos del usuario (v0.141.0; lo usa engine/partido/minuto.js): uno por partido, y lo pide el profe cuando le parece. Qué tan bien lo hace depende de
// cómo es: el nivel dice si lo guarda para cuando hace falta y si lo que ve es cierto, y el carácter, cómo sale el jugador. El rival también tiene su profe.

export const MINUTO = {
  /** Qué tan bien ve el partido, de 0 (a ciegas) a 1: por su nivel, más un poco si es de los tácticos o de cabeza y si se conocen (relación de 0 a 100). */
  ojo: { porNivel: [[25, 0.05], [50, 0.45], [70, 0.75], [90, 0.95]], enSuEspecialidad: { tactica: 0.1, cabeza: 0.05 }, porRelacion: [[0, -0.1], [50, 0], [100, 0.1]] },

  /** Cuánto hace falta parar el partido, de verdad: se suma lo que pasa después de cada punto. */
  haceFalta: {
    racha: { desde: 3, suma: 0.4, porPunto: 0.12 },   // el rival viene haciendo todos
    abajo: { desde: 2, hasta: 5, suma: 0.2 },         // abajo, pero cerca
    seVaElSet: { desde: 8, suma: 0.2 },               // el rival está por cerrarlo
    seVaElPartido: 0.15,                              // y con ese set, el partido
    setPerdido: { diferencia: 6, suma: -0.7 },        // ya no hay nada que salvar en ese set
    vieneBien: { desde: 2, suma: -0.6 },              // el que está haciendo los puntos es el suyo
  },
  /** Desde cuánto lo pide: en el último set que puede perder y, por cada otro que le queda, cuánto más lo cuida. */
  umbral: { enElUltimoSet: 0.5, porSetQueQueda: 0.17 },
  caracter: { exigente: 0.05, equilibrado: 0, contenedor: -0.05 }, // el exigente aguanta un poco más
  /** Cuánto se equivoca al mirar cada punto (desvío): con el ojo en 0 y en 1. */
  seEquivoca: [0.42, 0.03],
  puntosMinimos: 4, // nadie lo pide con el set recién empezado

  /** Durante cuántos puntos se nota. */
  dura: 14,
  /**
   * Cómo sale el jugador, según el carácter del profe y lo nervioso que estaba (de 0 a 1: el estrés, y más si se juega algo). `nervios` pesa solo en los puntos clave (menos es más
   * tranquilo) y `empuje` en todos los golpes; los números son del tamaño del coucheo (COUCHEO, data/entrenador.js).
   */
  nervioso: { estresDesde: 15, estresHasta: 75, siSeJuegaAlgo: 0.2 },
  sale: {
    contenedor: { siNervioso: { nervios: -5, empuje: 0.6 }, siTranquilo: { nervios: -0.6, empuje: 0.4 } },
    equilibrado: { siNervioso: { nervios: -2.4, empuje: 0.5 }, siTranquilo: { nervios: 0, empuje: 1 } },
    exigente: { siNervioso: { nervios: 3, empuje: -1.8 }, siTranquilo: { nervios: 0, empuje: 2.2 } },
  },
  /** Lo bueno que hace llega según el ojo del profe: con el ojo en 0, esta parte. Lo malo llega siempre entero. */
  sinOjo: 0.3,
  /** Parar cuando uno viene haciendo todos los puntos lo enfría: a los suyos si se equivocó, al rival si lo pidió bien. */
  enfria: { desde: 3, empuje: -1.5 },
  /** Con qué chance el jugador le hace caso con el plan cuando el punto no lo decide el usuario, según la relación. */
  haceCaso: [[0, 0.4], [50, 0.75], [100, 0.95]],
  /** El profe de los que no tienen uno en el mundo (los de otros países): el nivel va con el del jugador. */
  deAfuera: { caracter: 'equilibrado', especialidad: 'tecnica', relacion: 60, nivelMinimo: 40, nivelMaximo: 90 },
};

/** Lo que escribe el profe: qué vio (por el plan que propone) y cómo se lo dice. */
export const TEXTOS_DEL_MINUTO = {
  titulo: 'Minuto', texto: 'Tu profe pidió minuto.', seguir: 'Seguir como venía', hacerCaso: 'Hacerle caso: {plan}',
  ve: {
    atacarReves: ['De revés está sufriendo.', 'Buscáselo.'], atacarDerecha: ['De derecha está sufriendo.', 'Buscásela.'], agresivo: ['Lo estás esperando demasiado.', 'Pegá vos primero.'],
    seguro: ['Estás regalando.', 'Metela una más y que se apure él.'], equilibrado: ['Estás bien parado.', 'Jugá lo tuyo.'],
  },
  sigue: ['Lo que hacés está bien.', 'Seguí igual.'],
  animo: {
    exigente: { nervioso: 'Dejá de pensar y jugá.', tranquilo: 'Ahora apretá los dientes.' }, equilibrado: { nervioso: 'Respirá, punto a punto.', tranquilo: 'Dale, que está para vos.' },
    contenedor: { nervioso: 'Tranquilo, respirá. Estoy acá.', tranquilo: 'Estás bien, disfrutalo.' },
  },
  /** Cómo salió, para mostrarlo. */
  sale: { tranquilo: 'Salís más tranquilo', conEmpuje: 'Salís con más empuje', apretado: 'Salís más nervioso', frio: 'Te cortó la racha', igual: 'Salís igual que antes' },
};
