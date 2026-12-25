/** La lata de cerca, según cuánto tiene. */
export const lataDe = (nivel) => new URL(`./imagenes/lata-${nivel}.webp`, import.meta.url).href;
export const TODAS = [0, 1, 2, 3, 4, 5].map(lataDe);
