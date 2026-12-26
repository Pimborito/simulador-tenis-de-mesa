import { tieneDisenio } from '../comun/escudo.js';

/** La foto de la camiseta de un club, lo abra quien lo abra; la lisa, si no es del catálogo. */
export const camisetaDelClub = (id) => new URL(`./imagenes/camisetas/${tieneDisenio(id) ? id : 'neutra'}.webp`, import.meta.url).href;
