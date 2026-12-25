/** Dónde está una imagen del álbum, lo abra quien lo abra. */
const aca = (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url).href;
export const SOBRE = aca('sobre');
/** El dibujo de una figurita, de un título o de una medalla. */
export const figuritaDe = (id) => aca(`figuritas/${id}`);
