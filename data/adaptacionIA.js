// Cómo se adapta la IA durante un partido (v0.61.1, etapa D paso 2). Ver engine/partido/ia.js y engine/partido/libreta.js.
// Nada de esto cambia lo que la IA puede hacer: solo mueve los pesos con que elige, dentro de un techo que depende de qué tan bien lee
// el juego (lecturaTactica) y qué tan fría es (cabeza).

export const ADAPTACION = {
  memoria: 0.97,            // en cada punto, lo anterior de la libreta pesa un 3 % menos (los últimos ~35 puntos son los que cuentan)
  muestrasMinimas: 6,       // puntos (con el olvido ya aplicado) en que usó un golpe o una zona antes de que su balance cuente
  techoMinimo: 0.05,        // cuánto se puede mover un peso (hacia arriba o abajo) con lectura y cabeza en cero
  techoMaximo: 0.45,        // y con lectura y cabeza al máximo
  pesoDeLaLectura: 0.7,     // del techo, cuánto depende de lecturaTactica; el resto, de cabeza
  fuerzaDelBalance: 1.4,    // cuánto se mueve un peso por cada punto de diferencia entre lo que gana con un golpe y lo que gana en general
  fuerzaContraElRival: 1.5, // cuánto pesa lo que leyó del rival al elegir el saque
};

/**
 * Cómo la IA aprovecha dónde está parado el rival (v0.63.4, etapa C paso 5; solo en el motor detallado, que es el que publica la posición).
 * Con probabilidad `fuerza` × (techo de adaptación del jugador) × (el factor de su estilo) manda la pelota a la zona más descubierta
 * del rival (`descubiertoPorZona`); el techo ya depende de lecturaTactica y cabeza, así que quien lee poco casi no la aprovecha.
 */
export const LECTURA_DE_POSICION = {
  fuerza: 0.8,
  estilos: { atacante: 1.2, allround: 1, defensor: 0.7 }, // el atacante busca el hueco para rematar; el defensor prefiere la seguridad
  minimoDeVentaja: 0.15,                                  // si ninguna zona queda al menos así de descubierta, no hay hueco que aprovechar
};

/**
 * La memoria entre partidos con el mismo rival (v0.64.0, etapa D paso 4). Al terminar un singles del usuario, `usuario.cruces[rival].recuerdo`
 * guarda lo que el rival había visto de él (observaciones) y lo que le funcionó al rival contra él (balance); en el cruce siguiente la libreta
 * del rival arranca con una parte de eso (`engine/partido/recuerdo.js`). Lo guardado ya incluye el recuerdo con el que se arrancó, así que
 * se va suavizando solo: lo viejo pesa cada vez menos.
 */
export const RECUERDO = {
  pesoMinimo: 0.1,         // de lo guardado, cuánto entra a la libreta al arrancar con lectura y cabeza en cero
  pesoMaximo: 0.5,         // y con lectura y cabeza al máximo (el mismo nivel que fija el techo de adaptación)
  topeDeObservaciones: 60, // recepciones del usuario que guarda como mucho (si hay más, se achican todos en la misma proporción)
  topeDeBalance: 60,       // puntos ganados y perdidos que guarda como mucho
  maximoDeRivales: 40,     // a cuántos rivales distintos recuerda como mucho (se descarta al que hace más que no cruza)
  olvidoPorAnio: 0.5,      // por cada año que cumplió el usuario desde el último cruce, lo guardado pesa esto de lo anterior
  decimales: 1,            // cuántos decimales guarda (para que el archivo no crezca)
};
