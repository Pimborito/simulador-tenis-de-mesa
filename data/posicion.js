// El posicionamiento de los jugadores en el punto (v0.63, etapa C del punto interactivo). Los números del estado de cada jugador
// (distancia a la mesa, lugar lateral y equilibrio) y de cómo lo mueven los golpes; la lógica está en engine/partido/posicion.js.
// Todo vale solo para el motor detallado (los partidos del usuario): el rápido y el mundo no tienen posición.
//
// Las tres magnitudes:
// - `distancia`: de 0 (pegado a la mesa) a 1 (muy lejos). `cercania` la dice con palabras: cerca, media o lejos.
// - `lateral`: de -1 (todo al lado del revés) a 1 (todo al lado de la derecha), 0 es el centro.
// - `equilibrio`: de 0 (desarmado) a 1 (bien parado).
// - `fatiga` (v0.63.2): de 0 (fresco) a 1 (reventado). Entra con parte del cansancio de la semana y sube con cada golpe; mientras más
//   fatiga, peor se acomoda entre golpes.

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
    lateral: { base: 0.35, porPiernas: 0.45, delTiempo: 0.3 }, // `delTiempo`: qué parte del tiempo que gana con un globo le sirve para volver al medio
    distancia: { base: 0.3, porPiernas: 0.4 },
    equilibrio: { base: 0.4, porPiernas: 0.4 },
  },
  /**
   * La fatiga dentro del punto (v0.63.2). Arranca con una parte del `cansancio` con el que entra al partido (de 0 a 100), sube con cada
   * golpe (menos con más `resistencia`, más con un golpe de riesgo, y distinto según el estilo: el defensor aguanta los peloteos largos)
   * y le quita a la recuperación entre golpes una proporción de lo que recuperaría fresco.
   */
  fatiga: {
    inicialPorCansancio: 0.5,
    porGolpe: 0.012,
    /** Cuánto del desgaste por golpe se evita con la resistencia (a resistencia 100 se evita esta parte). */
    alivioPorResistencia: 0.6,
    /** Cuánto más cansa un golpe por su riesgo (un remate cansa más que un toque). */
    porRiesgo: 0.8,
    ritmoPorEstilo: { atacante: 1.1, allround: 1, defensor: 0.8 },
    /** Con fatiga 1 recupera esta proporción menos de lo que recuperaría fresco. */
    recuperaMenosPorFatiga: 0.5,
  },
  /** Un golpe forzado (de riesgo alto) deja al que pega fuera de posición: el equilibrio baja en proporción al riesgo que pasa de `riesgoDesde`. */
  desarme: { riesgoDesde: 0.3, peso: 0.25 },
  /** Cuánto cuesta en equilibrio que la pelota lo saque de su distancia habitual (adelante o atrás), según el recorrido y las piernas. */
  estirada: { porDistancia: 0.15 },
  /**
   * Cuánto pesa la posición del que pega en su golpe (v0.63.1). Entra como el `ajuste` de los golpes (el mismo que la afinidad con la
   * pelota que llega, ver efectividad.js) y está centrado: un jugador parado como suele estar no gana ni pierde, solo cuenta lo que se
   * aparta de ahí. `referencia` es el equilibrio con el que se pega en promedio, para cada zona a la que va la pelota que llega (ir a una punta
   * siempre cuesta más equilibrio que ir al medio, y eso ya lo paga `costoDeZona`: lo que suma acá es llegar mejor o peor parado que
   * lo normal para esa zona, por ejemplo cuando al rival lo agarran cargado del otro lado); `centro` es la distancia a la mesa a partir de la cual
   * una pelota corta cuesta (si está más lejos) o una larga y rápida cuesta (si está más cerca).
   */
  efecto: {
    equilibrio: { peso: 0.07, referencia: { derecha: 0.74, medio: 0.9, reves: 0.76 } },
    distancia: { pesoPelotaCorta: 0.04, pesoPelotaLarga: 0.04, centro: 0.5, referencia: -0.004 },
    /**
     * Lo que corre de costado hasta la pelota (v0.141.0), comparado con lo que se corre en promedio para una pelota a esa zona (`referencia`). Lo que corre de más, porque lo
     * llevaron de una punta a la otra, le cuesta `siSeCruza` por unidad (1 es media mesa); estar ya parado ahí casi no ayuda (`siEstabaAhi`): si ayudara más, atacar siempre el lado
     * flojo dejaría de servir. `promedio` es lo que cuesta en promedio y se descuenta, así el conjunto no mueve nada.
     */
    recorrido: { siSeCruza: 0.5, siEstabaAhi: 0.02, promedio: 0.0215, referencia: { derecha: 0.87, medio: 0.15, reves: 0.83 } },
  },
  /**
   * Salir antes para un lado (v0.141.0; engine/partido/anticipacion.js). Si siempre lo llevan de una punta a la otra, al volver se corre
   * un poco para el otro lado, y ahí es donde sirve el contrapié. `fuerza`: hasta cuánto se corre (1 es media mesa) si el otro hace siempre lo mismo y él lee todo; `prudencia`: cuántas veces tiene
   * que verlo para creérselo a medias; `memoria`: lo que pesa cada vez anterior.
   */
  saleAntes: { fuerza: 0.27, prudencia: 6, memoria: 0.94 },
  /**
   * El contrapié (v0.155.0): al que viene apretado (`aprieto`, data/aprieto.js) y volviendo de una punta, la pelota que le mandan atrás lo agarra a contramano y le cuesta como si
   * corriera de más: `fuerza` por lo que le falta de piernas para `piernas`, entero desde 1 de aprieto. Al que está tranquilo no le cambia nada.
   */
  contrapie: { fuerza: 0.55, piernas: 1.8 },
  /** Cuánto de la distancia que le pide la pelota llega a recorrer al golpear (según sus piernas). */
  movilidad: { base: 0.5, porPiernas: 0.5 },
};
