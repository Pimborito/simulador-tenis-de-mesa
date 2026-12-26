// La pelota y las estelas, tenues: como un trazo de luz y no como un efecto.
import * as THREE from 'three';

export class Estela {
  constructor(n, color, opacidad) {
    this.n = n;
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute(
      'alfa',
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 2 }, (_, i) => (1 - Math.floor(i / 2) / (n - 1)) ** 1.8),
        1,
      ),
    );
    g.setAttribute(
      'lado',
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 2 }, (_, i) => (i % 2) * 2 - 1),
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
          'attribute float alfa,lado; varying float a,l; void main(){ a=alfa; l=lado; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying float a,l; uniform vec3 c; uniform float o; void main(){ gl_FragColor=vec4(c,a*o*(1.-l*l*.8)); }',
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
  constructor(escena, mov, entorno) {
    this.mov = mov;
    this.radio = mov.radio;
    this.malla = new THREE.Mesh(
      new THREE.SphereGeometry(this.radio, 40, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0xfbf6ec,
        roughness: 0.5,
        envMap: entorno,
        envMapIntensity: 2.4,
        sheen: 0.3,
        sheenColor: new THREE.Color(0xffe0b8),
      }),
    );
    this.malla.castShadow = this.malla.receiveShadow = true;
    this.estela = new Estela(26, 0xfff0d8, 0.42);
    escena.add(this.malla, this.estela.malla);
  }
  en(fase, v = new THREE.Vector3()) {
    const P = this.mov.pelota.pts,
      n = P.length,
      k = (fase - Math.floor(fase)) * n,
      i = Math.floor(k) % n,
      w = k - Math.floor(k),
      a = P[i],
      b = P[(i + 1) % n];
    return v.set(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w);
  }
  fijar(fase, camara) {
    // en un saque la pelota desaparece cuando termina el punto y aparece otra en la mano
    const [desde, hasta] = this.mov.pelota.oculta || [2, 2],
      f = fase - Math.floor(fase),
      s = THREE.MathUtils.smoothstep,
      se_ve = f < hasta ? 1 - s(f, desde - 0.01, desde) : s(f, hasta, hasta + 0.02);
    this.malla.visible = se_ve > 0.01;
    this.malla.scale.setScalar(Math.max(se_ve, 0.01));
    this.en(fase, this.malla.position);
    const largo = 0.026 / this.mov.ciclo,
      [A, B, L] = [0, 1, 2].map(() => new THREE.Vector3());
    this.estela.poner((u) => {
      const f = fase - u * largo;
      this.en(f, A);
      this.en(f - 0.0006, B);
      L.copy(A)
        .sub(B)
        .cross(B.copy(camara).sub(A))
        .normalize()
        .multiplyScalar(this.radio * 0.9 * (1 - u * 0.6) * se_ve);
      return [A.clone().add(L), A.clone().sub(L)];
    });
  }
}
