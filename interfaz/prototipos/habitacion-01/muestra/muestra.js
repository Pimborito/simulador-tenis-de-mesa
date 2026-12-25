// Muestra del movimiento de la pieza: los bordes que laten, el jugador y la ventana. No es una pantalla del juego: cuando Román la apruebe, pasa a la habitación y esta carpeta se borra.
const { ancho, alto, capas, contornos } = await (await fetch('datos.json')).json();
const PENDIENTES = ['laptop', 'celular']; // de ejemplo
const pieza = document.querySelector('#pieza'); const OBJETOS = ['placard', 'lata', 'laptop', 'cuaderno', 'album'];

const foto = (n, clase = '') => { const [x, y, w, h] = capas[n].map((v) => `${v * 100}%`); return `<img class="${clase}" src="${n}.webp" alt="" style="left:${x};top:${y};width:${w};height:${h}">`; };
/** El borde de un objeto: la línea y, en lo pendiente, su resplandor. Cada uno es un dibujo aparte que solo cambia de transparencia: así el celular no lo vuelve a dibujar. */
const trazo = (n, i, clase) => `<svg class="${clase} ${PENDIENTES.includes(n) ? 'pendiente' : ''}" viewBox="0 0 ${ancho} ${alto}" style="--i:${i}">${contornos[n].map((d) => `<path d="${d}"/>`).join('')}</svg>`;
const borde = (n, i) => `${PENDIENTES.includes(n) ? trazo(n, i, 'halo') : ''}${trazo(n, i, 'linea')}`;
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

addEventListener('click', ({ target }) => {
  const { toca } = target.dataset; if (!toca) return;
  const o = document.querySelector(`.objeto[data-cual=${toca}]`); o.classList.remove('tocado'); void o.offsetWidth; o.classList.add('tocado');
});
addEventListener('animationend', ({ target, animationName }) => { if (animationName === 'salto') target.classList.remove('tocado'); });
