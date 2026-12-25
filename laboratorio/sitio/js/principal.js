// Arranque, tiempo, camaras y controles del laboratorio.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { crearEstadio } from './estadio.js';
import { Jugador } from './jugador.js';
import { Pelota, Estela } from './pelota.js';
import { Estilos } from './estilos.js';
import { MESA } from './fisica.js';

const $ = (id) => document.getElementById(id);
const est = {
  fase: 0.1,
  vel: 0.25,
  corre: true,
  a: 'realista',
  b: 'anime',
  comparar: false,
  rampa: true,
  estelas: true,
  cam: 'tv',
};
const lienzo = $('escena');

async function cargar() {
  const total = 22e6;
  let hecho = 0;
  const bajar = async (u) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(`${u}: ${r.status}`);
    const l = r.body.getReader(),
      p = [];
    for (;;) {
      const { done, value } = await l.read();
      if (done) break;
      p.push(value);
      hecho += value.length;
      $('barra').style.width = Math.min(100, (hecho / total) * 100) + '%';
    }
    return new Blob(p).arrayBuffer();
  };
  const json = async (u) => JSON.parse(new TextDecoder().decode(await bajar(u)));
  const [glb, movimiento, meta, bin] = await Promise.all([
    bajar('datos/jugador.glb'),
    json('datos/movimiento.json'),
    json('datos/tela.json'),
    bajar('datos/tela.bin'),
  ]);
  const tipos = { uint16: Uint16Array, float32: Float32Array };
  const vista = (k) => {
    const m = meta[k];
    return new tipos[m.t](bin, m.o, m.n);
  };
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  return { modelo: gltf.scene, movimiento, tela: { meta, vista } };
}

async function iniciar() {
  const rec = await cargar();
  await document.fonts.load('800 40px Archivo').catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = true;
  const movil = matchMedia('(pointer:coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 2));
  const mov = rec.movimiento,
    CICLO = mov.K / mov.FPS,
    IMP = mov.impactos.map((t) => (((t / mov.total) % 1) + 1) % 1).sort((a, b) => a - b),
    TAU = mov.tau / mov.total;
  const cerca = (f) =>
    IMP.map((i) => ((((f - i + 0.5) % 1) + 1) % 1) - 0.5).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)); // vueltas hasta el impacto mas cercano
  const escena = new THREE.Scene(),
    camara = new THREE.PerspectiveCamera(34, 1, 0.1, 60),
    control = new OrbitControls(camara, $('toque'));
  control.enableDamping = true;
  control.minDistance = 0.2;
  control.maxDistance = 9;
  control.maxPolarAngle = 1.56;
  crearEstadio(escena, renderer);
  const j1 = new Jugador(rec, { remera: ['#f3f6fa', '#4aa3e0', '#12306e'], short: ['#12203f', '#4aa3e0', '#ffffff'] });
  const j2 = new Jugador(rec, {
    remera: ['#b3121f', '#1a1a20', '#ffd21f'],
    short: ['#17171c', '#b3121f', '#ffd21f'],
    piel: 0xe2b896,
  });
  j2.grupo.rotation.y = Math.PI;
  j2.grupo.position.z = -MESA.largo;
  escena.add(j1.grupo, j2.grupo);
  const pelota = new Pelota(escena, mov.pelota, CICLO),
    estilos = new Estilos(renderer, escena, { ao: !movil });
  // estela de la paleta y velocidades medidas en la animacion
  const M = mov.K,
    filo = [];
  for (let i = 0; i < M; i++) {
    j1.fijar(i / M);
    const p = j1.centroPaleta(new THREE.Vector3()),
      y = new THREE.Vector3(0, 0.07, 0).applyQuaternion(j1.paleta.getWorldQuaternion(new THREE.Quaternion()));
    filo.push([p.clone().add(y), p.clone().sub(y), p, p.clone().addScaledVector(y, -1.05)]);
  }
  const enFilo = (f) => {
    f = (f - Math.floor(f)) * M;
    const i = Math.floor(f) % M,
      j = (i + 1) % M,
      w = f - Math.floor(f);
    return [0, 1].map((q) => filo[i][q].clone().lerp(filo[j][q], w));
  };
  const velPaleta = (f) => {
    f -= Math.floor(f);
    const i = Math.floor(f * M) % M;
    return (filo[i][2].distanceTo(filo[(i + 1) % M][2]) * M) / CICLO;
  };
  const estela = new Estela(20, 0x7fd0ff, 0.38);
  escena.add(estela.malla);

  const agarreDe = (f, v) => {
    f = (f - Math.floor(f)) * M;
    const i = Math.floor(f) % M,
      w = f - Math.floor(f);
    return v.lerpVectors(filo[i][3], filo[(i + 1) % M][3], w);
  };
  const V = rec.movimiento.camara,
    dv = V.pos.map((x, i) => x - V.mira[i]);
  const cams = {
    tv: [[4.6, 2.5, 5.2], [0.1, 0.75, -0.7], 34],
    lateral: [[5.2, 1.3, 1.6], [0, 0.95, 1.5], 30],
    frente: [[-0.9, 0.75, -3.6], [0, 0, 0], 36],
    impacto: [[1.9, 0.5, -1.35], [0.12, 0.2, -0.1], 36],
    espalda: [[0.7, 1.05, 3.3], [0, 0, -1.2], 38],
    video: [dv, [0, 0, 0], 22],
  };
  for (const k of ['frente', 'impacto', 'espalda', 'video'])
    for (const q of [0, 1]) cams[k][q] = cams[k][q].map((x, i) => x + [0, 0.88, 0][i]);
  // la camara de agarre viaja con la mano; se puede girar igual que las demas
  const manoAhora = new THREE.Vector3(),
    manoAntes = new THREE.Vector3();
  let sigue = '';
  // el jugador se desplaza: las camaras cercanas lo acompanan con un paneo suave
  const centro = mov.root.reduce((a, r) => a.add(new THREE.Vector3(r[0], 0, r[2]).divideScalar(mov.K)), new THREE.Vector3());
  const paneo = mov.root.map((_, i) => {
    const v = new THREE.Vector3();
    let w = 0;
    for (let d = -60; d <= 60; d += 3) {
      const r = mov.root[(i + d + mov.K) % mov.K],
        p = Math.exp((-d * d) / 900);
      v.x += r[0] * p;
      v.z += r[2] * p;
      w += p;
    }
    return v.divideScalar(w);
  });
  const seguirA = (f, v) => {
    if (sigue === 'agarre') return agarreDe(f, v);
    f = (f - Math.floor(f)) * mov.K;
    const i = Math.floor(f) % mov.K;
    return v.lerpVectors(paneo[i], paneo[(i + 1) % mov.K], f - Math.floor(f));
  };
  let vuelo = null;
  const irA = (k, ya) => {
    est.cam = k;
    sigue = k === 'agarre' ? k : ['frente', 'impacto', 'espalda', 'video'].includes(k) ? 'cuerpo' : '';
    let [p, t, f] = sigue === 'agarre' ? [[0.42, 0.16, -0.3], [0, 0, 0], 26] : cams[k];
    if (sigue) {
      seguirA(est.fase, manoAhora);
      manoAntes.copy(manoAhora);
      p = manoAhora
        .clone()
        .add(new THREE.Vector3(...p))
        .toArray();
      t = manoAhora
        .clone()
        .add(new THREE.Vector3(...t))
        .toArray();
    }
    vuelo = {
      p0: camara.position.clone(),
      t0: control.target.clone(),
      f0: camara.userData.fov || f,
      p: new THREE.Vector3(...p),
      t: new THREE.Vector3(...t),
      f,
      u: ya ? 1 : 0,
    };
    marcar('camaras', k);
  };
  control.addEventListener('start', () => {
    vuelo = null;
    if (!sigue) {
      est.cam = 'libre';
      marcar('camaras', '');
    }
  });

  // ---- controles
  const marcar = (g, v) =>
    $(g)
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
  const grupo = (g, f, v) => {
    $(g).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) {
        f(b.dataset.v);
        marcar(g, b.dataset.v);
      }
    });
    marcar(g, v);
  };
  grupo('estiloA', (v) => (est.a = v), est.a);
  grupo('estiloB', (v) => (est.b = v), est.b);
  grupo('velocidad', (v) => (est.vel = +v), String(est.vel));
  grupo('camaras', (v) => irA(v), est.cam);
  const llave = (id, f, v) => {
    const b = $(id);
    b.setAttribute('aria-pressed', v);
    b.onclick = () => {
      const x = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', x);
      f(x);
    };
  };
  llave(
    'comparar',
    (v) => {
      est.comparar = v;
      document.body.classList.toggle('dos', v);
    },
    false,
  );
  llave('rampa', (v) => (est.rampa = v), true);
  llave('esqueleto', (v) => (j1.esqueleto.visible = v), false);
  llave('recorrido', (v) => (pelota.recorrido.visible = v), false);
  llave('estelas', (v) => (est.estelas = pelota.estela.malla.visible = v), true);
  llave('rival', (v) => (j2.grupo.visible = v), true);
  const jugar = (v) => {
    est.corre = v;
    $('jugar').textContent = v ? 'Pausa' : 'Seguir';
  };
  $('jugar').onclick = () => jugar(!est.corre);
  const paso = (d) => {
    jugar(false);
    est.fase += d / (mov.K * 2);
  };
  $('atras').onclick = () => paso(-1);
  $('adelante').onclick = () => paso(1);
  $('irImpacto').onclick = () => {
    jugar(false);
    {
      let m = 9;
      for (const i of IMP) {
        const d = (((i - est.fase) % 1) + 1) % 1;
        if (d > 0.002 && d < m) m = d;
      }
      est.fase += m;
    }
  };
  $('tiempo').addEventListener('input', (e) => {
    jugar(false);
    est.fase = +e.target.value;
  });
  addEventListener('keydown', (e) => {
    if (e.target.matches('input,button') && e.key === ' ') return;
    if (e.key === ' ') {
      e.preventDefault();
      jugar(!est.corre);
    }
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowLeft') paso(-1);
    if (e.key === 'ArrowRight') paso(1);
  });

  const poner = (f) => {
    j1.fijar(f);
    if (j2.grupo.visible) j2.fijar(f - TAU);
    pelota.fijar(f, camara.position);
    estela.malla.visible = est.estelas && !sigue;
    if (estela.malla.visible) estela.poner((u) => enFilo(f - (0.0035 + u * 0.044) / CICLO));
  };
  const ver = (x, w, h, e) => {
    // el pixel art se anima a saltos, como un sprite
    const f =
      e === 'pixel'
        ? (() => {
            const d = cerca(est.fase),
              z = 0.055 / CICLO;
            return est.fase - d + Math.round(d / z) * z;
          })()
        : est.fase;
    poner(f);
    camara.aspect = w / h;
    const v = camara.userData.fov;
    camara.fov =
      camara.aspect < 1.45
        ? (2 * Math.atan((Math.tan((v * Math.PI) / 360) * 1.45) / Math.max(camara.aspect, 0.6)) * 180) / Math.PI
        : v;
    camara.updateProjectionMatrix();
    estilos.dibujar(e, camara, x, w, h);
  };
  let W = 0,
    H = 0;
  const cuadro = () => {
    const w = lienzo.clientWidth,
      h = lienzo.clientHeight;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      renderer.setSize(w, h, false);
    }
    if (est.comparar) {
      const m = Math.floor(w / 2);
      ver(0, m, h, est.a);
      ver(m, w - m, h, est.b);
    } else ver(0, w, h, est.a);
    $('tiempo').value = ((est.fase % 1) + 1) % 1;
    $('vp').textContent = Math.round(velPaleta(est.fase) * 3.6);
    $('vb').textContent = Math.round(pelota.velocidad(est.fase) * 3.6);
  };
  let antes = performance.now();
  const bucle = (t) => {
    const dt = Math.min(0.1, (t - antes) / 1000);
    antes = t;
    if (est.corre) {
      let v = est.vel;
      if (est.rampa) {
        const d = Math.abs(cerca(est.fase)) * CICLO;
        v *= 0.22 + 0.78 * THREE.MathUtils.smoothstep(d, 0.013, 0.08);
      }
      est.fase = (est.fase + (dt * v) / CICLO) % 1;
    }
    if (vuelo) {
      vuelo.u = Math.min(1, vuelo.u + dt / 0.9);
      const k = THREE.MathUtils.smootherstep(vuelo.u, 0, 1);
      camara.position.lerpVectors(vuelo.p0, vuelo.p, k);
      control.target.lerpVectors(vuelo.t0, vuelo.t, k);
      camara.userData.fov = vuelo.f0 + (vuelo.f - vuelo.f0) * k;
      if (vuelo.u >= 1) vuelo = null;
    }
    if (sigue) {
      seguirA(est.fase, manoAhora);
      const d = manoAhora.clone().sub(manoAntes);
      if (vuelo) {
        vuelo.p.add(d);
        vuelo.t.add(d);
      } else {
        camara.position.add(d);
        control.target.add(d);
      }
      manoAntes.copy(manoAhora);
    }
    control.update();
    cuadro();
    requestAnimationFrame(bucle);
  };
  irA('tv', true);
  const G = mov.pelota.golpes,
    rango = (k) => {
      const v = G.map((g) => g[k]);
      return [Math.min(...v), Math.max(...v)];
    };
  $('datoRed').textContent = rango('red')
    .map((x) => Math.round(x))
    .join(' a ');
  $('datoSalida').textContent = rango('v')
    .map((x) => Math.round(x * 3.6))
    .join(' a ');
  $('marcas').innerHTML = IMP.map((i, n) => `<i style="left:${i * 100}%">Golpe ${n + 1}</i>`).join('');
  window.lab = {
    poner,
    muestra: () =>
      [j1.paleta, j1.huesos.head, j1.huesos.hand_l, j1.huesos.foot_r]
        .flatMap((o) => o.getWorldPosition(new THREE.Vector3()).toArray())
        .concat([...j1.telas[0].geo.attributes.position.array.slice(0, 900)]),
    est,
    irA,
    cuadro,
    control,
    camara,
    pelota,
    jugar,
    listo: false,
    foto(f, k, a, b) {
      est.fase = f;
      if (k) {
        irA(k, true);
        camara.position.copy(vuelo.p);
        control.target.copy(vuelo.t);
        camara.userData.fov = vuelo.f;
        vuelo = null;
        control.update();
      }
      est.a = a || est.a;
      est.comparar = !!b;
      if (b) est.b = b;
      cuadro();
    },
  };
  document.body.classList.add('listo');
  window.lab.listo = true;
  if (!/prueba/.test(location.hash)) requestAnimationFrame(bucle);
}
iniciar().catch((e) => {
  console.error(e);
  $('estado').textContent = 'No se pudo abrir la escena 3D en este dispositivo. ' + e.message;
});
