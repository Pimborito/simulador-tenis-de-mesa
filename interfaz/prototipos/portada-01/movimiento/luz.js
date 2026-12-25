// La luz de la ventana con la sombra de unas hojas que se mecen. Se arma en un lienzo chico (es una sombra blanda) porque recortar la ventana con estilos en cada cuadro trababa el celular.
import { imagenDe } from './pelota.js';

const ANCHO = 450, ALTO = 350; // la mitad de lo que mide en movimiento.css
const SOBRA = 1.28; // las hojas son más grandes que la ventana, para que al mecerse no se vea el borde
const VAIVEN = 7; // segundos de una punta a la otra
const PASO = 1 / 30; // cada cuánto se vuelve a dibujar
// Por dónde pasan las hojas: momento, corrimiento (en partes del tamaño) y giro en grados.
const CAMINO = [[0, -.024, -.01, -1.4], [.35, .006, .008, .3], [.6, -.006, 0, -.4], [1, .024, .012, 1.6]];

const suave = (u) => u * u * (3 - 2 * u);
function lugarDeLasHojas(t) {
  const q = t % (2 * VAIVEN) / VAIVEN, p = q > 1 ? 2 - q : q, i = Math.max(1, CAMINO.findIndex(([m]) => p <= m)), [a, b] = [CAMINO[i - 1], CAMINO[i]], u = suave((p - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * u);
}

/** @param {HTMLCanvasElement[]} lienzos las luces de la escena: todas muestran lo mismo */
export function crearLuz(lienzos, quieto, senal) {
  const hojas = imagenDe('hojas'), ventana = imagenDe('ventana'), pinceles = lienzos.map((l) => { l.width = ANCHO; l.height = ALTO; return l.getContext('2d'); });
  function dibujar(t) {
    const [x, y, grados] = lugarDeLasHojas(t), w = ANCHO * SOBRA, h = ALTO * SOBRA, escala = Math.max(w / hojas.naturalWidth, h / hojas.naturalHeight), [iw, ih] = [hojas.naturalWidth * escala, hojas.naturalHeight * escala];
    pinceles.forEach((c, i) => {
      if (!lienzos[i].offsetWidth) return; // en el celular la pared no se ve
      c.globalCompositeOperation = 'copy'; c.setTransform(1, 0, 0, 1, ANCHO / 2 + x * w, ALTO / 2 + y * h); c.rotate(grados * Math.PI / 180); c.drawImage(hojas, -iw / 2, -ih / 2, iw, ih);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(ventana, 0, 0, ANCHO, ALTO);
    });
  }
  Promise.all([hojas.decode(), ventana.decode()]).then(() => {
    dibujar(0); if (quieto) return; let inicio, ultimo = 0;
    const cuadro = (ms) => { if (senal.aborted) return; inicio ??= ms; const t = (ms - inicio) / 1000; if (t - ultimo >= PASO * .9) { ultimo = t; dibujar(t); } requestAnimationFrame(cuadro); };
    requestAnimationFrame(cuadro);
  }).catch(() => {}); // sin la foto de la luz, la mesa se ve igual
}
