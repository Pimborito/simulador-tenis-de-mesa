// Lo que comparten Mi club del jugador y el del entrenador: la camiseta en grande, al costado, y el encabezado con el escudo.

import { tieneDisenio } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { camisetaDelClub } from '../imagenes.js';

/** La camiseta en grande. La de un club que no es del catálogo lleva su escudo puesto encima. */
export const camiseta = ({ clubId, prenda, escudo }) => `<div class="objeto camiseta-grande"><img src="${prenda ?? camisetaDelClub(clubId)}" alt="">${tieneDisenio(clubId) || !escudo ? '' : `<span class="parche">${escudo}</span>`}</div>`;
export const encabezado = ({ escudo, club }) => `<header>${escudo}<h2>${limpio(club)}</h2></header>`;
