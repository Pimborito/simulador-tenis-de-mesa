// El escudo inventado de la Selección, dibujado por código: lo usan la app del celular y la carta que avisa.

const RAYOS = Array.from({ length: 12 }, (_, i) => `<path d="M0-13.500l2.100 5h-4.200z" transform="rotate(${i * 30})"/>`).join('');
/** El sol solo, para cuando el fondo ya es celeste y blanco. */
export const SOL = `<svg viewBox="-15 -15 30 30" aria-hidden="true"><g fill="#f2a81d">${RAYOS}<circle r="7.200"/></g></svg>`;
export const EMBLEMA = `<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 2.500c8 4.500 17 5.500 26 5.500v26c0 16-10.500 26.500-26 33.500C14.500 60.500 4 50 4 34V8c9 0 18-1 26-5.500z" fill="#fff" stroke="#17456f" stroke-width="3.500"/>
  <path d="M7 10.900c4.200-.2 8.200-.6 12-1.400v50.300C11.300 54.600 7 46.700 7 34zM53 10.900c-4.200-.2-8.200-.6-12-1.400v50.300C48.700 54.600 53 46.700 53 34z" fill="#6fb7e6"/><g transform="translate(30 33)" fill="#f2a81d">${RAYOS}<circle r="7.200"/></g></svg>`;
