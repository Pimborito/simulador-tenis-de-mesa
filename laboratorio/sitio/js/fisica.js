// Vuelo de la pelota: gravedad, resistencia del aire, efecto Magnus, comba lateral y pique con efecto.
export const MESA = { largo: 2.74, ancho: 1.525, alto: 0.76, red: 0.1525 };
const R = 0.02,
  MASA = 0.0027,
  AREA = Math.PI * R * R,
  RHO = 1.2,
  G = 9.81,
  DT = 1 / 2000;

function volar(p0, v0, giro, zFin, comba = 0, dura = 1) {
  const lado = (t) => 4 * comba * (t / dura) * (1 - t / dura);
  let [x, y, z] = p0,
    [vx, vy, vz] = v0,
    w = giro * 2 * Math.PI,
    t = 0,
    red = 9,
    pique = null;
  const puntos = [[x, y, z]];
  while (z > zFin && t < 1.2 && y > 0) {
    const v = Math.hypot(vx, vy, vz),
      h = Math.hypot(vx, vz);
    const d = ((0.5 * RHO * 0.45 * AREA) / MASA) * v;
    const cl = w > 1 ? 1 / (2.02 + (0.98 * v) / (w * R)) : 0,
      m = ((0.5 * RHO * cl * AREA) / MASA) * v;
    // topspin: la fuerza es perpendicular a la velocidad y empuja hacia abajo
    const nx = (vx / h) * vy,
      nz = (vz / h) * vy;
    vx += (-d * vx + m * nx) * DT;
    vz += (-d * vz + m * nz) * DT;
    vy += (-G - d * vy - m * h) * DT;
    const za = z;
    x += vx * DT;
    y += vy * DT;
    z += vz * DT;
    t += DT;
    if (y < MESA.alto + R && z < 0 && z > -MESA.largo / 2) break; // toco la mesa propia
    if (za > -MESA.largo / 2 && z <= -MESA.largo / 2) red = y - MESA.alto - MESA.red - R;
    if (
      y < MESA.alto + R &&
      vy < 0 &&
      !pique &&
      z < -MESA.largo / 2 &&
      z > -MESA.largo + 0.02 &&
      Math.abs(x + lado(t)) < MESA.ancho / 2 - 0.02
    ) {
      const h2 = Math.hypot(vx, vz),
        n = (3 * h2 + 2 * w * R) / 5;
      vx *= n / h2;
      vz *= n / h2;
      w = n / R;
      vy = -0.89 * vy;
      y = MESA.alto + R;
      pique = { t, x: x + lado(t), z };
    }
    puntos.push([x + lado(t), y, z]);
  }
  return { puntos, t, y, x, red, pique };
}

// Busca la velocidad y el angulo con los que la pelota pica en la mesa y llega justo al otro jugador.
export function resolverGolpe(p0, p1, tiempo, giro = 95, comba = 0) {
  let mejor = null;
  const probar = (v, a) => {
    const lat = (p1[0] - p0[0]) / Math.hypot(p1[0] - p0[0], p1[2] - p0[2]),
      fr = -Math.sqrt(1 - lat * lat);
    const r = volar(p0, [v * Math.cos(a) * lat, v * Math.sin(a), v * Math.cos(a) * fr], giro, p1[2], comba, tiempo);
    const e = Math.abs(r.t - tiempo) * 12 + Math.abs(r.y - p1[1]) * 3 + (r.pique ? 0 : 5) + (r.red < 0.02 ? 3 : 0);
    if (!mejor || e < mejor.e) mejor = { e, v, a, ...r };
  };
  for (let v = 10; v < 26; v += 0.4) for (let a = -0.15; a < 0.4; a += 0.02) probar(v, a);
  for (let paso = 1; paso > 0.0005; paso *= 0.6) {
    const { v, a } = mejor;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) probar(v + i * 0.2 * paso, a + j * 0.01 * paso);
  }
  return mejor;
}
export const PASO = DT,
  RADIO = R;
