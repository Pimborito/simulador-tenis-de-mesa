// Una hoja que gira sobre los anillos. Está cortada en tiras paradas, una colgada de la otra: cada una dobla un poco más que la anterior y así la hoja se curva.
// Cada cara se repite en cada tira, así que lo que se le pasa tiene que ser liviano (ver `aliviar`). El giro son animaciones del navegador, que mueve la placa de video.

const CURVA = 74; // cuánto se dobla de punta a punta en el momento de más curva, en grados
const POSES = 28; // en cuántos momentos se calcula el giro; entre uno y otro interpola el navegador

/** Cuánto gira cada tira respecto de la anterior y cuán de canto queda, con la hoja a mitad de camino `p`: 0, a la derecha; 1, a la izquierda. */
function pose(p, tiras) {
  const dobla = CURVA * Math.sin(2 * Math.PI * p) * (p < 0.5 ? 1 : 0.8); // al levantarla, la punta va adelante; al caer, se atrasa por el aire
  const recta = (n) => Math.min(180, Math.max(0, n)); const angulos = [recta(180 * p - dobla * 0.5)];
  for (let i = 1; i < tiras; i++) angulos.push(recta(angulos[i - 1] + dobla / (tiras - 1)));
  return angulos.map((a, i) => ({ giro: `rotateY(${-(i ? a - angulos[i - 1] : a)}deg)`, canto: Math.sin(a * Math.PI / 180) }));
}
const SOMBRAS = [0.34, 0.46]; // de canto recibe menos luz; el dorso, que mira para abajo, está más oscuro

/** Lo que se copia en cada tira: cada dibujo de líneas pasa a ser una sola imagen, en vez de decenas de piezas. */
export function aliviar(html) {
  const caja = document.createElement('div'); caja.innerHTML = html;
  for (const svg of caja.querySelectorAll('svg[viewBox]')) {
    if (svg.outerHTML.includes('currentColor') || !svg.hasAttribute('width') && !svg.closest('.franjas, .casilla, .turno')) continue; // los que toman su color de la página quedan como están
    const suelto = svg.cloneNode(true); suelto.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const imagen = document.createElement('img'); imagen.alt = ''; imagen.decoding = 'sync'; imagen.className = svg.getAttribute('class') ?? ''; imagen.src = `data:image/svg+xml,${encodeURIComponent(suelto.outerHTML)}`; svg.replaceWith(imagen);
  }
  return caja.innerHTML;
}

/**
 * @param {{ frente: string, dorso: string, tiras?: number }} caras el HTML de cada cara, del tamaño de la hoja entera
 * @returns {{ pieza: HTMLElement, poner: (p: number) => void, girar: (op: { dura: number, hasta?: number, curva: (t: number) => number }) => Promise<void> }}
 */
export function hojaQueGira({ frente, dorso, tiras: cuantas = 14 }) {
  const pieza = document.createElement('div'); pieza.className = 'hoja-que-gira'; pieza.setAttribute('aria-hidden', 'true'); pieza.style.setProperty('--tiras', cuantas);
  const tiras = []; let donde = pieza;
  for (let i = 0; i < cuantas; i++) {
    const t = document.createElement('div'); t.className = 'tira'; t.style.setProperty('--i', i);
    t.innerHTML = `<div class="cara"><div class="entera">${frente}</div><i></i></div><div class="cara dorso"><div class="entera">${dorso}</div><i></i></div>`;
    donde.append(t); tiras.push(t); donde = t;
  }
  const sombras = tiras.map((t) => t.querySelectorAll(':scope > .cara > i'));

  function poner(p) { pose(p, cuantas).forEach(({ giro, canto }, i) => { tiras[i].style.transform = giro; SOMBRAS.forEach((s, k) => { sombras[i][k].style.opacity = s * canto; }); }); }
  /** La gira desde la derecha hasta `hasta`. */
  async function girar({ dura, hasta = 1, curva }) {
    const poses = Array.from({ length: POSES + 1 }, (_, n) => pose(curva(n / POSES) * hasta, cuantas)); const op = { duration: dura, fill: 'forwards' };
    const todas = tiras.flatMap((t, i) => [t.animate(poses.map((x) => ({ transform: x[i].giro })), op), ...SOMBRAS.map((s, k) => sombras[i][k].animate(poses.map((x) => ({ opacity: s * x[i].canto })), op))]);
    await Promise.all(todas.map((a) => a.finished));
  }
  poner(0);
  return { pieza, poner, girar };
}
