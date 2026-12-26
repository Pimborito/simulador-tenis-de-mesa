/** Dónde está una imagen del perfil, lo abra quien lo abra. */
export const imagen = (nombre) => new URL(`./imagenes/${nombre}.webp`, import.meta.url).href;
export const COSAS = ['paleta', 'zapatillas', 'vincha', 'reloj', 'botiquin'].map(imagen);
