/** Dónde está una imagen de la laptop, la abra quien la abra. */
export const imagen = (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url).href;
