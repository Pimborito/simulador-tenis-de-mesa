// Una tabla de un ranking con sus puestos (v0.149.0): la comparten la Carrera de Campeones, el Ranking Nacional y el TMT. Solo lee.

const FILAS = 100;
const A_CADA_LADO = 3;

/**
 * @param {Array} orden los de la tabla, del primero al último
 * @param {(x, i: number) => object} datosDe lo que muestra cada fila, además de `puesto` y `esVos`
 * @param {(x) => boolean} esSuya si es la fila del jugador
 * @returns {{ deCuantos: number, filas: Array, alrededor: Array, vos: object|null }} hasta 100 filas; los de alrededor del jugador y su fila, aunque quede más abajo
 */
export function tablaDePuestos(orden, datosDe, esSuya) {
  const fila = (x, i) => ({ puesto: i + 1, ...datosDe(x, i), esVos: esSuya(x) });
  const suyo = orden.findIndex(esSuya);
  const desde = Math.max(0, Math.min(suyo - A_CADA_LADO, orden.length - 2 * A_CADA_LADO - 1));
  return {
    deCuantos: orden.length, filas: orden.slice(0, FILAS).map(fila),
    alrededor: suyo < 0 ? [] : orden.slice(desde, desde + 2 * A_CADA_LADO + 1).map((x, i) => fila(x, desde + i)),
    vos: suyo < 0 ? null : fila(orden[suyo], suyo),
  };
}
