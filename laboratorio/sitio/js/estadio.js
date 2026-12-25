// Estadio: piso, mesa, red, vallas, tribuna y luces.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MESA } from './fisica.js';
import { vestir } from './materiales.js';
import * as T from './texturas.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
function pieza(g, geo, mat, pos, grosor = 0, dib = {}) {
  const m = vestir(new THREE.Mesh(geo, mat), mat, dib, grosor);
  m.position.set(...pos);
  g.add(m);
  return m;
}

function mesa() {
  const g = new THREE.Group(),
    { largo: L, ancho: A, alto: H } = MESA,
    zc = -L / 2;
  const azul = new THREE.MeshPhysicalMaterial({
    color: 0x0b3f8f,
    roughness: 0.38,
    clearcoat: 0.15,
    clearcoatRoughness: 0.5,
    roughnessMap: T.ruido(128, 170, 255, 10, 18, false),
  });
  pieza(g, new RoundedBoxGeometry(A, 0.025, L, 3, 0.004), azul, [0, H - 0.0125, zc], 0.004);
  const bl = std({ color: 0xf4f6f8, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  const linea = (w, l, x, z) => {
    const m = pieza(g, new THREE.PlaneGeometry(w, l), bl, [x, H + 0.0006, z]);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  };
  linea(0.02, L, A / 2 - 0.01, zc);
  linea(0.02, L, -A / 2 + 0.01, zc);
  linea(A, 0.02, 0, -0.01);
  linea(A, 0.02, 0, -L + 0.01);
  linea(0.003, L, 0, zc);
  const neg = std({ color: 0x15181d, roughness: 0.45, metalness: 0.5 }),
    ac = std({ color: 0xd3202c, roughness: 0.4, metalness: 0.2 });
  pieza(g, new THREE.BoxGeometry(A - 0.12, 0.05, 0.03), neg, [0, H - 0.05, -0.12]);
  pieza(g, new THREE.BoxGeometry(A - 0.12, 0.05, 0.03), neg, [0, H - 0.05, -L + 0.12]);
  for (const s of [-1, 1]) {
    pieza(g, new THREE.BoxGeometry(0.03, 0.05, L - 0.24), neg, [s * (A / 2 - 0.06), H - 0.05, zc]);
    for (const z of [-0.5, -L + 0.5]) {
      const p = pieza(g, new RoundedBoxGeometry(0.07, H - 0.09, 0.11, 3, 0.01), ac, [s * 0.52, (H - 0.06) / 2, z], 0.004);
      p.rotation.z = s * 0.1;
      pieza(g, new RoundedBoxGeometry(0.16, 0.05, 0.2, 3, 0.015), neg, [s * 0.56, 0.025, z], 0.004);
    }
  }
  // red
  const malla = document.createElement('canvas');
  malla.width = malla.height = 32;
  const c = malla.getContext('2d');
  c.strokeStyle = '#10203a';
  c.lineWidth = 5;
  c.strokeRect(0, 0, 32, 32);
  const tm = new THREE.CanvasTexture(malla);
  tm.wrapS = tm.wrapT = THREE.RepeatWrapping;
  tm.repeat.set(150, 12);
  tm.anisotropy = 8;
  const red = pieza(
    g,
    new THREE.PlaneGeometry(A + 0.3, MESA.red - 0.012),
    std({ map: tm, transparent: true, side: THREE.DoubleSide, roughness: 0.9 }),
    [0, H + MESA.red / 2 - 0.004, zc],
  );
  red.userData.mat.toon.transparent = true;
  red.castShadow = false;
  pieza(
    g,
    new THREE.BoxGeometry(A + 0.3, 0.014, 0.004),
    std({ color: 0xffffff, roughness: 0.7 }),
    [0, H + MESA.red - 0.007, zc],
    0.002,
  );
  for (const s of [-1, 1])
    pieza(
      g,
      new RoundedBoxGeometry(0.022, MESA.red + 0.06, 0.03, 2, 0.004),
      neg,
      [s * (A / 2 + 0.15), H + MESA.red / 2 - 0.03, zc],
      0.003,
    );
  return g;
}

export function crearEstadio(escena, renderer) {
  const g = new THREE.Group();
  escena.add(g);
  const zc = -MESA.largo / 2;
  const pr = T.ruido(256, 175, 255, 40, 40, false);
  const piso = pieza(
    g,
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshPhysicalMaterial({
      color: 0xa01c12,
      roughness: 0.62,
      roughnessMap: pr,
      bumpMap: pr,
      bumpScale: 0.25,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
    }),
    [0, 0, zc],
    0,
    { color: new THREE.Color(0xd8432f) },
  );
  piso.rotation.x = -Math.PI / 2;
  piso.castShadow = false;
  g.add(mesa());
  // vallas
  const disenos = [
    ['#10245c', '#ffffff', 'UNA VIDA DE MESA', 'De la mesa chica a la mesa grande'],
    ['#c8102e', '#ffffff', 'LABORATORIO', 'Topspin de derecha'],
    ['#0e3fa0', '#ffd21f', 'BERAZATEGUI', ''],
  ].map((d) => std({ map: T.cartel(...d), roughness: 0.7 }));
  const lado = std({ color: 0x0c1836, roughness: 0.8 }),
    vg = new THREE.BoxGeometry(1.94, 0.76, 0.03);
  const ax = 5.4,
    az = 7.6;
  let k = 0;
  const valla = (x, z, r) => {
    const d = disenos[k++ % 3],
      m = new THREE.Mesh(vg, [lado, lado, lado, lado, d, d]);
    m.position.set(x, 0.38, z);
    m.rotation.y = r;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  for (let i = -2; i <= 2; i++) {
    valla(i * 2.05, zc - az, 0);
    valla(i * 2.05, zc + az, Math.PI);
  }
  for (let i = -3; i <= 3; i++) {
    valla(-ax, zc + i * 2.05, Math.PI / 2);
    valla(ax, zc + i * 2.05, -Math.PI / 2);
  }
  // tribuna: publico como puntos de color fuera de foco
  const n = 2600,
    col = new THREE.Color(),
    pub = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.34, 3, 8), std({ roughness: 1 }), n),
    cab = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 8, 6), std({ roughness: 1 }), n),
    mt = new THREE.Matrix4();
  let s = 3;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const l = i % 4,
      f = Math.floor(r() * 11),
      u = r() - 0.5,
      d = 2.8 + f * 0.85,
      y = 0.9 + f * 0.5;
    let x, z;
    if (l < 2) {
      x = u * (2 * ax + 2 * d);
      z = zc + (l ? 1 : -1) * (az + d);
    } else {
      z = zc + u * (2 * az + 2 * d);
      x = (l === 2 ? 1 : -1) * (ax + d);
    }
    mt.makeTranslation(x, y + r() * 0.07, z);
    pub.setMatrixAt(i, mt);
    mt.makeTranslation(x + (r() - 0.5) * 0.06, y + 0.5, z);
    cab.setMatrixAt(i, mt);
    pub.setColorAt(i, col.setHSL(r() < 0.45 ? 0.56 : r(), r() * 0.6, 0.08 + r() * 0.3));
    cab.setColorAt(i, col.setHSL(0.06, 0.35, 0.16 + r() * 0.24));
  }
  g.add(pub, cab);
  for (let f = 0; f < 11; f++) {
    const d = 2.4 + f * 0.85,
      y = 0.5 + f * 0.5,
      m = std({ color: 0x10131c, roughness: 1 });
    for (const e of [1, -1]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(2 * ax + 2 * d + 2, 0.5, 0.85), m);
      a.position.set(0, y - 0.4, zc + e * (az + d + 0.3));
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 2 * az + 2 * d + 2), m);
      b.position.set(e * (ax + d + 0.3), y - 0.4, zc);
      g.add(a, b);
    }
  }
  // luces
  const halo = T.luzSuave(),
    emi = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7.3, 8) });
  for (const x of [-3.2, 0, 3.2])
    for (const z of [-5, -1.7, 1.7, 5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.45), emi);
      p.position.set(x, 7.4, zc + z);
      g.add(p);
      const h = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: halo,
          color: 0x9fb8ff,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      h.scale.set(3.2, 2, 1);
      h.position.copy(p.position);
      g.add(h);
      h.userData.soloReal = true;
      h.userData.sinAO = true;
    }
  const foco = (x, y, z, i, c, sombra, tam = 4096) => {
    const l = new THREE.SpotLight(c, i, 26, 0.62, 0.55, 2);
    l.position.set(x, y, z);
    l.target.position.set(0, 0.4, zc + (z > zc ? 1.6 : -1.6));
    if (sombra) {
      l.castShadow = true;
      l.shadow.mapSize.set(tam, tam);
      l.shadow.bias = -0.00012;
      l.shadow.normalBias = 0.012;
      l.shadow.radius = 5;
      l.shadow.camera.near = 3;
      l.shadow.camera.far = 16;
    }
    escena.add(l, l.target);
    return l;
  };
  foco(3.6, 7.2, 3.4, 330, 0xfff1de, true);
  foco(-3.8, 7.2, -6.2, 330, 0xfff1de, true);
  foco(-4.4, 5.2, 4.4, 150, 0xa9c4ff, false);
  foco(4.4, 5.2, -7.2, 150, 0xa9c4ff, false);
  escena.add(new THREE.HemisphereLight(0xdfe9ff, 0xb05a48, 0.75));
  // reflejos: una sala simple con paneles de luz
  const sala = new THREE.Scene(),
    caja = new THREE.Mesh(
      new THREE.BoxGeometry(16, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x20242e, side: THREE.BackSide }),
    );
  caja.position.y = 3;
  sala.add(caja);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), new THREE.MeshBasicMaterial({ color: 0x6b2018 }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.y = -0.98;
  sala.add(suelo);
  for (const x of [-4, 0, 4])
    for (const z of [-6, 0, 6]) {
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9.2, 9.8) }),
      );
      p.rotation.x = Math.PI / 2;
      p.position.set(x, 6.8, z);
      sala.add(p);
    }
  const pm = new THREE.PMREMGenerator(renderer);
  escena.environment = pm.fromScene(sala, 0.02).texture;
  escena.environmentIntensity = 0.55;
  pm.dispose();
  escena.background = new THREE.Color(0x05070d);
  escena.fog = new THREE.Fog(0x05070d, 9, 26);
}
