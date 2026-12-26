// Leer el saque: se ve de cerca la paleta del rival y la pelota ya girando, sin ninguna flecha. Hay poco tiempo y cuatro respuestas.

import { EFECTOS } from '../textos.js';
import { dibujarPelota, girar, giroDe, quieta } from '../pelota.js';
import { armar } from '../pagina.js';
import * as sonido from '../sonido.js';
import { mezclar, suave } from '../tiempo.js';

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
const PREPARA = 520; const PASA = 260; const SIGUE = 520; // milisegundos
const LUGAR = { pc: { x: 640, y: 318, r: 88 }, celular: { x: 215, y: 372, r: 66 } };

/** Cuánto dura para responder y qué tan rápido se ve girar, según lo que lee el jugador (0 a 100). */
const ayudaDe = (lectura) => ({ tiempo: 2300 + 34 * lectura, freno: 1.15 - 0.0075 * lectura });

/**
 * @param {HTMLElement} escenario donde se pone encima
 * @param {{ vista: string, paleta: HTMLImageElement, efecto: string, opciones: string[], lectura: number, pelota: object, escala: number }} op
 * @returns {Promise<string|null>} lo que creyó ver, o null si se le pasó el tiempo
 */
export function leerElSaque(escenario, { vista, paleta, efecto, opciones, lectura, pelota, escala }) {
  const { x: cx, y: cy, r } = LUGAR[vista]; const { tiempo, freno } = ayudaDe(lectura); const gesto = GESTOS[efecto];
  const amague = Math.random() < 0.5 ? 1 : -1; // después de pegarle, la paleta se va para cualquier lado: es para confundir
  const capa = armar(`<div class="leer"><div class="cerca"></div><canvas></canvas><div class="pregunta"><b>¿Qué le puso?</b><span>Mirá la paleta y cómo gira la pelota</span></div>
    <div class="reloj"><i></i></div><div class="efectos">${opciones.map((o) => `<button data-efecto="${o}"><b>${EFECTOS[o].nombre}</b><span>${EFECTOS[o].texto}</span></button>`).join('')}</div></div>`);
  escenario.append(capa); const lienzo = capa.querySelector('canvas'); const reloj = capa.querySelector('.reloj i'); const c = lienzo.getContext('2d');
  [lienzo.width, lienzo.height] = [escenario.offsetWidth, escenario.offsetHeight].map((v) => Math.round(v * escala));
  const [vx, vy] = giroDe({ ...pelota, efecto }).map((v) => v * freno);

  return new Promise((listo) => {
    let giro = quieta(); let antes = performance.now(); const inicio = antes; let sono = false; let vive = true;
    const cerrar = (que) => { if (!vive) return; vive = false; capa.classList.add('seVa'); setTimeout(() => capa.remove(), 240); listo(que); };
    capa.addEventListener('click', (e) => { const b = e.target.closest('[data-efecto]'); if (b) { b.classList.add('si'); cerrar(b.dataset.efecto); } });

    const cuadro = (ahora) => {
      if (!vive) return; const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; const t = ahora - inicio; const pego = PREPARA + PASA / 2;
      if (t > pego) { giro = girar(giro, vx * dt, vy * dt); if (!sono) { sono = true; sonido.enLaPaleta(0.6); } }
      const queda = 1 - Math.max(0, t - pego) / tiempo; reloj.style.width = `${Math.max(0, queda) * 100}%`; reloj.classList.toggle('poco', queda < 0.3); if (queda <= 0) { cerrar(null); return; }
      c.setTransform(escala, 0, 0, escala, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height);
      for (const atras of [3, 2, 1, 0]) laPaleta(t - atras * 26, atras ? 0.12 : 1);
      const cae = t < pego ? (1 - t / pego) ** 2 * -3.4 * r : 0; const viene = 1 + 0.22 * suave(Math.min(1, Math.max(0, t - pego) / 700));
      c.save(); c.shadowColor = '#000a'; c.shadowBlur = 26 * escala; c.shadowOffsetY = 16 * escala; c.beginPath(); c.arc(cx, cy + cae, r * viene * 0.96, 0, 7); c.fillStyle = '#cdd6de'; c.fill(); c.restore();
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
      c.save(); c.globalAlpha = visible; c.translate(cx + x * r, cy + y * r); c.scale(1, abierta); c.rotate(-1.75); if (fuerza === 1) { c.shadowColor = '#0009'; c.shadowBlur = 24 * escala; c.shadowOffsetY = 18 * escala; }
      c.drawImage(paleta, -larga * 0.6, -alta * 0.31, larga, alta); c.restore();
    }
  });
}
