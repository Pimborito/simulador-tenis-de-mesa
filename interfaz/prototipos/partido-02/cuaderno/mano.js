// El trazo a mano: líneas que tiemblan un poco, palitos para contar, cruces y dibujitos. Devuelve pedazos de SVG; las medidas son las de quien lo usa.

let semilla = 11; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const temblor = (n) => (azar() - 0.5) * n;
const corto = (n) => Math.round(n * 10) / 10;

export const COLORES = { profe: '#21409a', tinta: '#13263a', roja: '#b3261e', verde: '#0b8573', lapiz: '#8b7a63', naranja: '#e0701a' };

/** El camino de una línea de un punto a otro; `comba` la dobla hacia un costado. */
export function trazo([x1, y1], [x2, y2], { comba = 0, tiembla = 2.2 } = {}) {
  const largo = Math.hypot(x2 - x1, y2 - y1) || 1; const [nx, ny] = [-(y2 - y1) / largo, (x2 - x1) / largo];
  const [mx, my] = [(x1 + x2) / 2 + nx * comba + temblor(tiembla), (y1 + y2) / 2 + ny * comba + temblor(tiembla)]; const f = () => temblor(1.1);
  return `M${corto(x1 + f())} ${corto(y1 + f())}Q${corto(mx)} ${corto(my)} ${corto(x2)} ${corto(y2)}`;
}
/** Una línea repasada dos veces, como quien marca un borde. */
export const repasada = (a, b, color, ancho) => [0, 1].map(() => `<path d="${trazo(a, b)}" stroke="${color}" stroke-width="${ancho}" opacity=".85"/>`).join('');

/** La punta de una flecha que llega a `b` viniendo de `a`. */
export function punta([x1, y1], [x2, y2], tam = 13) {
  const r = Math.atan2(y2 - y1, x2 - x1); const lado = (d) => `${corto(x2 - Math.cos(r + d) * tam)} ${corto(y2 - Math.sin(r + d) * tam)}`;
  return `M${lado(0.5)}L${corto(x2)} ${corto(y2)}L${lado(-0.5)}`;
}
export const cruz = ([x, y], r, color, ancho = 5) => `<path d="${trazo([x - r, y - r], [x + r, y + r])}" stroke="${color}" stroke-width="${ancho}"/><path d="${trazo([x + r, y - r], [x - r, y + r])}" stroke="${color}" stroke-width="${ancho}"/>`;
export const texto = ([x, y], que, color, tam = 18, donde = 'middle', giro = 0) => `<text x="${corto(x)}" y="${corto(y)}" font-family="mano" font-weight="700" font-size="${tam}" fill="${color}" text-anchor="${donde}" stroke="#fbe7c4" stroke-width="5" paint-order="stroke" transform="rotate(${giro} ${corto(x)} ${corto(y)})">${que}</text>`;

/** Palitos para contar, de a cinco. */
export function palitos(n) {
  const van = Math.min(n, 15); const uno = (i) => (i % 5 === 4 ? `M${(i - 4) * 9 + 1} 19L${i * 9 - 3} 5` : `M${corto(i * 9 + 5 + temblor(1.5))} 3L${corto(i * 9 + 4 + temblor(1.5))} 21`);
  return `<svg class="palitos" viewBox="0 0 ${van * 9 + 6} 24" style="aspect-ratio:${van * 9 + 6}/24"><path d="${Array.from({ length: van }, (_, i) => uno(i)).join('')}"/></svg>`;
}
