// El escudo como parche cosido en la camiseta: toma la curva, la luz y la trama de la tela, sin cambiar el dibujo.
// Prueba del 30/12/2026, guardada para más adelante: todavía no la usa ninguna pantalla.
// `coser(camiseta, escudo, { x, y, ancho }, gris)`: dos imágenes ya cargadas, dónde va (fracciones de la camiseta) y la
// foto de la tela gris, de donde salen los pliegues (con la camiseta pintada, sus franjas deforman el escudo).
// Devuelve la camiseta con el escudo, como data URL.
const lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function borroso(v, w, h, r) { // promedio de caja, dos pasadas
  let a = v;
  for (let p = 0; p < 2; p++) for (const h_ of [true, false]) {
    const s = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let k = -r; k <= r; k++) { const xx = h_ ? Math.min(w - 1, Math.max(0, x + k)) : x, yy = h_ ? y : Math.min(h - 1, Math.max(0, y + k)); t += a[yy * w + xx]; } s[y * w + x] = t / (2 * r + 1); }
    a = s;
  }
  return a;
}
export function coser(camiseta, escudo, { x, y, ancho }, gris = camiseta) {
  const E = 2; const W = camiseta.naturalWidth * E, H = camiseta.naturalHeight * E;
  const todo = lienzo(W, H); const c = todo.getContext('2d'); c.drawImage(camiseta, 0, 0, W, H);
  const lado = Math.round(ancho * camiseta.naturalWidth * E), aire = 16, w = lado + aire * 2;
  const x0 = Math.round(x * W - w / 2), y0 = Math.round(y * H - w / 2);
  const tela = c.getImageData(x0, y0, w, w);
  const g = lienzo(W, H); const cg = g.getContext('2d'); cg.drawImage(gris, 0, 0, W, H); const pl = cg.getImageData(x0, y0, w, w).data;
  const e = lienzo(w, w); const ce = e.getContext('2d'); ce.imageSmoothingQuality = 'high'; ce.drawImage(escudo, aire, aire, lado, lado);
  const suyo = ce.getImageData(0, 0, w, w).data;
  const n = w * w; const L = new Float32Array(n), A = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = .3 * pl[i * 4] + .59 * pl[i * 4 + 1] + .11 * pl[i * 4 + 2]; A[i] = suyo[i * 4 + 3] / 255; }
  const pliegue = borroso(L, w, w, 3); let media = 0, peso = 0; for (let i = 0; i < n; i++) { media += pliegue[i] * A[i]; peso += A[i]; } media /= peso;
  const relieve = borroso(A, w, w, 2); const sombra = borroso(A, w, w, 4);
  const en = (v, xx, yy) => v[Math.min(w - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))];
  const sale = c.createImageData(w, w);
  for (let yy = 0; yy < w; yy++) for (let xx = 0; xx < w; xx++) {
    const i = yy * w + xx;
    // la tela de abajo, con la sombra del parche
    const s = 1 - .42 * en(sombra, xx - 3, yy - 5);
    // el escudo se corre siguiendo los pliegues
    const dx = (en(pliegue, xx + 5, yy) - en(pliegue, xx - 5, yy)) * .22, dy = (en(pliegue, xx, yy + 5) - en(pliegue, xx, yy - 5)) * .22;
    const u = Math.min(w - 1, Math.max(0, Math.round(xx + dx))), v = Math.min(w - 1, Math.max(0, Math.round(yy + dy))); const j = v * w + u;
    const a = A[j];
    const luz = Math.min(1.3, Math.max(.6, Math.pow(pliegue[i] / media, .85)));
    const trama = (L[i] - pliegue[i]) * .7;                                   // la textura de la tela se sigue viendo
    const hilo = ((((xx + yy) % 4) < 2 ? 1 : -1) * 6) + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 7; // puntadas del bordado
    const bisel = (en(relieve, u + 2, v + 2) - en(relieve, u - 2, v - 2)) * -75; // canto: claro arriba, oscuro abajo
    for (let k = 0; k < 3; k++) {
      const fondo = tela.data[i * 4 + k] * s;
      const color = Math.min(255, Math.max(0, (suyo[j * 4 + k] * .93) * luz + trama + hilo + bisel));
      sale.data[i * 4 + k] = fondo * (1 - a) + color * a;
    }
    sale.data[i * 4 + 3] = Math.max(tela.data[i * 4 + 3], a * 255);
  }
  c.putImageData(sale, x0, y0);
  return todo.toDataURL('image/png');
}
