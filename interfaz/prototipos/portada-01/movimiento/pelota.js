// Las pelotitas: se dibujan en un lienzo sobre la foto, con la perspectiva de la mesa y su sombra.
import { proyectar } from '../geometria.js';

export function lienzo(canvas, escena) {
  const c = canvas.getContext('2d');
  return {
    ajustar() { const d = Math.min(2, devicePixelRatio); canvas.width = escena.clientWidth * d; canvas.height = escena.clientHeight * d; },
    limpiar() { c.clearRect(0, 0, canvas.width, canvas.height); },
    /** Borra lo dibujado que queda detrás de `silueta`, una imagen del tamaño de la foto. */
    tapar(silueta) { c.globalCompositeOperation = 'destination-out'; c.drawImage(silueta, 0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'; },
    /** Una pelota de radio `r` en (x, y), con el centro a `z` de la mesa. `piso`: si abajo hay mesa donde dé la sombra. */
    pelota(imagen, x, y, z, r, piso = true) {
      const W = canvas.width, H = canvas.height;
      if (piso) {
        const s = proyectar(x + (z - r) * .25, y, 0), alto = Math.max(0, z - r), a = r * (1.15 + alto * .5) * s.escala * W, q = c.createRadialGradient(0, 0, 0, 0, 0, a);
        q.addColorStop(0, `rgba(20, 10, 5, ${.55 / (1 + alto * 1.6)})`); q.addColorStop(1, 'rgba(20, 10, 5, 0)');
        c.save(); c.translate(s.x * W, s.y * H); c.scale(1, .5); c.fillStyle = q; c.fillRect(-a, -a, 2 * a, 2 * a); c.restore();
      }
      const p = proyectar(x, y, z), lado = r * p.escala * W * LADO; c.drawImage(imagen, p.x * W - lado / 2, p.y * H - lado / 2, lado, lado);
    },
  };
}
const LADO = 2.7; // la imagen es un poco más grande que la pelota

export function imagenDe(nombre) { const i = new Image(); i.src = `imagenes/${nombre}.webp`; return i; }

/** Llama a `dibujar(segundos)` en cada cuadro hasta que devuelva `false`. */
export function animar(dibujar) {
  let inicio;
  const cuadro = (t) => { inicio ??= t; if (dibujar((t - inicio) / 1000) !== false) requestAnimationFrame(cuadro); };
  requestAnimationFrame(cuadro);
}
