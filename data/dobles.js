// Dobles: lo que cambia respecto de los singles (decisión del 10/12/2026).
// Las reglas (golpes alternados, rotación del saque, saque cruzado) están en engine/partido/.
// Los valores se calibran con pruebas/calibracion.js.

// Parte de los jugadores que son zurdos.
export const CHANCE_ZURDO = 0.15;

export const DOBLES = {
  // Peso de las piernas para llegar bien a la pelota en el peloteo (en singles es 0,18): después de pegar
  // hay que salir para dejarle lugar al compañero.
  pesoPiernas: 0.3,
  // Ventaja (en niveles, en el peloteo) de la pareja zurdo y diestro: los dos quedan cómodos para pegar
  // de derecha y no se estorban.
  ventajaManosOpuestas: 2,
  // Entendimiento: ventaja (en niveles, en el peloteo) que da jugar muchos partidos juntos, hasta el tope.
  entendimientoMaximo: 2.5,
  partidosParaEntendimientoMaximo: 40,
};

// Saque cruzado: va a la mitad derecha de la mesa de quien recibe. Para un diestro es su lado de derecha;
// para un zurdo, su revés. El medio (cerca de la línea central) siempre vale.
export const ZONAS_SAQUE_DOBLES = {
  diestra: ['derecha', 'medio'],
  zurda: ['reves', 'medio'],
};
