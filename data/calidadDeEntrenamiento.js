// La calidad con que entrena el usuario (v0.119.0; ver engine/calidadDeEntrenamiento.js): con los años mueve hasta dónde puede llegar. Los números se
// calibraron para que el que entrena siempre en un club mediano llegue a lo mismo que antes de la v0.119.0.

export const CALIDAD_DE_ENTRENAMIENTO = {
  // Lo normal a cada edad: la calidad que tiene en promedio el que entrena en un club mediano. Baja con la edad porque el sparring le va quedando corto.
  normal: [[10, 1.25], [14, 1.175], [17, 1.095], [20, 1.025], [24, 0.97], [28, 0.96]],
  // Cuánto se mueve su techo por la diferencia con lo normal.
  techo: [[-0.15, 0.955], [-0.06, 0.975], [0, 1], [0.1, 1.012], [0.2, 1.022], [0.35, 1.03]],
  porSesion: 0.0025, // cuánto pesa cada sesión en el promedio: entrenando 4 veces por semana, la mitad del cambio lleva algo más de un año
  // Cómo se le cuenta: desde qué factor del techo vale cada una.
  estados: [
    { clave: 'flojo', hasta: 0.985, texto: 'Venís entrenando por debajo de lo que necesitás: con mejores compañeros o un mejor profe podés llegar más lejos.' },
    { clave: 'normal', hasta: 1.01, texto: 'Venís entrenando bien para tu edad.' },
    { clave: 'bueno', hasta: Infinity, texto: 'Venís entrenando muy bien: eso te está dejando llegar más lejos.' },
  ],
};
