// Lo que comparten las dos vistas para armar la página: el escenario de medida fija que se agranda o achica entero, y unos atajos.

export const MEDIDAS = { pc: [1280, 720], celular: [430, 800] };
export const queVista = () => (innerWidth / innerHeight > 0.95 ? 'pc' : 'celular');

/** Un elemento desde su HTML. */
export function armar(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

/** Pone el escenario en la página y lo mantiene del tamaño de la ventana. Devuelve cómo sacarlo y cuánto se agranda. */
export function montar(caja, escenario, vista) {
  const [w, h] = MEDIDAS[vista]; escenario.classList.add('escenario', vista); Object.assign(escenario.style, { width: `${w}px`, height: `${h}px` });
  const escala = () => Math.min(innerWidth / w, innerHeight / h);
  const acomodar = () => { const k = escala(); escenario.style.transform = `translate(${(innerWidth - w * k) / 2}px, ${(innerHeight - h * k) / 2}px) scale(${k})`; };
  acomodar(); addEventListener('resize', acomodar); caja.append(escenario);
  return { escala, sacar() { removeEventListener('resize', acomodar); escenario.remove(); } };
}

/** Espera el toque en alguno de los botones que llevan `data-${que}` y devuelve su valor. */
export const alTocar = (caja, que) => new Promise((si) => {
  const oir = (e) => { const b = e.target.closest(`[data-${que}]`); if (!b) return; caja.removeEventListener('click', oir); si(b.dataset[que]); };
  caja.addEventListener('click', oir);
});

/** El botón que abre la página con lo que significa cada dibujo. */
export function botonDeAyuda(alAbrir) {
  const boton = armar('<button class="que-es" aria-label="Qué significa cada dibujo">?</button>');
  boton.addEventListener('click', (e) => { e.stopPropagation(); alAbrir(); }); return boton;
}
