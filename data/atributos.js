// Atributos del jugador, agrupados por categoría. La escala de 0 a 100 es la de Argentina; la élite mundial
// pasa de 100 (ver ESCALA).
// La categoría define cómo influye la edad en el aprendizaje (ver engine/progresion.js).
// El grupo de madurez define hasta qué parte del techo se puede llegar a cada edad (data/madurez.js).

export const ATRIBUTOS = {
  saque: { nombre: 'Saque', categoria: 'tecnico', madurez: 'tecnica' },
  recepcion: { nombre: 'Recepción', categoria: 'tecnico', madurez: 'tecnica' },
  derecha: { nombre: 'Derecha', categoria: 'tecnico', madurez: 'tecnica' },
  reves: { nombre: 'Revés', categoria: 'tecnico', madurez: 'tecnica' },
  juegoCorto: { nombre: 'Juego corto', categoria: 'tecnico', madurez: 'tecnica' },
  bloqueo: { nombre: 'Bloqueo y contraataque', categoria: 'tecnico', madurez: 'tecnica' },
  defensa: { nombre: 'Defensa', categoria: 'tecnico', madurez: 'tecnica' },
  piernas: { nombre: 'Piernas', categoria: 'fisico', madurez: 'fisica' },
  resistencia: { nombre: 'Resistencia', categoria: 'fisico', madurez: 'fisica' },
  cabeza: { nombre: 'Cabeza', categoria: 'mental', madurez: 'mental' },
  consistencia: { nombre: 'Consistencia', categoria: 'mental', madurez: 'mental' },
  lecturaTactica: { nombre: 'Lectura táctica', categoria: 'mental', madurez: 'tactica' },
};

export const CLAVES_ATRIBUTOS = Object.keys(ATRIBUTOS);

// Estilos de juego: pesos de cada atributo para calcular el nivel general
// y para orientar el entrenamiento automático de los jugadores del mundo.
export const ESTILOS = {
  atacante: {
    nombre: 'Atacante',
    pesos: { saque: 1, recepcion: 1, derecha: 1.6, reves: 1.2, juegoCorto: 0.8, bloqueo: 0.8, defensa: 0.2, piernas: 1, resistencia: 0.5, cabeza: 0.8, consistencia: 0.8, lecturaTactica: 0.6 },
  },
  allround: {
    nombre: 'All-round',
    pesos: { saque: 1, recepcion: 1, derecha: 1.2, reves: 1.2, juegoCorto: 1, bloqueo: 1.1, defensa: 0.5, piernas: 0.9, resistencia: 0.6, cabeza: 0.8, consistencia: 1, lecturaTactica: 0.7 },
  },
  defensor: {
    nombre: 'Defensor',
    pesos: { saque: 0.9, recepcion: 1, derecha: 0.8, reves: 0.8, juegoCorto: 1, bloqueo: 0.8, defensa: 1.8, piernas: 1, resistencia: 0.9, cabeza: 0.8, consistencia: 1.2, lecturaTactica: 0.7 },
  },
};

// Escala extendida (decisión del 11/12/2026): 0 a 100 es la escala del juego en Argentina; la élite mundial
// pasa de 100 (la figura de Brasil, unos 105; el número 1 del mundo, unos 108). Techo máximo de un atributo:
// común para cualquier jugador, más alto para el fenómeno argentino (nivel de hasta unos 103, top 20 a 30
// del mundo) y más todavía para la élite mundial. Las fórmulas del motor que leen un atributo como
// proporción (consistencia, resistencia, cabeza) lo toman con tope en maximoEnFormulas.
export const ESCALA = { techoComun: 99, techoFenomeno: 106, techoElite: 112, maximoEnFormulas: 100 };

/** Un atributo como proporción de 0 a 1 (con tope: pasar de 100 no da más que 100 en estas fórmulas). */
export function proporcionDeAtributo(valor) {
  return Math.min(valor, ESCALA.maximoEnFormulas) / ESCALA.maximoEnFormulas;
}
