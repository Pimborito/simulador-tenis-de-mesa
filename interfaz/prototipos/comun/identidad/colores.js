// La paleta con que se arma la identidad de un club nuevo. El blanco no está: el marfil va solo en detalles, nunca como color principal.

export const COLORES = {
  bordo: ['Bordó', '#7a1532'], rojo: ['Rojo', '#c81f2e'], naranja: ['Naranja', '#f0701c'], ambar: ['Ámbar', '#f4b52e'],
  lima: ['Lima', '#b8dc3a'], verde: ['Verde', '#1f7a43'], pino: ['Verde pino', '#12472f'], turquesa: ['Turquesa', '#1fae9f'],
  petroleo: ['Petróleo', '#0f4c57'], celeste: ['Celeste', '#6db3e6'], azul: ['Azul', '#1f49b0'], marino: ['Azul marino', '#17254f'],
  violeta: ['Violeta', '#5b2d91'], rosa: ['Rosa', '#e2598f'], grafito: ['Grafito', '#2b2f38'], marfil: ['Marfil', '#f5ecd7'],
};
export const SOLO_DE_DETALLE = ['marfil'];
const DISTANCIA_MINIMA = 62;

const partes = (clave) => { const n = parseInt(COLORES[clave][1].slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Si dos colores se confunden cuando van juntos: la distancia pesa más el verde y el rojo, como el ojo. */
export function seConfunden(uno, otro) {
  const [a, b] = [partes(uno), partes(otro)]; const rojo = (a[0] + b[0]) / 2; const [r, g, z] = a.map((v, i) => v - b[i]);
  return Math.sqrt((2 + rojo / 256) * r * r + 4 * g * g + (2 + (255 - rojo) / 256) * z * z) < DISTANCIA_MINIMA * 2;
}
