// El dibujo de una actividad, ya recortado.
import { lamina } from '../cuaderno-01/dibujos.js';
import { recorteListo } from './avance/fotos.js';

/** El recorte, que aparece de una; mientras no está hecho, la lámina entera. */
export const foto = (dibujo) => { const listo = recorteListo(dibujo); return listo ? `<img src="${listo.grande}" alt="" decoding="sync">` : lamina(dibujo); };
