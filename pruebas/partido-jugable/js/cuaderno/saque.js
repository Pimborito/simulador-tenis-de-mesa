// Leer el saque: un recorte pegado sobre la hoja, con la paleta del rival de cerca y la pelota ya girando. Hay poco tiempo y cuatro respuestas. Lo que se cree es lo que queda anotado:
// si se leyó mal, uno se entera al pegarle.

import { PARTIDO_EN_VIVO } from '../../../../data/partidoEnVivo.js';
import { efectividadDeRecepcion } from '../../../../engine/partido/efectividad.js';
import { dibujarPelota, girar, giroDe, quieta } from '../pelota.js';
import { armar } from '../pagina.js';
import * as sonido from '../sonido.js';
import { EFECTOS } from '../textos.js';
import { mezclar, suave } from '../tiempo.js';
import { giroDibujado } from './golpes.js';

/**
 * Cómo pasa la paleta por la pelota según lo que le pone: de dónde viene, hasta dónde sigue (en radios de la pelota) y qué tan de frente se ve. El saque sin efecto arranca igual que
 * el cortado, pero empuja en vez de raspar.
 */
const GESTOS = {
  cortado: { desde: [0.6, -2.7], hasta: [0.2, 2.6], abierta: 0.46, crece: 1 },
  ninguno: { desde: [0.6, -2.3], hasta: [0.2, 0.35], abierta: 0.62, crece: 1.22 },
  topeado: { desde: [0.5, 2.7], hasta: [0.1, -2.7], abierta: 0.8, crece: 1 },
  lateral: { desde: [3.4, -0.5], hasta: [-3.2, 0.3], abierta: 0.94, crece: 1 },
};
const PREPARA = 520; const PASA = 260; const SIGUE = 520; const PEGA = PREPARA + PASA / 2; // milisegundos
const RADIO = { pc: 74, celular: 58 };

/** Cuánto dura para responder y qué tan rápido se ve girar, según lo que lee el jugador (0 a 100). */
const ayudaDe = (lectura) => ({ tiempo: 2300 + 34 * lectura, freno: 1.15 - 0.0075 * lectura });

/**
 * @param {{ hoja: HTMLElement, abajo: HTMLElement }} donde el recorte se pega en `hoja` y las respuestas van en `abajo`
 * @param {{ vista: string, paleta: HTMLImageElement, lectura: number, pelota: object, nitidez: number }} op `pelota`: la del saque
 * @returns {Promise<string|null>} el efecto que creyó ver, o null si se le pasó el tiempo
 */
export function leerElSaque({ hoja, abajo }, { vista, paleta, lectura, pelota, nitidez }) {
  const { tiempo, freno } = ayudaDe(lectura); const gesto = GESTOS[pelota.efecto]; const r = RADIO[vista];
  const amague = Math.random() < 0.5 ? 1 : -1; // después de pegarle, la paleta se va para cualquier lado: es para confundir
  const recorte = armar('<div class="recorte"><i class="cinta"></i><i class="cinta otra"></i><div class="foto-del-saque"><canvas></canvas></div><div class="reloj"><i></i></div></div>'); hoja.append(recorte);
  abajo.classList.remove('hecho'); abajo.innerHTML = `<h2>¿Qué le puso?</h2><div class="efectos">${Object.entries(EFECTOS).map(([clave, { nombre }]) => `<button data-efecto="${clave}"><svg viewBox="-16 -14 32 28"><circle r="12.5" fill="#fffdf6" stroke="#13263a" stroke-width="2.2"/>${giroDibujado(clave, 2.4)}</svg><b>${nombre}</b></button>`).join('')}</div>`;
  const lienzo = recorte.querySelector('canvas'); const reloj = recorte.querySelector('.reloj i'); const c = lienzo.getContext('2d'); const [w, h] = [lienzo.offsetWidth, lienzo.offsetHeight]; const [cx, cy] = [w / 2, h * 0.52];
  [lienzo.width, lienzo.height] = [w, h].map((v) => Math.round(v * nitidez)); const [vx, vy] = giroDe(pelota).map((v) => v * freno);

  return new Promise((listo) => {
    let giro = quieta(); let antes = performance.now(); const inicio = antes; let sono = false; let vive = true;
    const cerrar = (que) => { if (!vive) return; vive = false; abajo.removeEventListener('click', tocar); recorte.classList.add('seVa'); setTimeout(() => recorte.remove(), 240); abajo.classList.add('hecho'); listo(que); };
    const tocar = (e) => { const b = e.target.closest('[data-efecto]'); if (b) { b.classList.add('si'); sonido.lapiz(0.18); cerrar(b.dataset.efecto); } };
    abajo.addEventListener('click', tocar);

    const cuadro = (ahora) => {
      if (!vive) return; const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; const t = ahora - inicio;
      if (t > PEGA) { giro = girar(giro, vx * dt, vy * dt); if (!sono) { sono = true; sonido.enLaPaleta(0.6); } }
      const queda = 1 - Math.max(0, t - PEGA) / tiempo; reloj.style.width = `${Math.max(0, queda) * 100}%`; reloj.classList.toggle('poco', queda < 0.3); if (queda <= 0) { cerrar(null); return; }
      c.setTransform(nitidez, 0, 0, nitidez, 0, 0); c.clearRect(0, 0, w, h);
      for (const atras of [3, 2, 1, 0]) laPaleta(t - atras * 26, atras ? 0.12 : 1);
      const cae = t < PEGA ? (1 - t / PEGA) ** 2 * -3.4 * r : 0; const viene = 1 + 0.22 * suave(Math.min(1, Math.max(0, t - PEGA) / 700));
      c.save(); c.shadowColor = '#000a'; c.shadowBlur = 26 * nitidez; c.shadowOffsetY = 16 * nitidez; c.beginPath(); c.arc(cx, cy + cae, r * viene * 0.96, 0, 7); c.fillStyle = '#cdd6de'; c.fill(); c.restore();
      dibujarPelota(c, cx, cy + cae, r * viene, giro); requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);

    function laPaleta(t, fuerza) {
      const { desde, hasta, abierta, crece } = gesto; let [x, y] = desde; let k = 1; let visible = fuerza;
      if (t < PREPARA) { const q = suave(Math.max(0, t) / PREPARA); x = mezclar(desde[0] * 1.5 + 0.8, desde[0], q); y = mezclar(desde[1] * 0.5, desde[1], q); visible *= Math.min(1, Math.max(0, t) / 180); }
      else if (t < PREPARA + PASA) { const q = (t - PREPARA) / PASA; x = mezclar(desde[0], hasta[0], q); y = mezclar(desde[1], hasta[1], q); k = mezclar(1, crece, q); }
      else { const q = Math.min(1, (t - PREPARA - PASA) / SIGUE); x = hasta[0] + 1.6 * amague * suave(q); y = hasta[1] + 1.1 * -Math.sign(hasta[1]) * suave(q); k = crece; visible *= 1 - q; }
      if (visible <= 0.01) return;
      const alta = r * 4.5 * k; const larga = (alta * paleta.width) / paleta.height;
      c.save(); c.globalAlpha = visible; c.translate(cx + x * r, cy + y * r); c.scale(1, abierta); c.rotate(-1.75); if (fuerza === 1) { c.shadowColor = '#0009'; c.shadowBlur = 24 * nitidez; c.shadowOffsetY = 18 * nitidez; }
      c.drawImage(paleta, -larga * 0.6, -alta * 0.31, larga, alta); c.restore();
    }
  });
}

/** La misma decisión, pero como la ve quien creyó otra cosa del saque: lo anotado y las pistas salen de lo que cree. Si no lo vio, sin pistas. */
export function comoLaCree(decision, cree) {
  const { pelotaQueLlega: real } = decision.situacion; if (cree === real.efecto) return decision;
  const { buena, mala } = PARTIDO_EN_VIVO.condicionDeUso; const pelota = { ...real, efecto: cree, intensidad: cree === 'ninguno' ? 0 : 0.7 };
  const condicionDe = (clave) => { if (!cree) return 'normal'; const a = efectividadDeRecepcion(clave, pelota); return a >= buena ? 'buena' : a <= mala ? 'mala' : 'normal'; };
  return {
    ...decision, situacion: { ...decision.situacion, pelotaQueLlega: pelota },
    elecciones: { ...decision.elecciones, golpes: decision.elecciones.golpes.map((g) => ({ ...g, condicion: condicionDe(g.clave) })) },
  };
}
