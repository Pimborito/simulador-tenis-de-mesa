// Jugador: cuerpo con esqueleto, tela simulada y paleta. Todo depende de una sola fase (0 a 1).
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { vestir } from './materiales.js';
import * as T from './texturas.js';

// Interpolacion cubica (Catmull-Rom) en ciclo: velocidad continua, sin tirones aunque se mire muy lento.
const pesos = (w) => {
  const a = w * w,
    b = a * w;
  return [(-b + 2 * a - w) / 2, (3 * b - 5 * a + 2) / 2, (-3 * b + 4 * a + w) / 2, (b - a) / 2];
};
const cubica = (lista, i, w, n, sal) => {
  const K = lista.length,
    p = pesos(w);
  for (let c = 0; c < n; c++)
    sal[c] = p[0] * lista[(i - 1 + K) % K][c] + p[1] * lista[i][c] + p[2] * lista[(i + 1) % K][c] + p[3] * lista[(i + 2) % K][c];
  return sal;
};
const tmp = [0, 0, 0, 0];
let comunes;
const texturas = () => (comunes ||= { tejido: T.tejido(), goma: T.ruido(128, 110, 150, 6, 6, false), madera: T.madera() });

class Tela {
  constructor(datos, nombre) {
    const m = datos.meta,
      v = (k) => datos.vista(`${nombre}_${k}`);
    this.d = m[nombre];
    this.pos = v('pos');
    this.map = v('map');
    this.idx = v('idx');
    const n = this.map.length,
      reposo = v('rest'),
      r = new Float32Array(n * 3);
    this.map.forEach((o, i) => r.set(reposo.subarray(o * 3, o * 3 + 3), i * 3));
    this.base = new Float32Array(this.d.V * 3);
    this.nor = new Float32Array(this.d.V * 3);
    this.tri = Uint16Array.from(this.idx, (i) => this.map[i]);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(v('uv'), 2));
    g.setAttribute('reposo', new THREE.BufferAttribute(r, 3));
    g.setIndex(new THREE.BufferAttribute(this.idx, 1));
  }
  actualizar(fase) {
    const { T: F, V, lo, hi } = this.d,
      k = fase * F,
      a = Math.floor(k) % F,
      [p0, p1, p2, p3] = pesos(k - Math.floor(k)),
      P = this.pos,
      B = this.base,
      N = this.nor.fill(0);
    const e = [0, 1, 2].map((i) => (hi[i] - lo[i]) / 65535),
      [o0, o1, o2, o3] = [a - 1 + F, a, a + 1, a + 2].map((q) => (q % F) * V * 3);
    for (let i = 0; i < V * 3; i++) {
      const c = i % 3;
      B[i] = lo[c] + (P[o0 + i] * p0 + P[o1 + i] * p1 + P[o2 + i] * p2 + P[o3 + i] * p3) * e[c];
    }
    const t = this.tri;
    for (let i = 0; i < t.length; i += 3) {
      const x = t[i] * 3,
        y = t[i + 1] * 3,
        z = t[i + 2] * 3;
      const ux = B[y] - B[x],
        uy = B[y + 1] - B[x + 1],
        uz = B[y + 2] - B[x + 2],
        vx = B[z] - B[x],
        vy = B[z + 1] - B[x + 1],
        vz = B[z + 2] - B[x + 2];
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      for (const q of [x, y, z]) {
        N[q] += nx;
        N[q + 1] += ny;
        N[q + 2] += nz;
      }
    }
    const p = this.geo.attributes.position,
      n = this.geo.attributes.normal;
    for (let i = 0; i < this.map.length; i++) {
      const o = this.map[i] * 3,
        l = 1 / (Math.hypot(N[o], N[o + 1], N[o + 2]) || 1);
      p.array[i * 3] = B[o];
      p.array[i * 3 + 1] = B[o + 1];
      p.array[i * 3 + 2] = B[o + 2];
      n.array[i * 3] = N[o] * l;
      n.array[i * 3 + 1] = N[o + 1] * l;
      n.array[i * 3 + 2] = N[o + 2] * l;
    }
    p.needsUpdate = n.needsUpdate = true;
  }
}

// Diseno de la ropa: se pinta segun la posicion en el cuerpo en reposo, asi queda nitido y no depende de la textura.
function materialTela(colores, tipo) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.78,
    sheen: 0.5,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(colores[1]),
    side: THREE.DoubleSide,
    bumpMap: texturas().tejido,
    bumpScale: 0.35,
  });
  const c = colores.map((x) => {
    const k = new THREE.Color(x);
    return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`;
  });
  const dibujo =
    tipo === 'remera'
      ? `
      float d = vR.y + vR.x * .55; vec3 col = ${c[0]};
      col = mix( col, ${c[1]}, franja( d, 1.245, 1.300 ) ); col = mix( col, ${c[2]}, franja( d, 1.310, 1.330 ) );
      col = mix( col, ${c[1]}, franja( d, 1.195, 1.215 ) );
      col = mix( col, ${c[2]}, smoothstep( .300, .302, abs( vR.x ) ) * .0 );
      if ( vR.y > 1.485 && abs( vR.x ) < .115 ) col = ${c[1]};`
      : `
      vec3 col = ${c[0]}; float l = franja( vR.z, -.030, .022 ) * step( .1, abs( vR.x ) );
      col = mix( col, ${c[1]}, l ); col = mix( col, ${c[2]}, franja( vR.z, -.010, .002 ) * step( .1, abs( vR.x ) ) );`;
  m.userData.parche = true;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 reposo; varying vec3 vR;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = reposo;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vR; float franja( float x, float a, float b ) { float e = fwidth( x ); return smoothstep( a - e, a + e, x ) * ( 1. - smoothstep( b - e, b + e, x ) ); }',
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ ${dibujo}\n diffuseColor.rgb = col; }`);
  };
  m.customProgramCacheKey = () => 'tela' + tipo + colores.join();
  return m;
}

export function crearPaleta() {
  const g = new THREE.Group(),
    t = texturas(),
    hoja = new THREE.Shape();
  hoja.absellipse(0, 0.002, 0.0755, 0.079, -Math.PI / 2 + 0.33, Math.PI * 1.5 - 0.33);
  hoja.lineTo(-0.014, -0.082);
  hoja.lineTo(0.014, -0.082);
  const goma = new THREE.Shape();
  goma.absellipse(0, 0.002, 0.0745, 0.078, -Math.PI / 2 + 0.52, Math.PI * 1.5 - 0.52);
  const placa = (f, h, z, mat, dib) => {
    const x = new THREE.ExtrudeGeometry(f, {
      depth: h,
      bevelEnabled: true,
      bevelSize: 0.0006,
      bevelThickness: 0.0005,
      bevelSegments: 2,
      curveSegments: 48,
    });
    x.translate(0, 0, z);
    g.add(vestir(new THREE.Mesh(x, mat), mat, dib, 0.0025));
  };
  const mad = new THREE.MeshStandardMaterial({ map: t.madera, roughness: 0.55 });
  mad.map.repeat.set(6, 6);
  const gm = (c) =>
    new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: 0.5,
      clearcoat: 0.15,
      clearcoatRoughness: 0.45,
      bumpMap: t.goma,
      bumpScale: 0.1,
    });
  const esp = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  placa(hoja, 0.0055, -0.00275, mad);
  placa(goma, 0.0018, 0.0033, esp(0x2f7fd6));
  placa(goma, 0.0014, 0.0056, gm(0x0b0b0d));
  placa(goma, 0.0018, -0.0051, esp(0xf2c230));
  placa(goma, 0.0014, -0.007, gm(0xc4141c));
  const m = new THREE.Shape();
  m.moveTo(-0.0125, 0);
  m.bezierCurveTo(-0.0125, -0.05, -0.013, -0.075, -0.0175, -0.1);
  m.lineTo(0.0175, -0.1);
  m.bezierCurveTo(0.013, -0.075, 0.0125, -0.05, 0.0125, 0);
  const mg = new THREE.ExtrudeGeometry(m, {
    depth: 0.012,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.005,
    bevelSegments: 5,
    curveSegments: 16,
  });
  mg.translate(0, -0.078, -0.006);
  const mm = new THREE.MeshStandardMaterial({ map: t.madera, color: 0xb98a5c, roughness: 0.5 });
  g.add(vestir(new THREE.Mesh(mg, mm), mm, {}, 0.0025));
  return g;
}

export class Jugador {
  constructor(rec, { remera, short, piel = 0xffffff, zapatillas = 0xffffff }) {
    this.mov = rec.movimiento;
    this.grupo = new THREE.Group();
    const cuerpo = clone(rec.modelo);
    this.grupo.add(cuerpo);
    this.huesos = {};
    cuerpo.updateMatrixWorld(true);
    cuerpo.traverse((o) => {
      if (o.isBone) this.huesos[o.name] = o;
    });
    this.invRaiz = this.huesos.Root.matrixWorld.clone().invert();
    const mano = this.huesos.hand_r,
      qMano = mano.getWorldQuaternion(new THREE.Quaternion()).invert();
    const mallas = [];
    cuerpo.traverse((o) => {
      if (o.isSkinnedMesh) mallas.push(o);
    });
    for (const o of mallas) {
      o.frustumCulled = false;
      const n = o.name,
        map = o.material.map;
      if (map) map.anisotropy = 8;
      if (n.startsWith('Cuerpo'))
        vestir(
          o,
          new THREE.MeshPhysicalMaterial({
            map,
            color: piel,
            roughness: 0.52,
            bumpMap: map,
            bumpScale: 0.6,
            sheen: 0.18,
            sheenRoughness: 0.5,
            sheenColor: new THREE.Color(0xff8a66),
            specularIntensity: 0.6,
          }),
          { bumpMap: null },
        );
      else if (n.startsWith('Pelo')) {
        vestir(
          o,
          new THREE.MeshPhysicalMaterial({
            map,
            color: 0x4a3a30,
            roughness: 0.5,
            alphaTest: 0.35,
            side: THREE.DoubleSide,
            specularIntensity: 0.5,
          }),
          { color: new THREE.Color(0x3a2f36) },
          0,
        );
      } else if (n.startsWith('Ojos'))
        vestir(
          o,
          new THREE.MeshPhysicalMaterial({
            map,
            roughness: 0.12,
            clearcoat: 1,
            clearcoatRoughness: 0.05,
            transparent: true,
            alphaTest: 0.02,
          }),
          {},
          0,
        );
      else if (n.startsWith('Zapatillas'))
        vestir(o, new THREE.MeshStandardMaterial({ map, color: zapatillas, roughness: 0.55, bumpMap: map, bumpScale: 0.8 }));
      else
        vestir(
          o,
          new THREE.MeshStandardMaterial({ map, color: 0x2a1d16, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.7 }),
          {},
          0,
        );
    }
    this.telas = [
      ['remera', remera],
      ['short', short],
    ].map(([n, c]) => {
      const t = new Tela(rec.tela, n),
        m = new THREE.Mesh(t.geo);
      m.frustumCulled = false;
      vestir(m, materialTela(c, n));
      this.grupo.add(m);
      return t;
    });
    // La paleta va pegada a la mano: ejes medidos en el cuerpo en reposo
    const v = (a) => new THREE.Vector3(...a),
      Y = v(this.mov.paleta.dir).normalize(),
      Z = v(this.mov.paleta.normal).normalize(),
      X = Y.clone().cross(Z).normalize();
    this.paleta = crearPaleta();
    this.paleta.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))).premultiply(qMano);
    this.paleta.position.copy(v(this.mov.paleta.centro).applyQuaternion(qMano));
    mano.add(this.paleta);
    this.esqueleto = this.crearEsqueleto(cuerpo);
    this.fijar(0);
  }
  crearEsqueleto() {
    const g = new THREE.Group(),
      mat = new THREE.MeshBasicMaterial({ color: 0x19e0ff, depthTest: false, transparent: true, opacity: 0.95 }),
      md = new THREE.MeshBasicMaterial({ color: 0xffd21f, depthTest: false, transparent: true });
    this.palos = [];
    for (const [n, b] of Object.entries(this.huesos)) {
      if (/twist|index|middle|ring|pinky|thumb|Root|ojo|^m_/.test(n)) continue;
      const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), md);
      nudo.renderOrder = 11;
      g.add(nudo);
      const p = b.parent;
      let palo = null;
      if (p && p.isBone && p.name !== 'Root') {
        palo = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 8), mat);
        palo.renderOrder = 10;
        g.add(palo);
      }
      this.palos.push({ b, p, nudo, palo });
    }
    g.visible = false;
    this.grupo.add(g);
    return g;
  }
  fijar(fase) {
    fase -= Math.floor(fase);
    const K = this.mov.K,
      k = fase * K,
      i = Math.floor(k) % K,
      w = k - Math.floor(k);
    for (const [n, q] of Object.entries(this.mov.quats)) {
      const h = this.huesos[n];
      if (!h) continue;
      if (q.length === 1) h.quaternion.fromArray(q[0]);
      else h.quaternion.fromArray(cubica(q, i, w, 4, tmp)).normalize();
    }
    for (const [n, p] of Object.entries(this.mov.rebote)) this.huesos[n].position.fromArray(cubica(p, i, w, 3, tmp));
    this.huesos.pelvis.position.fromArray(cubica(this.mov.root, i, w, 3, tmp)).applyMatrix4(this.invRaiz);
    this.telas.forEach((t) => t.actualizar(fase));
    this.grupo.updateMatrixWorld(true);
    if (this.esqueleto.visible) {
      const inv = this.grupo.matrixWorld.clone().invert(),
        A = new THREE.Vector3(),
        B = new THREE.Vector3(),
        up = new THREE.Vector3(0, 1, 0);
      for (const { b: h, p, nudo, palo } of this.palos) {
        A.setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv);
        nudo.position.copy(A);
        if (palo) {
          B.setFromMatrixPosition(p.matrixWorld).applyMatrix4(inv);
          palo.position.copy(A).add(B).multiplyScalar(0.5);
          palo.scale.y = A.distanceTo(B);
          palo.quaternion.setFromUnitVectors(up, A.clone().sub(B).normalize());
        }
      }
    }
  }
  centroPaleta(v) {
    return this.paleta.getWorldPosition(v);
  }
}
