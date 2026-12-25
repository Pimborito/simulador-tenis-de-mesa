// Pelota, estelas y recorrido.
import * as THREE from 'three';
import { RADIO } from './fisica.js';
import { vestir } from './materiales.js';

class Estela {
  constructor(n, color, opacidad) {
    this.n = n;
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute(
      'alfa',
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 2 }, (_, i) => (1 - Math.floor(i / 2) / (n - 1)) ** 1.6),
        1,
      ),
    );
    const ix = [];
    for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    this.malla = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { c: { value: new THREE.Color(color) }, o: { value: opacidad } },
        vertexShader:
          'attribute float alfa; varying float a; void main(){ a=alfa; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying float a; uniform vec3 c; uniform float o; void main(){ gl_FragColor=vec4(c,a*o); }',
      }),
    );
    this.malla.frustumCulled = false;
    this.malla.userData.sinAO = true;
  }
  poner(f) {
    const p = this.geo.attributes.position;
    for (let i = 0; i < this.n; i++) {
      const [a, b] = f(i / (this.n - 1));
      p.setXYZ(i * 2, a.x, a.y, a.z);
      p.setXYZ(i * 2 + 1, b.x, b.y, b.z);
    }
    p.needsUpdate = true;
  }
}

export class Pelota {
  // El peloteo completo viene resuelto con la fisica: dos posiciones por cada muestra del movimiento.
  constructor(escena, datos, ciclo) {
    this.P = datos.pts;
    this.ciclo = ciclo;
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.45,
      sheen: 0.3,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
    });
    this.malla = vestir(new THREE.Mesh(new THREE.SphereGeometry(RADIO, 32, 24), m), m, {}, 0.003);
    escena.add(this.malla);
    this.estela = new Estela(24, 0xffffff, 0.45);
    escena.add(this.estela.malla);
    this.recorrido = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(this.P.filter((_, i) => i % 3 === 0).map((p) => new THREE.Vector3(...p))),
      new THREE.LineBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.8 }),
    );
    this.recorrido.visible = false;
    escena.add(this.recorrido);
  }
  en(fase, v = new THREE.Vector3()) {
    const n = this.P.length,
      k = (fase - Math.floor(fase)) * n,
      i = Math.floor(k) % n,
      w = k - Math.floor(k),
      a = this.P[i],
      b = this.P[(i + 1) % n];
    return v.set(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w);
  }
  velocidad(fase) {
    const d = 0.004 / this.ciclo;
    return this.en(fase).distanceTo(this.en(fase - d)) / 0.004;
  }
  fijar(fase, camara) {
    this.en(fase, this.malla.position);
    this.malla.rotation.x = -fase * this.ciclo * 120 * 6.283;
    const largo = 0.022 / this.ciclo,
      A = new THREE.Vector3(),
      B = new THREE.Vector3(),
      L = new THREE.Vector3();
    this.estela.poner((u) => {
      const f = fase - u * largo;
      this.en(f, A);
      this.en(f - 0.0006, B);
      L.copy(A)
        .sub(B)
        .cross(B.copy(camara).sub(A))
        .normalize()
        .multiplyScalar(RADIO * (1 - u * 0.6));
      return [A.clone().add(L), A.clone().sub(L)];
    });
  }
}
export { Estela };
