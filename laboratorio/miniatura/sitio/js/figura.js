// Una persona: la figura con su esqueleto, su cara y su paleta. Todo depende de una sola fase, de 0 a 1.
import * as THREE from 'three';
import { materiales } from './materiales.js';

// Interpolación cúbica en ciclo: la velocidad es continua, sin tirones aunque se mire muy lento.
const pesos = (w) => {
  const a = w * w,
    b = a * w;
  return [(-b + 2 * a - w) / 2, (3 * b - 5 * a + 2) / 2, (-3 * b + 4 * a + w) / 2, (b - a) / 2];
};
const mod = (x, n) => ((x % n) + n) % n;

/** Lee el movimiento: el lugar y el giro de cada hueso en cada muestra. */
export class Movimiento {
  constructor(datos, bin) {
    Object.assign(this, datos);
    const n = this.K * this.huesos;
    this.lugares = new Uint16Array(bin, 0, n * 3);
    this.giros = new Int16Array(bin, Math.ceil((n * 6) / 4) * 4, n * 4);
    this.ciclo = this.K / this.FPS;
    const orden = this.impactos.map((t, i) => [mod(t / this.total, 1), this.nombres[i]]).sort((a, b) => a[0] - b[0]);
    this.toques = orden.map((o) => o[0]);
    this.nombres = orden.map((o) => o[1]);
  }
  /** En qué momento de su propio movimiento está el rival, que hace lo mismo un tiro después. */
  faseDelRival(fase) {
    const n = this.rival.length - 1,
      k = mod(fase, 1) * n,
      i = Math.min(n - 1, Math.floor(k));
    return this.rival[i] + (this.rival[i + 1] - this.rival[i]) * (k - i);
  }
  /** Con qué mano agarra la paleta en cada momento: alrededor de un saque cambia. */
  agarre(fase) {
    const f = mod(fase, 1);
    return this.agarres ? this.agarres.findLast(([desde]) => desde <= f)[1] : 'comun';
  }
  /** En un punto hay un corte entre el final y el saque siguiente: cuánto se ve la imagen, de 0 a 1. */
  luz(fase) {
    if (!this.corta) return 1;
    const f = mod(fase, 1);
    return THREE.MathUtils.smoothstep(Math.min(f, 1 - f) * this.ciclo, 0.03, 0.22);
  }
  hueso(fase, h, p, q) {
    const k = mod(fase, 1) * this.K,
      i = Math.floor(k) % this.K,
      w = pesos(k - Math.floor(k)),
      { lugares: L, giros: G, lo, hi, K, huesos: H } = this;
    let [x, y, z, a, b, c, d] = [0, 0, 0, 0, 0, 0, 0];
    for (let j = 0; j < 4; j++) {
      const m = mod(i + j - 1, K) * H + h,
        s = w[j];
      x += L[m * 3] * s;
      y += L[m * 3 + 1] * s;
      z += L[m * 3 + 2] * s;
      const o = m * 4,
        e = a * G[o] + b * G[o + 1] + c * G[o + 2] + d * G[o + 3] < 0 ? -s : s;
      a += G[o] * e;
      b += G[o + 1] * e;
      c += G[o + 2] * e;
      d += G[o + 3] * e;
    }
    p.set(lo[0] + (x / 65535) * (hi[0] - lo[0]), lo[1] + (y / 65535) * (hi[1] - lo[1]), lo[2] + (z / 65535) * (hi[2] - lo[2]));
    q.set(a, b, c, d).normalize();
  }
}

/** La malla de una pieza. */
export function leerPieza(m, bin) {
  const de = (T, [o, n]) => new T(bin, o, n),
    g = new THREE.BufferGeometry(),
    p = de(Uint16Array, m.pos),
    P = new Float32Array(m.n * 3);
  for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + (p[i] / 65535) * (m.hi[i % 3] - m.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(de(Int8Array, m.nor), 4, true));
  g.setAttribute('extra', new THREE.BufferAttribute(de(Uint8Array, m.extra), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(de(Uint8Array, m.huesos), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(de(Uint8Array, m.pesos), 4, true));
  g.setIndex(new THREE.BufferAttribute(de(Uint32Array, m.caras), 1));
  return { ...m, geometria: g };
}

/** La misma malla sin lo que va pegado entero a un hueso. */
function sinHueso(g, h) {
  const s = g.clone(),
    i = g.index.array,
    H = g.attributes.skinIndex,
    queda = [];
  for (let k = 0; k < i.length; k += 3) if (H.getX(i[k]) !== h) queda.push(i[k], i[k + 1], i[k + 2]);
  s.setIndex(queda);
  return s;
}

/** Arma las mallas de cada tejido, una sola vez para todas las personas. */
export function leerModelo(meta, bin) {
  const geometria = (m) => leerPieza(m, bin);
  const grupos = Object.fromEntries(Object.entries(meta.grupos).map(([k, v]) => [k, v.map(geometria)]));
  const inversas = meta.reposo.map((r) =>
    new THREE.Matrix4().set(r[0], r[3], r[6], r[9], r[1], r[4], r[7], r[10], r[2], r[5], r[8], r[11], 0, 0, 0, 1).invert(),
  );
  return { nombres: meta.huesos, cabeza: new THREE.Vector3(...meta.cabeza), grupos, inversas };
}

const RASGOS = ['ojo', 'brillo', 'ceja', 'pestania', 'boca'];

export class Figura {
  constructor(modelo, mov, quien, aspecto, entorno) {
    this.mov = mov;
    this.grupo = new THREE.Group();
    this.huesos = modelo.nombres.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      b.scale.setScalar(mov.escala);
      this.grupo.add(b);
      return b;
    });
    this.numero = Object.fromEntries(modelo.nombres.map((n, i) => [n, i]));
    const esqueleto = new THREE.Skeleton(this.huesos, modelo.inversas),
      T = materiales(aspecto, { cabeza: modelo.cabeza.toArray() }, entorno);
    this.rasgos = {};
    this.manos = {};
    for (const m of [...modelo.grupos.cuerpo, ...modelo.grupos[quien]]) {
      const material = T[m.tejido];
      if (RASGOS.includes(m.tejido)) {
        // los rasgos van sueltos sobre la cabeza: así la cara puede tener gestos
        const g = m.geometria.clone().translate(...modelo.cabeza.clone().negate().toArray());
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        g.translate(-c.x, -c.y, -c.z);
        const o = new THREE.Mesh(g, material);
        o.position.copy(c);
        o.userData.base = c.clone();
        this.huesos[this.numero.cabeza].add(o);
        this.rasgos[m.clave] = o;
        continue;
      }
      const vestir = (g) => {
        const o = new THREE.SkinnedMesh(g, material);
        o.bind(esqueleto, new THREE.Matrix4());
        o.frustumCulled = false;
        o.castShadow = o.receiveShadow = true;
        this.grupo.add(o);
        return o;
      };
      if (m.partes.includes('paleta') && m.tejido === 'piel') {
        // alrededor del saque la paleta se agarra distinto: cambia solo la mano
        this.manos.comun = vestir(m.geometria);
        this.sinMano = vestir(sinHueso(m.geometria, this.numero.manoD));
        for (const [a, mano] of Object.entries(modelo.manos)) this.manos[a] = vestir(mano.geometria);
      } else vestir(m.geometria);
    }
    this.crearPalitos();
  }
  crearPalitos() {
    const g = (this.palitos = new THREE.Group()),
      M = (color) =>
        new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false }),
      [palo, nudo] = [M(0x2fe0ff), M(0xffc83c)];
    const cadenas = [
      ['cadera', 'lomo', 'pecho', 'cabeza'],
      ...['D', 'I'].flatMap((s) => [
        ['pecho', ...[0, 4, 8].map((k) => `brazo${s}${k}`), `mano${s}`],
        ['cadera', ...[0, 4, 8].map((k) => `pierna${s}${k}`)],
      ]),
    ];
    this.tramos = [];
    for (const c of cadenas)
      c.forEach((n, i) => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), nudo);
        e.renderOrder = 21;
        g.add(e);
        const t = i ? new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 8), palo) : null;
        if (t) {
          t.renderOrder = 20;
          g.add(t);
        }
        this.tramos.push([this.huesos[this.numero[n]], i ? this.huesos[this.numero[c[i - 1]]] : null, e, t]);
      });
    g.visible = false;
    this.grupo.add(g);
  }
  /** Los gestos: pestañea, mira la pelota y aprieta la cara al pegar. */
  gesticular(fase, pelota) {
    const { mov, rasgos: R } = this,
      s = mod(fase, 1);
    const d = mov.toques.map((t) => (mod(s - t + 0.5, 1) - 0.5) * mov.ciclo);
    const esfuerzo = Math.max(
      ...d.map((x) => (x < 0 ? THREE.MathUtils.smoothstep(x, -0.16, -0.01) : 1 - THREE.MathUtils.smoothstep(x, 0.05, 0.34))),
    );
    const cierra = Math.max(0, ...[0.135, 0.64].map((t) => 1 - Math.abs((mod(s - t + 0.5, 1) - 0.5) * mov.ciclo) / 0.075));
    const v = this.huesos[this.numero.cabeza].worldToLocal(pelota.clone()).normalize(),
      mx = THREE.MathUtils.clamp(v.x / Math.max(0.35, -v.z), -1, 1) * 0.03,
      my = THREE.MathUtils.clamp(v.y / Math.max(0.35, -v.z), -1, 1) * 0.018;
    for (const l of ['D', 'I']) {
      const g = l === 'D' ? 1 : -1;
      const abre = (1 - 0.94 * THREE.MathUtils.smoothstep(cierra, 0.1, 0.9)) * (1 - 0.2 * esfuerzo);
      for (const n of ['ojo', 'brillo']) {
        const o = R[n + l];
        o.position.set(
          o.userData.base.x + mx,
          o.userData.base.y + my + (n === 'brillo' ? -0.03 * (1 - abre) : 0),
          o.userData.base.z + Math.abs(mx) * 0.1,
        );
        o.scale.y = abre;
      }
      R['brillo' + l].visible = abre > 0.45;
      const c = R['ceja' + l],
        p = R['pestania' + l];
      c.position.y = c.userData.base.y - 0.012 * esfuerzo - 0.012 * cierra + my * 0.5;
      c.rotation.z = -g * 0.05 * esfuerzo;
      p.position.set(p.userData.base.x + mx, p.userData.base.y + my - 0.075 * (1 - abre), p.userData.base.z);
    }
    R.boca.scale.set(1 - 0.12 * esfuerzo, 1 + 0.25 * esfuerzo, 1);
    R.boca.position.y = R.boca.userData.base.y - 0.008 * esfuerzo;
  }
  fijar(fase, pelota) {
    const agarre = this.mov.agarre(fase);
    for (const [a, mano] of Object.entries(this.manos)) mano.visible = a === agarre;
    this.sinMano.visible = agarre !== 'comun';
    this.huesos.forEach((b, i) => this.mov.hueso(fase, i, b.position, b.quaternion));
    this.grupo.updateMatrixWorld(true);
    if (pelota) this.gesticular(fase, pelota);
    if (this.palitos.visible) {
      const inv = this.grupo.matrixWorld.clone().invert(),
        A = new THREE.Vector3(),
        B = new THREE.Vector3(),
        arriba = new THREE.Vector3(0, 1, 0);
      for (const [h, p, nudo, palo] of this.tramos) {
        nudo.position.copy(A.setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv));
        if (!palo) continue;
        B.setFromMatrixPosition(p.matrixWorld).applyMatrix4(inv);
        palo.position.copy(A).add(B).multiplyScalar(0.5);
        palo.scale.y = A.distanceTo(B);
        palo.quaternion.setFromUnitVectors(arriba, B.sub(A).normalize().negate());
      }
    }
  }
  /** Un punto de la mano de la paleta, por su distancia al puño a lo largo de la hoja. */
  enLaPaleta(fase, largo, v = new THREE.Vector3()) {
    const q = new THREE.Quaternion();
    this.mov.hueso(fase, this.numero.manoD, v, q);
    return v.add(new THREE.Vector3(0, 0, largo * this.mov.escala).applyQuaternion(q)).applyMatrix4(this.grupo.matrixWorld);
  }
}
