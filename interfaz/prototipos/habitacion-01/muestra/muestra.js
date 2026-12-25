// Muestra para elegir el movimiento de la pieza: tres formas de animar los bordes, el jugador y la ventana. No es una pantalla del juego: cuando Román elija, lo elegido pasa a la habitación y esta carpeta se borra.
const { ancho, alto, capas, contornos } = await (await fetch('datos.json')).json();
const PENDIENTES = ['laptop', 'celular']; // de ejemplo
const NOTAS = {
  recorrido: 'Una luz da vueltas por el borde dorado. A los blancos les pasa un brillo, de a uno.',
  latido: 'El dorado late con un resplandor. Los blancos suben y bajan apenas.',
  aparecen: 'Los blancos se dibujan solos, uno tras otro, y se van. El dorado queda siempre.',
};
const pieza = document.querySelector('#pieza'); const OBJETOS = ['placard', 'lata', 'laptop', 'cuaderno', 'album'];

const foto = (n, clase = '') => { const [x, y, w, h] = capas[n].map((v) => `${v * 100}%`); return `<img class="${clase}" src="${n}.webp" alt="" style="left:${x};top:${y};width:${w};height:${h}">`; };
const borde = (n, i) => `<svg class="borde ${PENDIENTES.includes(n) ? 'pendiente' : ''}" viewBox="0 0 ${ancho} ${alto}" style="--i:${i}">${contornos[n].map((d) => `<path class="halo ancho" d="${d}"/><path class="halo" d="${d}"/><path class="linea" pathLength="1" d="${d}"/><path class="luz cola" pathLength="1" d="${d}"/><path class="luz" pathLength="1" d="${d}"/>`).join('')}</svg>`;
const centro = (n) => { const [x, y, w, h] = capas[`obj-${n}`]; return `${(x + w / 2) * 100}% ${(y + h) * 100}%`; };
const objeto = (n, i) => `<div class="objeto ${n}" data-cual="${n}" style="transform-origin:${centro(n)}">${foto(`obj-${n}`, 'recorte')}${borde(n, i)}</div>`;
/** Dónde se toca cada cosa. Del placard, solo las puertas; todo el techo abre la lata. */
const zona = (n, [x, y, w, h]) => `<button class="zona" data-toca="${n}" aria-label="${n}" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%"></button>`;
const holgura = (n, m = 0.012) => { const [x, y, w, h] = capas[`obj-${n}`]; return [x - m, y - m / 2, w + 2 * m, h + m]; };
const [px, py, pw, ph] = capas['obj-placard']; const techo = 0.41;

pieza.innerHTML = `<img src="cuarto.webp" alt=""><div class="cielo"><i></i><i></i><i></i></div><div class="sol"></div><div class="polvo">${Array.from({ length: 12 }, (_, i) => `<i style="--i:${i};left:${50 + (i * 37) % 44}%;top:${34 + (i * 23) % 30}%"></i>`).join('')}</div>
  ${OBJETOS.map(objeto).join('')}
  <div class="cabeza">${foto('pelo-atras')}</div><div class="cuerpo">${foto('cuerpo')}</div><div class="cabeza">${foto('cabeza')}${foto('cerrados', 'cerrados')}${foto('pelo-adelante')}</div>
  <div class="objeto celular cuerpo" data-cual="celular" style="transform-origin:58.6% 85%">${borde('celular', 5)}</div>
  ${zona('placard', [px, techo, pw, py + ph - techo])}${zona('lata', [px, 0.32, pw, techo - 0.32])}${['laptop', 'cuaderno', 'album'].map((n) => zona(n, holgura(n))).join('')}${zona('celular', [0.5, 0.8, 0.18, 0.09])}`;

const elegir = (forma) => { document.body.dataset.forma = forma; document.querySelector('#nota').textContent = NOTAS[forma]; for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.forma === forma); };
addEventListener('click', ({ target }) => {
  const { forma, toca } = target.dataset; if (forma) elegir(forma); if (!toca) return;
  const o = document.querySelector(`.objeto[data-cual=${toca}]`); o.classList.remove('tocado'); void o.offsetWidth; o.classList.add('tocado');
});
addEventListener('animationend', ({ target, animationName }) => { if (animationName === 'salto') target.classList.remove('tocado'); });
elegir(new URLSearchParams(location.search).get('forma') ?? 'recorrido');
