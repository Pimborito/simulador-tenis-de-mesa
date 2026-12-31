// Las correcciones de una pose para la página de ajustes: cadera, pies, rodillas y brazo de la paleta.
import * as THREE from 'three';

// índices de los huesos (ver proceso/medidas.py)
const CADERA = 0, MANO_D = 4, PIE = { D: 6, I: 7 }, BRAZO = { D: 8 }, PIERNA = { D: 26, I: 35 }, PASOS = 9, MANGA_D = 46, RUEDO = { D: 48, I: 49 }, N = 50;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q4 = () => new THREE.Quaternion();
const ARRIBA = V(0, 1, 0);
const suave = THREE.MathUtils.smoothstep, limitar = THREE.MathUtils.clamp;
const MUESTRAS = 500;

function leer(mov, base, fase) {
  const P = [], Q = [];
  for (let h = 0; h < N; h++) { P.push(V()); Q.push(Q4()); base.call(mov, fase, h, P[h], Q[h]); }
  return { P, Q };
}

/** Hacia dónde está girada la cadera: positivo con el lado derecho atrás. */
const giroDeCadera = (P) => Math.atan2(P[PIERNA.D].z - P[PIERNA.I].z, P[PIERNA.D].x - P[PIERNA.I].x);

/** Lo que hace falta saber de cada movimiento, una sola vez. */
function medidas(mov, base) {
  if (mov.medidas) return mov.medidas;
  const m = { cadera: 0, D: Infinity, I: Infinity, giroMin: Infinity, giroMax: -Infinity };
  for (let i = 0; i < 200; i++) {
    const { P } = leer(mov, base, i / 200);
    m.cadera += P[CADERA].y / 200;
    for (const l of 'DI') m[l] = Math.min(m[l], P[PIE[l]].y);
    const g = giroDeCadera(P);
    m.giroMin = Math.min(m.giroMin, g);
    m.giroMax = Math.max(m.giroMax, g);
  }
  return (mov.medidas = m);
}

/** Vuelve a doblar una pierna para que el tobillo llegue a `meta`; `frente` es hacia dónde se quiere la rodilla y `cuanto`, de 0 a 1. */
function doblar(P, Q, n, raiz, meta, frente, cuanto) {
  const a = P[n].clone(), b = P[n + 4].clone(), c = P[n + 8].clone();
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  const hacia = meta.clone().sub(raiz), d = limitar(hacia.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  hacia.normalize();
  const aPlano = (v) => v.addScaledVector(hacia, -v.dot(hacia)).normalize();
  let lado = aPlano(b.clone().sub(a));
  if (cuanto > 0) lado = aPlano(lado.lerp(aPlano(frente.clone()), cuanto));
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const nuevoB = raiz.clone().addScaledVector(hacia, x).addScaledVector(lado, y), nuevoC = raiz.clone().addScaledVector(hacia, d);
  const g1 = Q4().setFromUnitVectors(b.clone().sub(a).normalize(), nuevoB.clone().sub(raiz).normalize());
  const g2 = Q4().setFromUnitVectors(c.clone().sub(b).normalize(), nuevoC.clone().sub(nuevoB).normalize());
  for (let k = 0; k < PASOS; k++) {
    const [giro, desde, hasta] = k <= 4 ? [g1, a, raiz] : [g2, b, nuevoB];
    P[n + k].sub(desde).applyQuaternion(giro).add(hasta);
    Q[n + k].premultiply(giro);
  }
}

/** Gira todo el brazo de la paleta desde el hombro, sin tocar el codo ni la muñeca. */
function girarBrazo(P, Q, eje, angulo) {
  const g = Q4().setFromAxisAngle(eje, angulo), hombro = P[BRAZO.D].clone();
  for (const h of [...Array.from({ length: PASOS }, (_, k) => BRAZO.D + k), MANO_D, MANGA_D]) {
    P[h].sub(hombro).applyQuaternion(g).add(hombro);
    Q[h].premultiply(g);
  }
}

// la hoja y la mano, en los ejes de la mano (ver la malla de la paleta)
const HOJA = [[0, 0, 0], [0, 0, 0.12], [-0.17, 0, 0.22], [0.17, 0, 0.22], [-0.21, 0, 0.33], [0.21, 0, 0.33], [-0.16, 0, 0.45], [0.16, 0, 0.45], [0, 0, 0.53]].map((p) => V(...p));
const enLaMano = (mov, P, Q, p) => p.clone().multiplyScalar(mov.escala).applyQuaternion(Q[MANO_D]).add(P[MANO_D]);
const masBajo = (mov, P, Q) => Math.min(...HOJA.map((p) => enLaMano(mov, P, Q, p).y));
const derecha = (P) => P[PIERNA.D].clone().sub(P[PIERNA.I]).setY(0).normalize();

/** Cuánto se meten el antebrazo y la paleta en las piernas (más el margen), en metros. */
function seMete(mov, P, Q, margen) {
  const e = mov.escala, puntos = HOJA.map((p) => [enLaMano(mov, P, Q, p), 0.025 * e]);
  for (let k = 4; k <= 8; k++) puntos.push([P[BRAZO.D + k], 0.085 * e]);
  let peor = 0;
  for (const l of 'DI')
    for (const [desde, hasta, r1, r2] of [[0, 4, 0.19, 0.115], [4, 8, 0.115, 0.095]]) {
      const a = P[PIERNA[l] + desde], ab = P[PIERNA[l] + hasta].clone().sub(a), largo = ab.lengthSq();
      for (const [p, r] of puntos) {
        const t = limitar(p.clone().sub(a).dot(ab) / largo, 0, 1);
        const falta = (r1 + (r2 - r1) * t) * e + r + margen - p.distanceTo(a.clone().addScaledVector(ab, t));
        peor = Math.max(peor, falta);
      }
    }
  return peor;
}

/** Todo menos apartar el brazo de la pierna. */
function acomodar(mov, base, fase, v) {
  const m = medidas(mov, base), { P, Q } = leer(mov, base, fase);
  const dy = (P[CADERA].y - m.cadera) * (v.rebote / 100 - 1) - v.agachado / 100;
  const rango = m.giroMax - m.giroMin;
  // el pie derecho gira con la cadera: nada con la cadera atrás, todo al terminar de rotar
  const rota = rango > 0.01 ? ((m.giroMax - giroDeCadera(P)) / rango) * Math.min(1, rango / 0.5) : 0;
  const piernas = {};
  for (const l of 'DI') {
    const pie = P[PIE[l]], q = Q[PIE[l]];
    const sube = (pie.y - m[l]) * (v.pies / 100 - 1);
    const tobillo = P[PIERNA[l] + 8].clone(), ruedo = P[PIERNA[l] + 1].clone();
    const punta = V(0, 0, -1).applyQuaternion(q).setY(0).normalize();
    if (l === 'D' && v.giro > 0) {
      // gira sobre la parte de adelante, sin pasarse de quedar mirando a la mesa
      const afuera = Math.atan2(punta.x, -punta.z);
      const a = Math.min((v.giro * Math.PI) / 180 * suave(rota, 0, 1), Math.max(0, afuera - 0.15));
      const g = Q4().setFromAxisAngle(ARRIBA, a);
      const bola = V(0, -0.16, -0.2).multiplyScalar(mov.escala).applyQuaternion(q).add(pie);
      for (const p of [pie, tobillo]) p.sub(bola).applyQuaternion(g).add(bola);
      q.premultiply(g);
      punta.applyQuaternion(g);
    }
    piernas[l] = { meta: tobillo.setY(tobillo.y + sube), sube, ruedo, punta };
  }
  const deLasPiernas = (h) => (h >= PIERNA.D && h < PIERNA.I + PASOS) || h === PIE.D || h === PIE.I || h === RUEDO.D || h === RUEDO.I;
  for (let h = 0; h < N; h++) if (!deLasPiernas(h)) P[h].y += dy;
  for (const l of 'DI') {
    const { meta, sube, ruedo, punta } = piernas[l];
    doblar(P, Q, PIERNA[l], P[PIERNA[l]].clone().setY(P[PIERNA[l]].y + dy), meta, punta, l === 'D' ? v.rodilla / 100 : 0);
    P[PIE[l]].y += sube;
    P[RUEDO[l]].add(P[PIERNA[l] + 1].clone().sub(ruedo));
  }
  // cerca del toque la mano vuelve a la altura que tenía, para que la paleta siga llegando a la pelota
  const cuanto = -dy * (1 - suave(lejosDelToque(mov, fase), 0.04, 0.25));
  if (Math.abs(cuanto) > 1e-4) {
    const brazo = P[MANO_D].clone().sub(P[BRAZO.D]).setY(0), alcance = Math.max(0.15, brazo.length());
    girarBrazo(P, Q, brazo.normalize().cross(ARRIBA), limitar(cuanto / alcance, -0.25, 0.25));
  }
  return { P, Q };
}

const lejosDelToque = (mov, fase) => Math.min(...mov.toques.map((t) => Math.abs(((((fase - t + 0.5) % 1) + 1) % 1) - 0.5))) * mov.ciclo;
const ejeDeAbrir = (P) => V(0, -1, 0).cross(derecha(P)).normalize();

/**
 * Cuánto hay que abrir el brazo hacia el costado en cada momento, para que la paleta no baje del tope ni se meta en las piernas. Se calcula
 * para todo el ciclo a la vez, así entra y sale de a poco.
 */
function apertura(mov, base, v, version) {
  if (mov.apertura?.version === version) return mov.apertura.angulos;
  const margen = v.separa / 100, tope = v.paleta / 100;
  const crudo = Array.from({ length: MUESTRAS }, (_, i) => {
    const { P, Q } = acomodar(mov, base, i / MUESTRAS, v);
    const falta = (p) => (v.paleta > 0 ? Math.max(0, tope - masBajo(mov, p.P, p.Q)) : 0) + (v.separa > 0 ? seMete(mov, p.P, p.Q, margen) : 0);
    let menos = falta({ P, Q }), mejor = 0;
    const eje = ejeDeAbrir(P);
    for (let a = 0.04; a <= 1.6 && menos > 0; a += 0.04) {
      const copia = { P: P.map((p) => p.clone()), Q: Q.map((q) => q.clone()) };
      girarBrazo(copia.P, copia.Q, eje, a);
      const queda = falta(copia);
      if (queda < menos) [mejor, menos] = [a, queda];
    }
    return mejor;
  });
  const en = (l, i) => l[(i + MUESTRAS) % MUESTRAS];
  const ancho = crudo.map((_, i) => Math.max(...Array.from({ length: 21 }, (_, d) => en(crudo, i + d - 10))));
  const angulos = ancho.map((_, i) => {
    let s = 0, w = 0;
    for (let d = -12; d <= 12; d++) {
      const p = Math.exp((-d * d) / 50);
      s += en(ancho, i + d) * p;
      w += p;
    }
    return s / w;
  });
  mov.apertura = { version, angulos };
  return angulos;
}

export function corregir(mov, base, fase, v, version) {
  const pose = acomodar(mov, base, fase, v);
  if (v.separa > 0 || v.paleta > 0) {
    const l = apertura(mov, base, v, version), k = (((fase % 1) + 1) % 1) * MUESTRAS, i = Math.floor(k) % MUESTRAS;
    // en el toque el brazo no se abre: la paleta tiene que estar donde está la pelota
    const a = (l[i] + (l[(i + 1) % MUESTRAS] - l[i]) * (k - Math.floor(k))) * suave(lejosDelToque(mov, fase), 0.02, 0.09);
    if (a > 1e-4) girarBrazo(pose.P, pose.Q, ejeDeAbrir(pose.P), a);
  }
  return pose;
}

export const paraMedir = { acomodar, seMete, masBajo };
