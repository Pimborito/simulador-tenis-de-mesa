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
