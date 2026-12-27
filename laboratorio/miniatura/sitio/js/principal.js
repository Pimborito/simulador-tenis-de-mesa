// Arranque, tiempo, cámaras y controles.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { Movimiento, leerModelo, leerPieza, Figura } from './figura.js';
import { crearSalon } from './salon.js';
import { crearSol, crearRayos, crearPolvo } from './luz.js';
import { Pelota, Estela } from './pelota.js';
import { Imagen } from './imagen.js';

const $ = (id) => document.getElementById(id);
const LARGO_DE_MESA = 2.74;
const GOLPES = {
  derecha: 'Topspin de derecha',
  reves: 'Topspin de revés',
  intercalados: 'Drive y revés',
  variados: 'Con efecto y de potencia',
  saque: 'Saque péndulo corto',
  'saque-y-drive': 'Saque y drive',
  'toque-corto': 'Toque corto de derecha',
  'saque-corta-y-larga': 'Saque, corta y larga',
  'drive-lugares': 'El mismo drive en cinco lugares',
  'toque-lugares': 'El mismo toque en cinco lugares',
};
const SECUENCIAS = ['intercalados', 'variados', 'saque-y-drive', 'saque-corta-y-larga', 'drive-lugares', 'toque-lugares'];
// una prueba de varios movimientos: se ve uno por vez y al terminar pasa al siguiente
const POR_LUGAR = { 'toque-lugares': [3, 5, 4, 2, 1].map((i) => `toque-lugar-${i}`) };
// los golpes que cambiaron de postura se pueden ver también como estaban
const ANTES = { derecha: 'derecha-antes', reves: 'reves-antes' };
const est = { antes: false, golpe: 'drive-lugares', lugar: 0, todos: true, fase: 0.0, vel: 0.5, corre: true, rampa: true, cam: 'lateral' };
const lienzo = $('escena');

/** Todos los movimientos que se bajan. */
const nombres = () => [...Object.keys(GOLPES).filter((g) => !POR_LUGAR[g]), ...Object.values(ANTES), ...Object.values(POR_LUGAR).flat()];

async function cargar() {
  const total = 22e6;
  let hecho = 0;
  const bajar = async (n) => {
    const r = await fetch('datos/' + n);
    if (!r.ok) throw new Error(`${n}: ${r.status}`);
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
  const json = async (n) => JSON.parse(new TextDecoder().decode(await bajar(n)));
  const imagen = async (n) => {
    const t = new THREE.Texture(await createImageBitmap(new Blob([await bajar(n + '.webp')]), { imageOrientation: 'flipY' }));
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  const G = nombres(),
    N = [...G.map((g) => g + '.json'), 'modelo.json', 'manos.json', 'club.json'],
    B = [...G.map((g) => g + '.bin'), 'modelo.bin', 'manos.bin', 'club.bin', 'vista.hdr'],
    I = ['berazategui-frente', 'berazategui-espalda', 'remanso-frente', 'remanso-espalda', 'escudo-tmr', 'escudo-gtm', 'luz'];
  const r = await Promise.all([...N.map(json), ...B.map(bajar), ...I.map(imagen)]);
  return Object.fromEntries([...N, ...B, ...I].map((n, i) => [n, r[i]]));
}

async function iniciar() {
  const R = await cargar();
  const movil = matchMedia('(pointer:coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // la definición arranca según la pantalla y baja sola si el equipo no llega a mostrarla fluida
  let definicion = 1;
  const densidad = (w, h) => Math.min(devicePixelRatio, movil ? 1.4 : 2, Math.sqrt((movil ? 9e5 : 3.4e6) / (w * h))) * definicion;
  const escena = new THREE.Scene(),
    camara = new THREE.PerspectiveCamera(30, 1, 0.12, 40),
    control = new OrbitControls(camara, $('toque')),
    imagen = new Imagen(renderer, escena, camara);
  escena.background = new THREE.Color(0x120a08);
  control.enableDamping = true;
  control.minDistance = 0.5;
  control.maxDistance = 9;
  control.maxPolarAngle = 1.6;

  // ---- luz y club
  const vista = new HDRLoader().parse(R['vista.hdr']),
    hdr = new THREE.DataTexture(vista.data, vista.width, vista.height, THREE.RGBAFormat, vista.type);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  hdr.minFilter = hdr.magFilter = THREE.LinearFilter;
  hdr.flipY = true;
  hdr.needsUpdate = true;
  const filtro = new THREE.PMREMGenerator(renderer);
  escena.environment = filtro.fromEquirectangular(hdr).texture;
  escena.environmentIntensity = 1;
  const club = R['club.json'];
  R.luz.channel = 1;
  R.luz.generateMipmaps = false;
  R.luz.minFilter = THREE.LinearFilter;
  crearSalon(escena, club, R['club.bin'], { mapa: R.luz, fuerza: club.luz }, R['escudo-tmr']);
  const sol = crearSol(escena, club.sol, movil),
    rayos = crearRayos(escena, club.sol),
    polvo = crearPolvo(escena, club.sol);

  // ---- los dos jugadores, con las camisetas de sus clubes
  const movimientos = Object.fromEntries(nombres().map((g) => [g, new Movimiento(R[g + '.json'], R[g + '.bin'])])),
    modelo = leerModelo(R['modelo.json'], R['modelo.bin']);
  modelo.manos = Object.fromEntries(Object.entries(R['manos.json']).map(([a, m]) => [a, leerPieza(m, R['manos.bin'])]));
  const cual = () => POR_LUGAR[est.golpe]?.[est.lugar] || (est.antes && ANTES[est.golpe]) || est.golpe;
  let mov = movimientos[cual()];
  const yo = new Figura(
    modelo,
    mov,
    'jugador',
    {
      piel: 0xe9ac80,
      pelo: 0x6a3420,
      camiseta: {
        frente: R['berazategui-frente'],
        espalda: R['berazategui-espalda'],
        escudo: R['escudo-tmr'],
        brillo: 0xc85a6a,
        manga: 0x6a0f2e,
        vivo: 0xffb83c,
        puno: 0xec4833,
        cuello: 0x560b26,
      },
      short: { color: 0x1d1b26, brillo: 0x6a6a90, vivo: 0xffb83c },
      munequera: 0x7a1235,
    },
    escena.environment,
  );
  const rival = new Figura(
    modelo,
    mov,
    'rival',
    {
      piel: 0xc98a60,
      pelo: 0x2f2226,
      camiseta: {
        frente: R['remanso-frente'],
        espalda: R['remanso-espalda'],
        escudo: R['escudo-gtm'],
        brillo: 0x4aa79a,
        manga: 0x2aa58c,
        vivo: 0xe6c06a,
        puno: 0x0b474a,
        cuello: 0x073436,
      },
      short: { color: 0x0f2f33, brillo: 0x4aa79a, vivo: 0xe6c06a },
      munequera: 0x2aa58c,
    },
    escena.environment,
  );
  rival.grupo.rotation.y = Math.PI;
  rival.grupo.position.z = -LARGO_DE_MESA;
  escena.add(yo.grupo, rival.grupo);
  const pelota = new Pelota(escena, mov, escena.environment),
    estela = new Estela(22, 0xffd9a8, 0.17);
  escena.add(estela.malla);

  const cerca = (f) =>
    mov.toques.map((i) => ((((f - i + 0.5) % 1) + 1) % 1) - 0.5).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));

  // ---- cámaras: las cercanas acompañan al jugador con un paneo suave
  const recorrido = (m) => {
    const q = new THREE.Quaternion(),
      pasos = Array.from({ length: 96 }, (_, i) => {
        const v = new THREE.Vector3();
        m.hueso(i / 96, yo.numero.lomo, v, q);
        return v;
      });
    return pasos.map((_, i) => {
      const v = new THREE.Vector3();
      let w = 0;
      for (let d = -18; d <= 18; d++) {
        const p = Math.exp((-d * d) / 80);
        v.addScaledVector(pasos[m.corta ? THREE.MathUtils.clamp(i + d, 0, 95) : (i + d + 96) % 96], p);
        w += p;
      }
      return v.divideScalar(w).setY(0);
    });
  };
  const paneos = Object.fromEntries(Object.entries(movimientos).map(([g, m]) => [g, recorrido(m)]));
  const seguirA = (f, v) => {
    f = (f - Math.floor(f)) * 96;
    const i = Math.floor(f) % 96;
    const paneo = paneos[cual()];
    return v.lerpVectors(paneo[i], paneo[mov.corta ? Math.min(i + 1, 95) : (i + 1) % 96], f - Math.floor(f));
  };
  // lugar, hacia dónde mira, lente, si acompaña y cuánto se desenfoca el fondo
  const CAMARAS = {
    tv: [[4.5, 2.15, 4.3], [0.15, 0.78, -0.35], 34, false, 0.011],
    lateral: [[4.6, 1.15, 0.7], [0.15, 0.86, -0.05], 27, true, 0.03],
    frente: [[-0.7, 1.35, -3.5], [0, 0.92, 0], 27, true, 0.04],
    lamina: [[2.15, 1.32, -2.1], [0.05, 1.08, 0], 27, true, 0.055],
    impacto: [[-1.75, 1.12, -2.1], [0.16, 1.0, -0.1], 29, true, 0.045],
    espalda: [[0.95, 1.65, 3.6], [-0.05, 0.86, -0.9], 32, true, 0.022],
  };
  // el que saca está de costado a la mesa: las cámaras cercanas lo miran desde donde se ve el pecho y la paleta
  const AL_SACAR = {
    frente: [[2.35, 1.3, 2.95], [0.05, 0.92, 0], 29, true, 0.03],
    impacto: [[2.7, 1.55, -0.45], [0.1, 0.98, 0.05], 29, true, 0.035],
  };
  // el que recibe: desde donde lo filmaron, atrás y a su derecha, y de cerca del lado de la paleta
  const AL_RECIBIR = {
    frente: [[3.6, 1.3, 3.5], [0.1, 0.8, -0.15], 27, true, 0.02],
    impacto: [[1.9, 1.35, -1.9], [0.1, 0.9, 0], 32, true, 0.035],
  };
  const ahora = new THREE.Vector3(),
    antesDe = new THREE.Vector3();
  let sigue = false,
    vuelo = null,
    apertura = 0.04;
  const irA = (k, ya) => {
    est.cam = k;
    const [p, t, f, s, ap] = (mov.agarres && (mov.agarres.length > 1 ? AL_SACAR : AL_RECIBIR)[k]) || CAMARAS[k];
    sigue = s;
    const base = s ? seguirA(est.fase, ahora) : ahora.set(0, 0, 0);
    antesDe.copy(ahora);
    vuelo = {
      p0: camara.position.clone(),
      t0: control.target.clone(),
      f0: camara.userData.lente || f,
      a0: apertura,
      p: base.clone().add(new THREE.Vector3(...p)),
      t: base.clone().add(new THREE.Vector3(...t)),
      f,
      a: ap,
      u: ya ? 1 : 0,
    };
    marcar('camaras', k);
  };
  control.addEventListener('start', () => {
    vuelo = null;
    est.cam = '';
    marcar('camaras', '');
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
  llave('rampa', (v) => (est.rampa = v), true);
  llave('esqueleto', (v) => (yo.palitos.visible = v), false);
  llave('estelas', (v) => (estela.malla.visible = pelota.estela.malla.visible = v), true);
  llave(
    'antes',
    (v) => {
      est.antes = v;
      elegir(est.golpe);
    },
    false,
  );
  llave('rival', (v) => (rival.grupo.visible = v), true);
  llave(
    'referencia',
    (v) => {
      document.body.classList.toggle('dos', v);
      if (v) irA('lamina');
    },
    false,
  );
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
    est.fase += Math.min(...mov.toques.map((i) => (((i - est.fase) % 1) + 1) % 1).filter((d) => d > 0.002));
  };
  $('tiempo').addEventListener('input', (e) => {
    jugar(false);
    est.fase = +e.target.value;
  });
  addEventListener('keydown', (e) => {
    if (e.target.matches('input') || (e.target.matches('button') && e.key === ' ')) return;
    if (e.key === ' ') {
      e.preventDefault();
      jugar(!est.corre);
    }
    if (e.key === 'ArrowLeft') paso(-1);
    if (e.key === 'ArrowRight') paso(1);
  });

  // ---- cada cuadro
  let W = 0,
    H = 0,
    reloj = 0;
  const medio = new THREE.Vector3(),
    Q = new THREE.Vector3();
  // en las secuencias, qué golpe se está viendo
  const nombrar = (f) => {
    const lejos = mov.toques.map((t) => Math.abs(((((f - t + 0.5) % 1) + 1) % 1) - 0.5)),
      texto = SECUENCIAS.includes(est.golpe) ? mov.nombres[lejos.indexOf(Math.min(...lejos))] : 'Prueba 2: la miniatura del juego';
    if ($('ahora').textContent !== texto) $('ahora').textContent = texto;
  };
  const cuadro = () => {
    const w = lienzo.clientWidth,
      h = lienzo.clientHeight;
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      renderer.setPixelRatio(densidad(w, h));
      renderer.setSize(w, h, false);
      imagen.ajustar(w, h);
    }
    const f = est.fase;
    nombrar(f);
    lienzo.style.opacity = mov.luz(f);
    pelota.fijar(f, camara.position);
    yo.fijar(f, pelota.malla.position);
    if (rival.grupo.visible) rival.fijar(mov.faseDelRival(f), pelota.malla.position);
    if (estela.malla.visible) estela.poner((u) => [0.42, 0.2].map((l) => yo.enLaPaleta(f - (0.004 + u * 0.04) / mov.ciclo, l)));
    rayos.material.uniforms.tiempo.value = polvo.material.uniforms.tiempo.value = reloj;
    polvo.material.uniforms.alto.value = h * renderer.getPixelRatio();
    camara.aspect = w / h;
    const v = camara.userData.lente;
    camara.fov =
      camara.aspect < 1.4
        ? (2 * Math.atan((Math.tan((v * Math.PI) / 360) * 1.4) / Math.max(camara.aspect, 0.62)) * 180) / Math.PI
        : v;
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
    medio.setFromMatrixPosition(yo.huesos[yo.numero.pecho].matrixWorld);
    const foco = Math.max(0.4, -Q.copy(medio).applyMatrix4(camara.matrixWorldInverse).z);
    imagen.dibujar(foco, apertura, reloj);
    $('tiempo').value = ((f % 1) + 1) % 1;
  };
  const mover = (dt) => {
    reloj += dt;
    if (est.corre) {
      let v = est.vel;
      if (est.rampa) v *= 0.2 + 0.8 * THREE.MathUtils.smoothstep(Math.abs(cerca(est.fase)) * mov.ciclo, 0.012, 0.085);
      est.fase += (dt * v) / mov.ciclo;
      if (est.fase >= 1) {
        est.fase %= 1;
        if (POR_LUGAR[est.golpe] && est.todos) alLugar((est.lugar + 1) % POR_LUGAR[est.golpe].length);
      }
    }
    if (sigue) {
      seguirA(est.fase, ahora);
      const d = ahora.clone().sub(antesDe);
      if (vuelo) {
        vuelo.p.add(d);
        vuelo.t.add(d);
      } else {
        camara.position.add(d);
        control.target.add(d);
      }
      antesDe.copy(ahora);
    }
    if (vuelo) {
      vuelo.u = Math.min(1, vuelo.u + dt / 1.1);
      const k = THREE.MathUtils.smootherstep(vuelo.u, 0, 1);
      camara.position.lerpVectors(vuelo.p0, vuelo.p, k);
      control.target.lerpVectors(vuelo.t0, vuelo.t, k);
      camara.userData.lente = vuelo.f0 + (vuelo.f - vuelo.f0) * k;
      apertura = vuelo.a0 + (vuelo.a - vuelo.a0) * k;
      if (vuelo.u >= 1) vuelo = null;
    }
    control.update();
  };
  /** Pone el movimiento elegido en los dos jugadores y en la pelota. */
  const poner = () => {
    mov = yo.mov = pelota.mov = movimientos[cual()];
    rival.mov = movimientos[mov.mov_del_rival] || mov; // en una recepción el rival hace otra cosa: saca
    const [x, z] = mov.corrido || [0, 0];
    rival.grupo.position.set(x, 0, z - LARGO_DE_MESA);
    $('marcas').innerHTML = mov.toques.map((i, n) => `<i style="left:${i * 100}%">${mov.nombres[n]}</i>`).join('');
    marcar('lugares', est.todos ? 'todos' : String(est.lugar));
  };
  const alLugar = (i) => {
    est.lugar = i;
    poner();
  };
  const elegir = (g) => {
    est.golpe = g;
    $('antes').disabled = !ANTES[g];
    $('titulo').textContent = GOLPES[g];
    $('fila-lugares').hidden = !POR_LUGAR[g];
    poner();
    if (est.cam) irA(est.cam);
  };
  grupo(
    'lugares',
    (v) => {
      est.todos = v === 'todos';
      alLugar(est.todos ? est.lugar : +v);
      est.fase = 0;
    },
    'todos',
  );
  grupo('golpes', elegir, est.golpe);
  irA(est.cam, true);
  elegir(est.golpe);
  irA(est.cam, true);
  mover(0);
  window.lab = {
    est,
    elegir,
    toques: () => mov.toques,
    irA,
    jugar,
    sol,
    imagen,
    renderer,
    /** Para las pruebas: pone un momento y una cámara, y dibuja un solo cuadro. */
    foto(fase, k) {
      jugar(false);
      est.fase = fase;
      if (k) irA(k, true);
      mover(0);
      cuadro();
    },
  };
  let antes = performance.now(),
    desde = antes,
    cuadros = -20; // los primeros no cuentan: todavía se están preparando los materiales
  const medir = (t) => {
    if (++cuadros <= 0) desde = t;
    if (cuadros < 45) return;
    const ms = (t - desde) / cuadros;
    [desde, cuadros] = [t, 0];
    if (ms > 24 && definicion > 0.5) {
      definicion *= ms > 45 ? 0.72 : 0.86;
      W = 0;
      cuadros = -8;
    }
  };
  const bucle = (t) => {
    medir(t);
    const dt = Math.min(0.1, (t - antes) / 1000);
    antes = t;
    mover(dt);
    cuadro();
    requestAnimationFrame(bucle);
  };
  document.body.classList.add('listo');
  window.lab.listo = true;
  if (!/prueba/.test(location.hash)) requestAnimationFrame(bucle);
}
iniciar().catch((e) => {
  console.error(e);
  $('estado').textContent = 'No se pudo abrir la escena 3D en este dispositivo. ' + e.message;
});
