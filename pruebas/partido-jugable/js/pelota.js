// La pelota: una esfera blanca con sus marcas, que giran de verdad en cualquier dirección. Así el efecto se ve y no hace falta decirlo.

const MARCAS = [[-0.1, 0], [0.16, 0], [0.42, 0]]; // las tres estrellas, sobre la superficie
const SELLOS = [1, -1]; // de los dos lados, para que siempre se vea alguno
const COSTURA = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [Math.cos(a) * 0.985, Math.sin(a) * 0.985, 0.17]; });

export const quieta = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
const por = (m, n) => Array.from({ length: 9 }, (_, i) => { const f = Math.floor(i / 3); const c = i % 3; return m[f * 3] * n[c] + m[f * 3 + 1] * n[c + 3] + m[f * 3 + 2] * n[c + 6]; });
/** Gira la pelota: `x` es cuánto baja la cara que se ve y `y` cuánto se corre a la derecha (en radianes). */
export function girar(m, x, y) {
  const [a, b, c, d] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)];
  return por(por([c, 0, d, 0, 1, 0, -d, 0, c], [1, 0, 0, 0, a, b, 0, -b, a]), m);
}
const llevar = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

/** Dibuja la pelota en (x, y) con ese radio y ese giro. */
export function dibujarPelota(c, x, y, r, giro) {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.42, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.62, '#f1f1ee'); g.addColorStop(0.9, '#c9d3da'); g.addColorStop(1, '#9fb0c2');
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill(); c.clip();
  if (r > 7) {
    c.lineWidth = Math.max(0.8, r * 0.02); c.strokeStyle = '#8b98a455'; c.beginPath(); let traza = false;
    for (const p of [...COSTURA, COSTURA[0]]) { const [a, b, d] = llevar(giro, p); if (d > 0) { if (traza) c.lineTo(x + a * r, y + b * r); else c.moveTo(x + a * r, y + b * r); } traza = d > 0; }
    c.stroke();
    for (const lado of SELLOS) {
      for (const [u, v] of MARCAS) estrella(c, llevar(giro, punto(u - 0.16, v - 0.12, lado)), x, y, r);
      letras(c, giro, lado, x, y, r);
    }
  }
  c.restore();
}
const punto = (u, v, lado) => { const z = Math.sqrt(1 - u * u - v * v); return [u * lado, v, z * lado]; };
function estrella(c, [a, b, d], x, y, r) {
  if (d < 0.08) return;
  c.fillStyle = `rgba(28,44,110,${Math.min(1, d * 1.6)})`; c.beginPath();
  for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2 - Math.PI / 2; const s = r * (i % 2 ? 0.055 : 0.13); c.lineTo(x + a * r + Math.cos(q) * s * (0.4 + 0.6 * d), y + b * r + Math.sin(q) * s * (0.4 + 0.6 * d)); }
  c.fill();
}
function letras(c, giro, lado, x, y, r) {
  const [o, u, v] = [punto(0, 0.17, lado), punto(0.1, 0.17, lado), punto(0, 0.27, lado)].map((p) => llevar(giro, p)); if (o[2] < 0.12) return;
  c.save(); c.transform((u[0] - o[0]) * 10, (u[1] - o[1]) * 10, (v[0] - o[0]) * 10, (v[1] - o[1]) * 10, x + o[0] * r, y + o[1] * r);
  c.fillStyle = `rgba(28,44,110,${Math.min(1, o[2] * 1.4)})`; c.font = `italic 700 ${r * 0.3}px b, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('40+', 0, 0); c.restore();
}

/**
 * Cuánto gira por segundo una pelota que viene hacia el que mira, según su efecto. La cortada muestra la cara subiendo; la que trae topspin, bajando; la lateral, corriéndose de
 * costado; sin efecto casi no gira. La que se aleja es al revés.
 */
export function giroDe({ efecto, intensidad = 0.6 }, viene = true) {
  const v = (viene ? 1 : -1) * (4 + 12 * intensidad);
  return { cortado: [-v, 0], topeado: [v, 0], lateral: [0, v], ninguno: [0.5, 0.3] }[efecto];
}
