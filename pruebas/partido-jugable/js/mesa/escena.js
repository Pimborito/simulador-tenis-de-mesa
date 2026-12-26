// Lo que se mueve sobre la foto de la mesa: la pelota, las dos paletas y los lugares para elegir. Se dibuja entero en cada cuadro.

import { MESA, enElAire, lugarDe, recorridoDe } from '../../../../interfaz/prototipos/partido-01/lugar.js';
import { dibujarPelota, girar, giroDe, quieta } from '../pelota.js';
import { comoLlega } from '../llegada.js';
import * as sonido from '../sonido.js';
import { animar, frena, mezclar, suave } from '../tiempo.js';

const RADIOS = { pc: 0.036, celular: 0.05 }; // más grande que la de verdad, para que se vea
const PALETA = 0.27; // alto de la paleta en metros
const ESPERA = { corta: 0.3, media: 0.55, larga: 0.75 }; // cuánto anda después de picar la pelota que espera al usuario: la corta se queda arriba de la mesa
const MANOS = { usuario: 'diestra', rival: 'diestra' };
const LADO_DE = { derecha: -1, medio: 0, reves: 1 }; // las zonas del rival, vistas desde acá
const ESTIRADA = 0.3; // cuánto más lejos de la pelota queda la paleta por cada escalón de lo exigido que llega
const QUIETO = { distancia: 0.3, lateral: 0, equilibrio: 1 };

export function crearEscena(lienzo, camara, fotos) {
  const c = lienzo.getContext('2d'); const { ancho, alto, vista } = camara; const RADIO = RADIOS[vista];
  const e = {
    pelota: null, giro: quieta(), efecto: null, estela: [], pique: null, zonas: null, eligiendo: false,
    usuario: { lugar: null, cara: 'roja', golpe: 0, exigido: 0 }, rival: { lugar: null, cara: 'roja', golpe: 0, exigido: 0 }, // `exigido`: cómo llega a la pelota, de 0 a 2 (llegada.js)
  };
  const parar = (quien, posicion) => {
    const l = lugarDe(quien, posicion, MANOS);
    // La cámara está atrás del jugador: pegado a la mesa su paleta se ve más chica y más arriba, y lejos se viene hacia el que mira.
    return quien === 'usuario' ? { ...l, x: l.x * (vista === 'pc' ? 0.68 : 0.9), y: -0.86 - 0.62 * posicion.distancia, z: 1 - 0.1 * posicion.distancia, distancia: posicion.distancia } : { ...l, y: 1.4 + 0.3 * posicion.distancia, z: 0.82, distancia: posicion.distancia };
  };
  e.usuario.lugar = parar('usuario', QUIETO); e.rival.lugar = parar('rival', QUIETO);

  let antes = performance.now(); let vive = true;
  const cuadro = (ahora) => { if (!vive) return; const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; if (e.efecto) e.giro = girar(e.giro, e.efecto[0] * dt, e.efecto[1] * dt); dibujar(ahora); requestAnimationFrame(cuadro); };
  requestAnimationFrame(cuadro);

  function dibujar(ahora) {
    const k = lienzo.width / ancho; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, ancho, alto);
    zonas(ahora); paleta('rival', ahora);
    const detras = e.pelota && e.pelota.y > 0; if (detras) laPelota();
    if (detras) { const [a, b] = camara.cinta; const f = fotos.fondo.width / ancho; c.drawImage(fotos.fondo, 0, a * f, fotos.fondo.width, (b - a) * f, 0, a, ancho, b - a); }
    if (e.pelota && !detras) laPelota();
    paleta('usuario', ahora);
  }

  function laPelota() {
    const p = camara.ver(e.pelota);
    for (let i = 1; i < e.estela.length; i++) {
      const [a, b] = [camara.ver(e.estela[i - 1]), camara.ver(e.estela[i])]; const q = i / e.estela.length;
      c.strokeStyle = `rgba(255,255,255,${0.5 * q * q})`; c.lineWidth = b.metro * RADIO * 1.5 * q; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    if (e.pique) { const q = camara.ver(e.pique); const t = (performance.now() - e.pique.cuando) / 420; if (t < 1) { c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - t)})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(q.x, q.y, q.metro * 0.06 * (1 + 2 * t), q.metro * 0.02 * (1 + 2 * t), 0, 0, 7); c.stroke(); } }
    if (Math.abs(e.pelota.x) < MESA.ancho / 2 && Math.abs(e.pelota.y) < MESA.largo / 2) {
      const s = camara.ver({ x: e.pelota.x, y: e.pelota.y }); const lejos = Math.max(0, e.pelota.z - MESA.alto);
      c.fillStyle = `rgba(4,18,44,${Math.max(0.12, 0.5 - lejos)})`; c.beginPath(); c.ellipse(s.x, s.y, s.metro * RADIO * (1 + lejos), s.metro * RADIO * 0.34 * (1 + lejos), 0, 0, 7); c.fill();
    }
    dibujarPelota(c, p.x, p.y, p.metro * RADIO, e.giro);
  }

  function paleta(quien, ahora) {
    const { lugar, cara, golpe, exigido } = e[quien]; const p = camara.ver(lugar); const mia = quien === 'usuario';
    const alta = p.metro * PALETA * (vista === 'pc' ? 1.05 : 1.35) * (mia ? 0.78 + 0.5 * lugar.distancia : 1); const f = fotos[cara]; const larga = (alta * f.width) / f.height;
    const respira = Math.sin(ahora / 620 + (mia ? 0 : 2)) * alta * 0.012; const lado = lugar.x > 0.12 ? -1 : 1; // la paleta va del lado del centro y la pelota queda libre del otro
    const x = p.x + lado * alta * ((mia ? 0.52 : 0.2) + ESTIRADA * exigido) * (1 - golpe * 0.8); const y = p.y + respira - golpe * alta * (mia ? 0.35 : 0.12) + alta * 0.1 * exigido;
    if (exigido > 1 && !golpe) apurada(x, y, alta, lado, exigido - 1);
    c.save(); c.translate(x, y); c.rotate((lado > 0 ? 0 : -0.82) + ((mia ? -0.1 : 0.12) + golpe * -0.55 - exigido * 0.32) * lado);
    c.shadowColor = '#0009'; c.shadowBlur = alta * 0.09; c.shadowOffsetY = alta * 0.06; c.drawImage(f, -larga * 0.42, -alta * 0.36, larga, alta); c.restore();
  }

  /** Las rayas de velocidad y las gotas del que llega exigido, por detrás de su paleta. */
  function apurada(x, y, alta, lado, cuanto) {
    c.save(); c.globalAlpha = cuanto; c.lineCap = 'round'; c.strokeStyle = '#fff6e2'; c.lineWidth = Math.max(2, alta * 0.026);
    for (const [arriba, largo] of [[-0.3, 0.5], [-0.12, 0.72], [0.06, 0.5]]) { c.beginPath(); c.moveTo(x + lado * alta * 0.42, y + alta * arriba); c.lineTo(x + lado * alta * (0.42 + largo), y + alta * (arriba + 0.06)); c.stroke(); }
    c.fillStyle = '#bfe4ff'; c.strokeStyle = '#1f5f9a'; c.lineWidth = Math.max(1, alta * 0.01);
    for (const [a, b] of [[-0.12, -0.56], [0.1, -0.62], [0.3, -0.5]]) { const [gx, gy, g] = [x + lado * alta * a, y + alta * b, alta * 0.05]; c.beginPath(); c.moveTo(gx, gy - g * 1.7); c.quadraticCurveTo(gx + g * 1.5, gy + g, gx, gy + g); c.quadraticCurveTo(gx - g * 1.5, gy + g, gx, gy - g * 1.7); c.fill(); c.stroke(); }
    c.restore();
  }

  function zonas(ahora) {
    if (!e.zonas) return;
    for (const z of e.zonas) {
      const q = camara.ver({ x: LADO_DE[z.clave] * 0.49, y: 0.82 }); const late = 1 + 0.03 * Math.sin(ahora / 260);
      const a = q.metro * 0.2 * late; const b = a * (vista === 'pc' ? 0.36 : 0.62); Object.assign(z, { x: q.x, y: q.y, a, b });
      c.beginPath(); c.ellipse(q.x, q.y, a, b, 0, 0, 7); c.fillStyle = z.elegida ? '#ffc22e' : `rgba(255,255,255,${e.eligiendo ? 0.34 : 0.2})`; c.fill();
      c.lineWidth = (vista === 'pc' ? 3 : 2.4) * (z.abierta ? 1.7 : 1); c.strokeStyle = z.abierta && !z.elegida ? '#ffc22e' : '#fff6e2'; c.setLineDash(z.elegida || z.abierta ? [] : [7, 8]); c.stroke(); c.setLineDash([]);
    }
  }

  /** La pelota va por el aire de `t0` a `t1` del recorrido; suena en cada pique. */
  async function volar(recorrido, t0, t1, ms, ritmo = (t) => t) {
    const pesos = recorrido.tramos.map((t) => t.peso); const total = pesos.reduce((a, b) => a + b, 0); let suma = 0;
    const piques = recorrido.tramos.slice(0, -1).map((t, i) => { suma += pesos[i]; return { t: suma / total, lugar: t.hasta }; }).filter((p) => p.t > t0 && p.t <= t1);
    await animar(ms, (q) => {
      const t = mezclar(t0, t1, ritmo(q)); e.pelota = enElAire(recorrido, t); e.estela.push(e.pelota); if (e.estela.length > 16) e.estela.shift();
      while (piques[0] && piques[0].t <= t) { const { lugar } = piques.shift(); if (lugar.z > MESA.alto + 0.05) sonido.enLaRed(); else { e.pique = { ...lugar, cuando: performance.now() }; sonido.enLaMesa(0.6); } }
    });
  }

  let pendiente = null; // la pelota que quedó esperando al usuario: su recorrido y por dónde iba
  return {
    morir() { vive = false; },
    poner(cambios) { Object.assign(e, cambios); },
    dondeEstaLaPelota: () => camara.ver(e.pelota),
    zonaEn: (x, y) => e.zonas?.find((z) => ((x - z.x) / (z.a * 1.12)) ** 2 + ((y - z.y) / (z.b * 1.5)) ** 2 < 1)?.clave ?? null,

    /** Antes de sacar: cada uno en su lugar y la pelota en la mano del que saca. */
    async preparar(sacaElUsuario, rapido) {
      pendiente = null; e.estela = []; e.pique = null; e.efecto = null; const [u, r] = [e.usuario.lugar, e.rival.lugar]; const [u2, r2] = [parar('usuario', { ...QUIETO, distancia: 0.45 }), parar('rival', { ...QUIETO, distancia: 0.2 })];
      for (const q of [e.usuario, e.rival]) Object.assign(q, { cara: 'roja', exigido: 0 }); const quien = sacaElUsuario ? u2 : r2; e.pelota = { x: quien.x - 0.18, y: quien.y + (sacaElUsuario ? 0.12 : -0.1), z: 1.0 };
      await animar(rapido ? 90 : 380, (t) => { e.usuario.lugar = entre(u, u2, suave(t)); e.rival.lugar = entre(r, r2, suave(t)); });
    },

    /**
     * Un golpe entero: el gesto, el vuelo y el rival acomodándose. Con `espera`, la pelota se frena antes de llegar al usuario.
     * @param {object} op `golpe`; `sigue`: la posición del que la va a jugar (null si el punto termina ahí); `rapido`; `espera`
     */
    async golpear({ golpe, sigue, rapido, espera }) {
      const pega = golpe.quien; const recibe = pega === 'usuario' ? 'rival' : 'usuario';
      if (pendiente) { const { recorrido, desde } = pendiente; pendiente = null; await volar(recorrido, desde, 1, 170, frena); }
      const desde = e.pelota && golpe.fase !== 'saque' ? { ...e[pega].lugar, x: e.pelota.x, z: e.pelota.z } : e[pega].lugar;
      e[pega].cara = golpe.cara === 'reves' ? 'negra' : 'roja'; e[recibe].cara = golpe.zona === 'reves' ? 'negra' : 'roja';
      const hasta = parar(recibe, sigue ?? { ...QUIETO, distancia: 0.55 }); const viene = pega === 'rival';
      const r = recorridoDe(golpe, desde, sigue ? { ...hasta, x: hasta.x } : null); const fuerte = golpe.pelota?.velocidad ?? 0.4;
      e.estela = []; e.efecto = golpe.pelota ? giroDe(golpe.pelota, viene) : [2, 1]; sonido.enLaPaleta(0.45 + 0.7 * fuerte);
      const salio = e[recibe].lugar; const [antes, llega] = [e[recibe].exigido, sigue && golpe.resultado !== 'error' ? comoLlega(golpe) : 0]; const [t1, ms] = [espera ? dondeEspera(r, golpe.pelota.profundidad) : 1, r.duracion * (rapido ? 0.3 : espera ? 1.15 : 0.95)];
      animar(rapido ? 120 : 320, (t) => { e[pega].golpe = Math.sin(Math.min(1, t) * Math.PI) * (0.5 + 0.6 * fuerte); });
      animar(ms * 0.8, (t) => { e[recibe].lugar = entre(salio, hasta, suave(t)); e[recibe].exigido = mezclar(antes, llega, suave(t)); });
      await volar(r, 0, t1, ms, espera ? (t) => 1 - (1 - t) ** 1.7 : undefined);
      if (espera) { pendiente = { recorrido: r, desde: t1 }; e.efecto = e.efecto.map((v) => v * 0.3); }
    },
  };
}
const entre = (a, b, t) => ({ x: mezclar(a.x, b.x, t), y: mezclar(a.y, b.y, t), z: mezclar(a.z, b.z, t), equilibrio: mezclar(a.equilibrio, b.equilibrio, t), distancia: mezclar(a.distancia, b.distancia, t) });
/** En qué momento del recorrido se frena la pelota que espera al usuario. */
const dondeEspera = ({ tramos }, profundidad) => { const total = tramos.reduce((n, x) => n + x.peso, 0); return 1 - (tramos.at(-1).peso * (1 - ESPERA[profundidad])) / total; };
