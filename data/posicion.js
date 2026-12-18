// El posicionamiento de los jugadores en el punto (v0.63, etapa C del punto interactivo). Los números del estado de cada jugador
// (distancia a la mesa, lugar lateral y equilibrio) y de cómo lo mueven los golpes; la lógica está en engine/partido/posicion.js.
// Todo vale solo para el motor detallado (los partidos del usuario): el rápido y el mundo no tienen posición.
//
// Las tres magnitudes:
// - `distancia`: de 0 (pegado a la mesa) a 1 (muy lejos). `cercania` la dice con palabras: cerca, media o lejos.
// - `lateral`: de -1 (todo al lado del revés) a 1 (todo al lado de la derecha), 0 es el centro.
// - `equilibrio`: de 0 (desarmado) a 1 (bien parado).

export const POSICION = {
  /** Dónde se para cada estilo cuando no lo corren: el atacante cerca de la mesa, el defensor lejos. */
  distanciaBase: { atacante: 0.2, allround: 0.45, defensor: 0.8 },
  /** Hasta dónde llegan las etiquetas: menos que `cerca` es cerca, más que `lejos` es lejos, y entre las dos, media. */
  cercania: { cerca: 0.33, lejos: 0.66 },
  /** A qué lado tiene que ir el que recibe, según la zona de la mesa a la que va la pelota. */
  lateralDeZona: { derecha: 0.8, medio: 0, reves: -0.8 },
  /** Cuánto lo corre la pelota que llega de su lugar base: una corta lo acerca, una larga y rápida lo manda para atrás. */
  empujeDeLaPelota: { profundidad: { corta: -0.2, media: 0, larga: 0.15 }, velocidad: 0.25 },
  /** Cuánto cuesta en equilibrio llegar a la pelota: por lo que hay que correr de lado y por lo difícil que viene. */
  equilibrio: { porRecorrido: 0.45, porDificultad: 0.3, dificultadDesde: 0.5, minimo: 0.05 },
  /** Cuánto se acomoda entre golpe y golpe, según sus piernas (de 0 a 1 es la proporción del camino que recupera). */
  recuperacion: {
    lateral: { base: 0.35, porPiernas: 0.45 },
    distancia: { base: 0.3, porPiernas: 0.4 },
    equilibrio: { base: 0.4, porPiernas: 0.4 },
  },
  /** Cuánto de la distancia que le pide la pelota llega a recorrer al golpear (según sus piernas). */
  movilidad: { base: 0.5, porPiernas: 0.5 },
};
