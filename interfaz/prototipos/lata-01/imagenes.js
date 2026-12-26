/** La lata de cerca, según cuánto tiene. */
export const lataDe = (nivel) => new URL(`./imagenes/lata-${nivel}.webp`, import.meta.url).href;
/** La miniatura del departamento, la casa o el auto. */
export const bienDe = (clave) => new URL(`./imagenes/${clave}.webp`, import.meta.url).href;
export const BIENES = ['departamento', 'casa', 'auto'].map(bienDe);
export const TODAS = [...[0, 1, 2, 3, 4, 5].map(lataDe), ...BIENES];
