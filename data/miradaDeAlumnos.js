// Con qué mira un profe a los alumnos del usuario entrenador (v0.84; lo que hace el motor está en engine/entrenador/miradaDeAlumnos.js). Los umbrales de
// cansancio, estrés y debilidad son los de data/consejos.js.

export const MIRADA_DE_ALUMNOS = {
  // Cuántos ejercicios (los que menos cansan) lleva una semana liviana.
  ejerciciosLivianos: 3,
  animoBajo: 35,
  // Aceptar un pedido vale la pena si trabaja algo que no está más de estos puntos por encima de su nivel.
  margenDelPedido: 4,
};
