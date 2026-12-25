/** Dónde está una imagen del placard, lo abra quien lo abra. */
export const imagen = (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url).href;
export const DE_LOS_OBJETOS = ['paleta', 'zapatillas', 'vincha', 'reloj', 'botiquin'].map(imagen);
