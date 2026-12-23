// Pega un papel dibujado por código sobre una hoja de la foto, con su misma inclinación.

/** La transformación que lleva un rectángulo de `w` × `h` a las cuatro esquinas dadas (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda). */
function perspectiva(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const [dx1, dx2, dx3] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3]; const [dy1, dy2, dy3] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det; const k = (dx1 * dy3 - dx3 * dy1) / det;
  const [a, b, d, e] = [x1 - x0 + g * x1, x3 - x0 + k * x3, y1 - y0 + g * y1, y3 - y0 + k * y3];
  return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
}

const celular = matchMedia('(max-aspect-ratio: 1/1)');
let vigia = null;

/** @param {HTMLElement} escena @param {{ pc: object, celular: object }} medidas las esquinas de cada hoja, de 0 a 1; la clave es el `data-hoja` del papel */
export function pegarHojas(escena, medidas) {
  const acomodar = () => {
    const { clientWidth: ancho, clientHeight: alto } = escena;
    for (const papel of escena.querySelectorAll('[data-hoja]')) {
      papel.style.transform = perspectiva(papel.offsetWidth, papel.offsetHeight, medidas[celular.matches ? 'celular' : 'pc'][papel.dataset.hoja].map(([x, y]) => [x * ancho, y * alto]));
    }
  };
  vigia?.disconnect();
  vigia = new ResizeObserver(acomodar);
  vigia.observe(escena);
  acomodar();
}
