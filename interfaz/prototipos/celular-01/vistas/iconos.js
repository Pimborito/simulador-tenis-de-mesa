// Los íconos del celular, dibujados por código: los de las apps y los de los botones.
import { EMBLEMA } from '../../comun/seleccion/emblema.js';

const trazo = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const volver = trazo('M15 5l-7 7 7 7');
export const corazon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500l-8-7.900a5.200 5.200 0 0 1 8-6.500 5.200 5.200 0 0 1 8 6.500z"/></svg>';
export const tilde = trazo('M5 12.5l4.5 4.5L19 7.5');
export const candado = trazo('M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z');
export const senal = '<svg class="senal" viewBox="0 0 46 14" aria-hidden="true"><path d="M1 10h2v3H1zM5 7.500h2V13H5zM9 4.500h2V13H9zM13 1.500h2V13h-2z"/><rect x="24" y="2" width="18" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="26" y="4" width="11" height="6" rx="1.4"/><path d="M43.500 5v4c1.300-.4 1.300-3.600 0-4z"/></svg>';
/** El dibujo de cada app, sobre su color. */
export const APPS = {
  redes: '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="13" y="13" width="34" height="34" rx="10" fill="none" stroke="#fff" stroke-width="4"/><path d="M30 40.500l-7.800-7.700a5 5 0 0 1 7.800-6.200 5 5 0 0 1 7.800 6.200z" fill="#fff"/></svg>',
  marcas: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M13 18a5 5 0 0 1 5-5h24a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H29l-9 8v-8h-2a5 5 0 0 1-5-5z" fill="#fff"/><text x="30" y="33.500" text-anchor="middle" font-size="19" font-weight="700" fill="#14705f">$</text></svg>',
  cursos: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 14L8 24.500 30 35l22-10.500z" fill="#fff"/><path d="M18 32.500V41c0 3 5.400 6 12 6s12-3 12-6v-8.500L30 38.300z" fill="#fff" opacity=".85"/><path d="M50 26v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  seleccion: EMBLEMA,
};
