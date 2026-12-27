// Los botones de papel: un cartelito con su dibujo. El dorado es para avanzar; el de papel, para todo lo demás. La flecha es solo para volver atrás.

const DIBUJOS = {
  atras: '<path d="M20 12H5M11 5l-7 7 7 7"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  ajustes: '<circle cx="12" cy="12" r="3.1"/><circle cx="12" cy="12" r="6.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  dado: `<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path class="puntos" d="${[[8.2, 8.2], [15.8, 8.2], [12, 12], [8.2, 15.8], [15.8, 15.8]].map(([x, y]) => `M${x} ${y}h.01`).join('')}"/>`,
};
export const HOJA_DEL_CARTELITO = new URL('./cartelito.css', import.meta.url);
/** @param {{ dibujo: keyof typeof DIBUJOS, texto: string, accion: string, para?: 'a'|'menu', clase?: string }} op `para`: quién atiende el botón, la pantalla (`data-a`) o el menú (`data-menu`) */
export const cartelito = ({ dibujo, texto, accion, para = 'a', clase = '' }) => `<button class="cartelito ${clase}" data-${para}="${accion}"><svg viewBox="0 0 24 24" aria-hidden="true">${DIBUJOS[dibujo]}</svg>${texto}</button>`;
