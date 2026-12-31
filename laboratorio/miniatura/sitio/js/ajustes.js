// Ajustes en vivo del movimiento (31/12/2026). No toca los datos ni el resto de la página: corrige cada pose al leerla.
// Se ve en ajustes.html; index.html sigue mostrando lo aprobado.
import * as THREE from 'three';
import { Movimiento } from './figura.js';

// índices de los huesos (ver proceso/medidas.py): el tronco, los dos brazos, las dos piernas y los sueltos
const MANO_D = 4, PIE = { D: 6, I: 7 }, BRAZO = { D: 8, I: 17 }, PIERNA = { D: 26, I: 35 }, PASOS = 9, RUEDO = { 48: 'D', 49: 'I' }, N = 50;
const ORIGINAL = { rebote: 100, agachado: 0, pies: 100, paleta: 0 };
const valores = { ...ORIGINAL };
try { Object.assign(valores, JSON.parse(localStorage.getItem('ajustes-golpes'))); } catch {}
let version = 0, verOriginal = false;

const base = Movimiento.prototype.hueso;
const V = () => new THREE.Vector3();
const suave = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

/** Lo que hace falta saber de cada movimiento, una sola vez: la altura media de la cadera y el piso de cada pie. */
function medidas(mov) {
  if (mov.medidas) return mov.medidas;
  const p = V(), q = new THREE.Quaternion(), m = { cadera: 0, D: Infinity, I: Infinity };
  for (let i = 0; i < 200; i++) {
    base.call(mov, i / 200, 0, p, q); m.cadera += p.y / 200;
    for (const l of 'DI') { base.call(mov, i / 200, PIE[l], p, q); m[l] = Math.min(m[l], p.y); }
  }
  return (mov.medidas = m);
}

/** Vuelve a doblar un brazo o una pierna para que la punta llegue a `meta`, sin cambiar el largo de los huesos. */
function doblar(P, Q, n, raiz, meta) {
  const a = P[n].clone(), b = P[n + 4].clone(), c = P[n + 8].clone();
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  const hacia = meta.clone().sub(raiz), d = THREE.MathUtils.clamp(hacia.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  hacia.normalize();
  const codo = b.clone().sub(a), lado = codo.addScaledVector(hacia, -codo.dot(hacia)).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const nuevoB = raiz.clone().addScaledVector(hacia, x).addScaledVector(lado, y), nuevoC = raiz.clone().addScaledVector(hacia, d);
  const g1 = new THREE.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(), nuevoB.clone().sub(raiz).normalize());
  const g2 = new THREE.Quaternion().setFromUnitVectors(c.clone().sub(b).normalize(), nuevoC.clone().sub(nuevoB).normalize());
  for (let k = 0; k < PASOS; k++) {
    const [giro, desde, hasta] = k <= 4 ? [g1, a, raiz] : [g2, b, nuevoB];
    P[n + k].sub(desde).applyQuaternion(giro).add(hasta);
    Q[n + k].premultiply(giro);
  }
}

function pose(mov, fase) {
  const c = mov.cache;
  if (c && c.fase === fase && c.version === version) return c;
  const P = [], Q = [];
  for (let h = 0; h < N; h++) { P.push(V()); Q.push(new THREE.Quaternion()); base.call(mov, fase, h, P[h], Q[h]); }
  const v = verOriginal ? ORIGINAL : valores;
  if (v !== ORIGINAL) {
    const m = medidas(mov);
    // la cadera: menos sube y baja, y más abajo
    const dy = (P[0].y - m.cadera) * (v.rebote / 100 - 1) - v.agachado / 100;
    const piernas = {}, muñecas = {};
    for (const l of 'DI') {
      const sube = (P[PIE[l]].y - m[l]) * (v.pies / 100 - 1);
      piernas[l] = { meta: P[PIERNA[l] + 8].clone().setY(P[PIERNA[l] + 8].y + sube), sube, ruedo: P[PIERNA[l] + 1].clone() };
      muñecas[l] = P[BRAZO[l] + 8].clone();
    }
    const enPierna = (h) => (h >= PIERNA.D && h < PIERNA.I + PASOS) || h === PIE.D || h === PIE.I || h in RUEDO;
    for (let h = 0; h < N; h++) if (!enPierna(h)) P[h].y += dy;
    for (const l of 'DI') {
      const { meta, sube, ruedo } = piernas[l];
      doblar(P, Q, PIERNA[l], P[PIERNA[l]].clone().setY(P[PIERNA[l]].y + dy), meta);
      P[PIE[l]].y += sube;
      P[l === 'D' ? 48 : 49].add(P[PIERNA[l] + 1].clone().sub(ruedo));
    }
    // cerca del toque la mano de la paleta se queda a la altura de la pelota
    const lejos = Math.min(...mov.toques.map((t) => Math.abs(((((fase - t + 0.5) % 1) + 1) % 1) - 0.5))) * mov.ciclo;
    const meta = muñecas.D.clone().setY(muñecas.D.y + dy * suave(0.04, 0.25, lejos));
    // la paleta no baja del piso elegido (con un margen redondeado, para que no frene de golpe)
    if (v.paleta > 0) {
      const punta = (z) => V().set(0, 0, z * mov.escala).applyQuaternion(Q[MANO_D]).y;
      const bajo = P[MANO_D].y + (meta.y - P[BRAZO.D + 8].y) + Math.min(0, punta(0.2), punta(0.42));
      const piso = v.paleta / 100, s = 0.035, x = (bajo - piso) / s;
      meta.y += x > 30 ? 0 : s * Math.log1p(Math.exp(x)) - x * s;
    }
    const antes = P[BRAZO.D + 8].clone();
    doblar(P, Q, BRAZO.D, P[BRAZO.D].clone(), meta);
    P[MANO_D].add(P[BRAZO.D + 8].clone().sub(antes));
  }
  return (mov.cache = { fase, version, P, Q });
}

Movimiento.prototype.hueso = function (fase, h, p, q) {
  const { P, Q } = pose(this, fase);
  p.copy(P[h]);
  q.copy(Q[h]);
};

// ---- los controles
const texto = { rebote: (n) => `${n} %`, agachado: (n) => `${n} cm`, pies: (n) => `${n} %`, paleta: (n) => (+n ? `${n} cm` : 'sin tope') };
const mostrar = () => {
  for (const k in ORIGINAL) {
    document.getElementById('a-' + k).value = valores[k];
    document.getElementById('v-' + k).textContent = texto[k](valores[k]);
  }
  document.getElementById('resumen').textContent = `Rebote ${valores.rebote} · Agachado ${valores.agachado} · Pies ${valores.pies} · Paleta ${valores.paleta}`;
};
const cambiar = () => {
  version++;
  try { localStorage.setItem('ajustes-golpes', JSON.stringify(valores)); } catch {}
  mostrar();
};
for (const k in ORIGINAL) document.getElementById('a-' + k).addEventListener('input', (e) => { valores[k] = +e.target.value; cambiar(); });
document.getElementById('volver').onclick = () => { Object.assign(valores, ORIGINAL); cambiar(); };
const comparar = document.getElementById('comparar');
comparar.onclick = () => {
  verOriginal = !verOriginal;
  version++;
  comparar.setAttribute('aria-pressed', verOriginal);
  comparar.textContent = verOriginal ? 'Estás viendo el original' : 'Ver el original';
};
mostrar();
await import('./principal.js');
