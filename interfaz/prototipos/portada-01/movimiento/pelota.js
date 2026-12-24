// Las pelotitas: se dibujan en un lienzo sobre la foto, con la perspectiva de la mesa y su sombra.
import { proyectar } from '../geometria.js';

export function lienzo(canvas, escena) {
  const c = canvas.getContext('2d');
  return {
    ajustar() { const d = Math.min(2, devicePixelRatio); canvas.width = escena.clientWidth * d; canvas.height = escena.clientHeight * d; },
    limpiar() { c.clearRect(0, 0, canvas.width, canvas.height); },
    /** Borra lo dibujado que queda detrás de `silueta`, una imagen del tamaño de la foto. */
    tapar(silueta) { c.globalCompositeOperation = 'destination-out'; c.drawImage(silueta, 0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'; },
    /** Una pelota de radio `r` en (x, y), con el centro a `z` de la mesa. `giro`: cuánto rodó hacia la derecha, en radianes. `piso`: si abajo hay mesa donde dé la sombra. */
    pelota(imagen, x, y, z, r, giro, piso = true) {
      const W = canvas.width, H = canvas.height;
      if (piso) {
        const s = proyectar(x + (z - r) * .25, y, 0), alto = Math.max(0, z - r), a = r * (1.15 + alto * .5) * s.escala * W, q = c.createRadialGradient(0, 0, 0, 0, 0, a);
        q.addColorStop(0, `rgba(20, 10, 5, ${.55 / (1 + alto * 1.6)})`); q.addColorStop(1, 'rgba(20, 10, 5, 0)');
        c.save(); c.translate(s.x * W, s.y * H); c.scale(1, .5); c.fillStyle = q; c.fillRect(-a, -a, 2 * a, 2 * a); c.restore();
      }
      const p = proyectar(x, y, z), lado = r * p.escala * W * LADO; const cuadro = ((Math.round(giro / (2 * Math.PI) * CUADROS) % CUADROS) + CUADROS) % CUADROS, corte = imagen.naturalWidth / POR_FILA;
      if (corte) c.drawImage(imagen, (cuadro % POR_FILA) * corte, Math.floor(cuadro / POR_FILA) * corte, corte, corte, p.x * W - lado / 2, p.y * H - lado / 2, lado, lado);
    },
  };
}
const CUADROS = 72, POR_FILA = 12; // la lámina de la pelota: una vuelta entera
const LADO = 2.46; // el ancho de un cuadro, en radios de la pelota

export function imagenDe(nombre) { const i = new Image(); i.src = new URL(`../imagenes/${nombre}.webp`, import.meta.url); return i; }

/** Llama a `dibujar(segundos)` en cada cuadro hasta que devuelva `false` o se deje la pantalla (`senal`). */
export function animar(dibujar, senal) {
  let inicio;
  const cuadro = (t) => { if (senal.aborted) return; inicio ??= t; if (dibujar((t - inicio) / 1000) !== false) requestAnimationFrame(cuadro); };
  requestAnimationFrame(cuadro);
}
