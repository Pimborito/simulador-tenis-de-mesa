// Resuelve cada tiro del peloteo con la fisica del laboratorio: sale de una paleta, pasa la red, pica y llega a la otra.
// contactos.json puede traer, además, cuándo pega el rival cada tiro (rival) y con cuántas vueltas sale cada uno (giros, girosDelRival).
// Uso: node peloteo.mjs carpeta [corrimiento_x corrimiento_z golpe_del_rival]   (sin los tres ultimos, busca la mejor ubicacion)
import fs from 'fs';
import { resolverGolpe, MESA } from '../sitio/js/fisica.js';
const carpeta = process.argv[2];
const d = JSON.parse(fs.readFileSync(carpeta + '/contactos.json')),
  { K, FPS, A } = d,
  es = (p) => [-p[0], p[1], -MESA.largo - p[2]];
let best = null;
const giros = [70, 95, 120, 145];
const cuando = (a, i, tau) => (d.rival ? d.rival[i] : (a.t + tau) % K);
function plan(dx, dz, j) {
  const n = A.length,
    tau = ((A[j].t - A[0].t + K) % K) + d.medio,
    B = A.map((a) => ({ t: a.t, p: [a.p[0] + dx, a.p[1], a.p[2] + dz] }));
  const C = [
    ...B.map((a, i) => ({ ...a, q: 0, giros: d.giros?.[i] })),
    ...B.map((a, i) => ({ t: cuando(a, i, tau), p: a.p, q: 1, giros: d.girosDelRival?.[i] })),
  ].sort(
    (a, b) => a.t - b.t,
  );
  let peor = 0,
    sum = 0;
  const V = [];
  for (let i = 0; i < C.length; i++) {
    const c = C[i],
      s = C[(i + 1) % C.length],
      dt = ((s.t - c.t + K) % K) / FPS;
    if (c.q === s.q) return null;
    let m = null;
    for (const cb of [0, 0.12, -0.12, 0.22, -0.22, 0.32, -0.32]) {
      if (m && m.pique && m.f < 0.18) break;
      for (const g of c.giros || giros) {
        const r = resolverGolpe(c.p, es(s.p), dt, g, cb);
        r.g = g;
        r.cb = cb;
        const e = r.e + Math.abs(cb) * 0.4 + (r.pique ? 0 : 5) + Math.max(0, 0.05 - r.red) * 2 + Math.max(0, r.red - 0.35) * 0.3;
        if (!m || e < m.f) {
          m = r;
          m.f = e;
        }
      }
    }
    V.push({ c, dt, m, fin: s.p });
    peor = Math.max(peor, m.f);
    sum += m.f;
    if (sum > (best ? best.sum : 99)) return null;
  }
  return { dx, dz, j, tau, peor, sum, V };
}
const fix = process.argv[3] && process.argv.slice(3).map(Number);
if (fix) best = plan(...fix);
else
  for (const dx of [-0.2, -0.12])
    for (const dz of [-0.05, 0.12, 0.3])
      for (let j = 0; j < (d.rival ? 1 : 4); j++) {
        const p = plan(dx, dz, j);
        if (p && (!best || p.sum < best.sum)) {
          best = p;
          console.error(dx, dz, j, p.sum.toFixed(3), p.peor.toFixed(3));
        }
      }
const N = K * 2,
  out = Array(N),
  inf = [];
for (const { c, dt, m, fin } of best.V) {
  const P = m.puntos;
  inf.push({
    q: c.q,
    t: +c.t.toFixed(2),
    v: +m.v.toFixed(1),
    giro: m.g,
    comba: m.cb,
    red: +(m.red * 100).toFixed(1),
    pique: m.pique && [+m.pique.x.toFixed(2), +m.pique.z.toFixed(2)],
    e: +m.e.toFixed(3),
  });
  for (let k = Math.ceil(c.t * 2); k < Math.ceil((c.t + dt * FPS) * 2); k++) {
    const f = Math.max(0, (k / 2 - c.t) / (dt * FPS)) * (P.length - 1),
      a = Math.min(P.length - 2, Math.floor(f)),
      w = f - a,
      z = Math.max(0, f / (P.length - 1) - 0.72) / 0.28,
      de = es(fin).map((v, j) => v - P[P.length - 1][j]),
      p = P[a].map((v, j) => v * (1 - w) + P[a + 1][j] * w + de[j] * z * z);
    out[k % N] = (c.q ? es(p) : p).map((v) => +v.toFixed(4));
  }
}
inf.forEach((x) => console.error(JSON.stringify(x)));
fs.writeFileSync(
  carpeta + '/pelota.json',
  JSON.stringify({ pts: out, golpes: inf, dx: best.dx, dz: best.dz, j: best.j, tau: best.tau }),
);
