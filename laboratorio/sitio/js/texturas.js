// Texturas dibujadas por codigo: tela, goma, madera, piso y carteles.
import * as THREE from 'three';
const lienzo = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};
const tex = (c, rx = 1, ry = 1, color = true) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let s = 7;
const az = () => (s = (s * 16807) % 2147483647) / 2147483647;

export const tejido = () =>
  tex(
    lienzo(64, 64, (g, w) => {
      g.fillStyle = '#888';
      g.fillRect(0, 0, w, w);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          g.fillStyle = (x + y) % 2 ? '#b5b5b5' : '#5a5a5a';
          g.beginPath();
          g.ellipse(x * 8 + 4, y * 8 + 4, 2.6, 3.6, 0, 0, 7);
          g.fill();
        }
    }),
    70,
    70,
    false,
  );
export const ruido = (n, a, b, rx, ry, color) =>
  tex(
    lienzo(n, n, (g) => {
      const d = g.createImageData(n, n);
      for (let i = 0; i < n * n; i++) {
        const v = a + (b - a) * az();
        d.data.set([v, v, v, 255], i * 4);
      }
      g.putImageData(d, 0, 0);
    }),
    rx,
    ry,
    color,
  );
export const madera = () =>
  tex(
    lienzo(128, 512, (g, w, h) => {
      g.fillStyle = '#c99a62';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 130; i++) {
        g.strokeStyle = `rgba(${90 + az() * 60},${50 + az() * 40},20,${az() * 0.35})`;
        g.lineWidth = 0.5 + az() * 1.6;
        const x = az() * w;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + az() * 8 - 4, h / 3, x + az() * 8 - 4, h * 0.66, x + az() * 6 - 3, h);
        g.stroke();
      }
    }),
  );
export const cartel = (fondo, tinta, texto, sub) =>
  tex(
    lienzo(1024, 400, (g, w, h) => {
      g.fillStyle = fondo;
      g.fillRect(0, 0, w, h);
      g.fillStyle = tinta;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 116px Archivo, Arial, sans-serif';
      g.fillText(texto, w / 2, h / 2 - (sub ? 22 : 0), w * 0.9);
      if (sub) {
        g.font = '500 44px Archivo, Arial, sans-serif';
        g.fillText(sub, w / 2, h / 2 + 76, w * 0.9);
      }
    }),
  );
export const luzSuave = () =>
  tex(
    lienzo(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,255,255,.35)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }),
  );
