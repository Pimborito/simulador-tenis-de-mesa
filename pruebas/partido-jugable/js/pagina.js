// Lo que comparten las dos vistas para armar la página: el escenario de medida fija que se agranda o achica entero, y unos atajos.

export const MEDIDAS = { pc: [1280, 720], celular: [430, 800] };
export const queVista = () => (innerWidth / innerHeight > 0.95 ? 'pc' : 'celular');

/** Un elemento desde su HTML. */
export function armar(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

/** Pone el escenario en la página y lo mantiene del tamaño de la ventana. Devuelve cómo sacarlo y cuánto se agranda. */
export function montar(escenario, vista) {
  const [w, h] = MEDIDAS[vista]; escenario.classList.add('escenario', vista); Object.assign(escenario.style, { width: `${w}px`, height: `${h}px` });
  const escala = () => Math.min(innerWidth / w, innerHeight / h);
  const acomodar = () => { const k = escala(); escenario.style.transform = `translate(${(innerWidth - w * k) / 2}px, ${(innerHeight - h * k) / 2}px) scale(${k})`; };
  acomodar(); addEventListener('resize', acomodar); document.body.append(escenario);
  return { escala, sacar() { removeEventListener('resize', acomodar); escenario.remove(); } };
}

/** Una foto lista para dibujar. */
export async function foto(nombre) { const i = new Image(); i.src = `imagenes/${nombre}.webp`; await i.decode(); return i; }

/** Espera el toque en alguno de los botones que llevan `data-${que}` y devuelve su valor. */
export const alTocar = (caja, que) => new Promise((si) => {
  const oir = (e) => { const b = e.target.closest(`[data-${que}]`); if (!b) return; caja.removeEventListener('click', oir); si(b.dataset[que]); };
  caja.addEventListener('click', oir);
});

/** Un error que en realidad es una pelota a la que no se llegó: el golpe fallado no se muestra. */
export const noLlega = (punto, i) => punto?.motivo === 'ganador' && i >= punto.golpes.length - 1;

/** El botón que cambia la lectura en medio del partido, para comparar qué se ve con cada una. */
export function botonDeLectura(lectura, alCambiar) {
  const boton = armar('<button class="lectura">Lectura: <b></b></button>'); const pintar = () => { boton.querySelector('b').textContent = lectura.nombre; }; pintar();
  boton.addEventListener('click', (e) => { e.stopPropagation(); lectura.pasar(); pintar(); alCambiar(); }); return boton;
}
