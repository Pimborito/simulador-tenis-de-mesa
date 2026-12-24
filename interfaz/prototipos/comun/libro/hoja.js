// Una hoja que gira sobre los anillos. Está cortada en tiras paradas, una colgada de la otra: cada una dobla un poco más que la anterior y así la hoja se curva.

const TIRAS = 14;
const CURVA = 74; // cuánto se dobla de punta a punta en el momento de más curva, en grados
const VACIA = { frente: '', dorso: '' };

/**
 * @param {{ frente: string, dorso: string }} caras el HTML de cada cara, del tamaño de la hoja entera
 * @returns {{ pieza: HTMLElement, poner: (p: number) => void }} `poner` la deja a mitad de camino: 0, a la derecha; 1, a la izquierda
 */
export function hojaQueGira({ frente, dorso } = VACIA) {
  const pieza = document.createElement('div'); pieza.className = 'hoja-que-gira'; pieza.setAttribute('aria-hidden', 'true');
  const tiras = []; let donde = pieza;
  for (let i = 0; i < TIRAS; i++) {
    const t = document.createElement('div'); t.className = 'tira'; t.style.setProperty('--i', i);
    t.innerHTML = `<div class="cara"><div class="entera">${frente}</div><i></i></div><div class="cara dorso"><div class="entera">${dorso}</div><i></i></div>`;
    donde.append(t); tiras.push(t); donde = t;
  }
  pieza.style.setProperty('--tiras', TIRAS);
  const sombras = tiras.map((t) => t.querySelectorAll(':scope > .cara > i'));

  function poner(p) {
    const dobla = CURVA * Math.sin(2 * Math.PI * p) * (p < 0.5 ? 1 : 0.8); // al levantarla, la punta va adelante; al caer, se atrasa por el aire
    const base = Math.min(180, Math.max(0, 180 * p - dobla * 0.5)); let angulo = base;
    tiras.forEach((t, i) => {
      if (i) angulo = Math.min(180, Math.max(0, angulo + dobla / (TIRAS - 1)));
      const suyo = i ? angulo - t.dataset.previo : angulo; t.style.transform = `rotateY(${-suyo}deg)`; if (tiras[i + 1]) tiras[i + 1].dataset.previo = angulo;
      const canto = Math.sin(angulo * Math.PI / 180); // de canto recibe menos luz; el dorso, que mira para abajo, está más oscuro
      sombras[i][0].style.opacity = 0.34 * canto; sombras[i][1].style.opacity = 0.46 * canto;
    });
  }
  poner(0);
  return { pieza, poner };
}
