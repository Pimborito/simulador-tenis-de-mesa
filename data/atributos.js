// Atributos del jugador (escala 0 a 100), agrupados por categoría.
// La categoría define cómo influye la edad en el aprendizaje (ver engine/progresion.js).

export const ATRIBUTOS = {
  saque: { nombre: 'Saque', categoria: 'tecnico' },
  recepcion: { nombre: 'Recepción', categoria: 'tecnico' },
  derecha: { nombre: 'Derecha', categoria: 'tecnico' },
  reves: { nombre: 'Revés', categoria: 'tecnico' },
  juegoCorto: { nombre: 'Juego corto', categoria: 'tecnico' },
  bloqueo: { nombre: 'Bloqueo y contraataque', categoria: 'tecnico' },
  defensa: { nombre: 'Defensa', categoria: 'tecnico' },
  piernas: { nombre: 'Piernas', categoria: 'fisico' },
  resistencia: { nombre: 'Resistencia', categoria: 'fisico' },
  cabeza: { nombre: 'Cabeza', categoria: 'mental' },
  consistencia: { nombre: 'Consistencia', categoria: 'mental' },
  lecturaTactica: { nombre: 'Lectura táctica', categoria: 'mental' },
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
