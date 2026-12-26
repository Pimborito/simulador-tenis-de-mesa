// Cómo se adapta la IA durante un partido (v0.61.1, etapa D paso 2). Ver engine/partido/ia.js y engine/partido/libreta.js.
// Nada de esto cambia lo que la IA puede hacer: solo mueve los pesos con que elige, dentro de un techo que depende de qué tan bien lee
// el juego (lecturaTactica) y qué tan fría es (cabeza).

export const ADAPTACION = {
  memoria: 0.97,            // en cada punto, lo anterior de la libreta pesa un 3 % menos (los últimos ~35 puntos son los que cuentan)
  muestrasMinimas: 6,       // puntos (con el olvido ya aplicado) en que usó un golpe o una zona antes de que su balance cuente
  techoMinimo: 0.05,        // cuánto se puede mover un peso (hacia arriba o abajo) con lectura y cabeza en cero
  techoMaximo: 0.45,        // y con lectura y cabeza al máximo
  techoConDificultad: 0.6,  // lo más que puede valer el techo cuando la dificultad multiplica la lectura (v0.64.1; en normal nunca pasa de techoMaximo)
  pesoDeLaLectura: 0.7,     // del techo, cuánto depende de lecturaTactica; el resto, de cabeza
  fuerzaDelBalance: 1.4,    // cuánto se mueve un peso por cada punto de diferencia entre lo que gana con un golpe y lo que gana en general
  fuerzaContraElRival: 1.5, // cuánto pesa lo que leyó del rival al elegir el saque
  repeticionMinima: 0.4,    // v0.79.0: desde qué parte de los golpes de peloteo del rival cuenta un golpe como su costumbre
  fuerzaContraElGolpe: 2,   // v0.79.0: cuánto se mueve el peso de un golpe por cada punto de afinidad con la pelota que repite el rival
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
  // El lado que pide el plan (v0.141.0): con qué frecuencia le hace caso y cuánto menos si el rival ya está parado ahí (menos descubierta que `siEstaAhi.desde`).
  delPlan: { chance: 0.4, siEstaAhi: { desde: 0.4, chance: 0.12 } },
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

/**
 * La cabeza bajo presión (v0.64.1, etapa D paso 5). En los puntos importantes (los puntos clave del motor y los puntos de set, ver
 * `esPuntoImportante` de `engine/partido/presion.js`) quien tiene la cabeza débil se tienta: la IA le sube el peso de los golpes de
 * riesgo y le baja el de los seguros. Quien la tiene fría (desde `cabezaFria`) mantiene su juego de siempre. Solo en el motor detallado
 * (los partidos del usuario); el mundo y la calibración no cambian. Los nervios que restan habilidad en los puntos clave
 * (`engine/partido/habilidad.js`) son aparte y siguen igual.
 */
export const PRESION = {
  fuerza: 0.6,         // cuánto se mueve el peso de un golpe, como mucho, por cada unidad de tentación y de distancia al riesgo neutro (0,6 = ±60 %)
  riesgoNeutro: 0.5,   // el golpe con este riesgo no cambia de peso: los de más se eligen más y los de menos, menos
  cabezaFria: 0.75,    // proporción de `cabeza` desde la que no hay tentación; hacia 0 la tentación sube a 1
  pesoMinimo: 0.2,     // un peso nunca baja de esta proporción de lo que valía
  // Cómo reacciona cada estilo a la presión, con signo (v0.65.1): multiplica la tentación de la cabeza débil. Positivo, se tienta (más peso a los golpes
  // de riesgo); negativo, se achica (más peso a los seguros). El atacante se tienta más que el resto y el defensor se encoge; el allround, como la v0.64.1.
  estilos: { atacante: 1.3, allround: 1, defensor: -0.6 },
};

/**
 * Cuánto se la espera el que recibe cuando el otro repite siempre lo mismo (engine/partido/anticipacion.js). Se suma al ajuste de su golpe, como la afinidad con la
 * pelota: 0,1 es una pelota que le queda bastante mejor. En el peloteo desde la v0.93.0; en el saque, la recepción y la tercera bola, y de a dos, desde la v0.128.0.
 */
export const ANTICIPACION = {
  porSeguida: 0.01,     // en el peloteo, por cada vez seguida que lo repite en el mismo punto, desde la segunda
  topeDeSeguidas: 0.04,
  costumbreMinima: 0.4, // desde qué parte de sus golpes de esa fase en el partido es una costumbre
  porCostumbre: { saque: 0.1, recepcion: 0.12, tercera: 0.06, peloteo: 0.06 }, // si pega siempre el mismo
  // El que vive de dos golpes: `desde` qué parte de los de esa fase son esos dos y cuánto suma si nunca usa otro. Cada uno tiene que ser al menos `minimoDeCadaUno`.
  minimoDeCadaUno: 0.2,
  deADos: { saque: { desde: 0.75, suma: 0.06 }, peloteo: { desde: 0.65, suma: 0.05 } },
  sinLectura: 0.6,      // qué parte aprovecha quien no lee nada el juego (el resto depende de lecturaTactica y cabeza)
};
