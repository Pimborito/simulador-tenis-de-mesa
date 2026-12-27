// El botón del menú, el mismo en todas las pantallas de una vida: va al lado de la puerta. Lo que abre está en menu.js.
import { cartelito, HOJA_DEL_CARTELITO } from '../objetos/cartelito.js';

export const HOJAS_DEL_BOTON = [HOJA_DEL_CARTELITO, new URL('./boton.css', import.meta.url)];
export const BOTON_DEL_MENU = cartelito({ dibujo: 'menu', texto: 'Menú', accion: 'abrir', para: 'menu', clase: 'del-menu' });
