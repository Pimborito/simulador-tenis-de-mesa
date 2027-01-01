// El botón para volver a la habitación (de entrenador, a la oficina), el mismo en todas las pantallas: la puerta con su cartelito. La puerta la pone la hoja de estilo.

export const HOJA_DE_VOLVER = new URL('./volver.css', import.meta.url);
export const botonDeVolver = (lugar, adonde = `a la ${lugar.toLowerCase()}`) => `<button class="puerta" data-a="salir" aria-label="Volver ${adonde}"><b>${lugar}</b></button>`;
export const BOTON_DE_VOLVER = botonDeVolver('Habitación');
