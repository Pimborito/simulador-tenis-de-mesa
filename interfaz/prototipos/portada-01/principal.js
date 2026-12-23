// Captura quieta de la pantalla principal, con vidas de ejemplo: todavía no guarda ni carga nada. `?vacia` muestra la primera vez que se abre el juego y `?mesa=club` o `?mesa=torneo`, las otras dos mesas.
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { CAMISETAS, LUGARES } from './medidas.js';

const VIDAS = [
  { clubId: 'river', club: 'Atlético Ribera', nombre: 'Maximiliano Echeverría', etapa: 'Entrenador', edad: 58, anio: 2069, semana: 41 },
  { clubId: 'nikkei', club: 'Nexo Tenis de Mesa', nombre: 'Nico Ferreyra', etapa: 'Jugador', edad: 16, anio: 2031, semana: 12, ultima: true },
  { clubId: 'astros', club: 'Horizonte', nombre: 'Sol Benítez', etapa: 'Jugadora', edad: 24, anio: 2042, semana: 3 },
];
const pedido = new URLSearchParams(location.search), vacia = pedido.has('vacia'), mesa = pedido.get('mesa') ?? 'comedor';
const escena = document.querySelector('#escena');

const carnet = (v) => `<button class="vida${v.ultima ? ' ultima' : ''}"><span class="club">${escudoDe(v.clubId, v.club)}<span>${limpio(v.club)}</span></span><span class="quien"><b>${limpio(v.nombre)}</b><span>${v.etapa}, ${v.edad} años</span></span><span class="cuando">Semana ${v.semana} de ${v.anio}</span></button>`;
const doblada = (v, i) => { const [x, y, x2, y2] = CAMISETAS[i]; return `<img class="doblada" style="--x:${x};--y:${y};--w:${x2 - x};--h:${y2 - y}" src="imagenes/camisetas/${v.clubId}-${i + 1}.webp" alt="" loading="lazy">`; };
const enBlanco = '<button class="vida nueva"><span class="quien"><i>+</i><b>Vida nueva</b></span></button>';

/** La matriz que lleva un rectángulo de `w` × `h` a cuatro puntos: arriba a la izquierda, arriba a la derecha, abajo a la izquierda y abajo a la derecha. */
function apoyar(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x3, dx2 = x2 - x3, sx = x0 - x1 + x3 - x2, dy1 = y1 - y3, dy2 = y2 - y3, sy = y0 - y1 + y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x2 - x0 + k * x2) / h, (y2 - y0 + k * y2) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
}
const MEDIDAS = { pc: [260, 337], celular: [560, 188] }; // el tamaño con que se dibuja el carnet; las mismas de portada.css
function acomodar() {
  const { width: W, height: H } = escena.getBoundingClientRect(), cual = innerWidth > innerHeight ? 'pc' : 'celular';
  escena.querySelectorAll('.vida').forEach((v, i) => { v.style.transform = apoyar(...MEDIDAS[cual], LUGARES[cual][v.classList.contains('nueva') ? 'blanco' : 'vida'][i].map(([x, y]) => [x * W, y * H])); });
}

const ultima = VIDAS.find((v) => v.ultima);
escena.dataset.mesa = mesa;
escena.innerHTML = `<div class="titulo"><h1><span>Una Vida</span> <span>de Mesa</span></h1><p>De la mesa chica a la mesa grande</p></div>
  ${vacia ? enBlanco.repeat(3) : VIDAS.map(doblada).join('') + VIDAS.map(carnet).join('')}
  <div class="acciones"><button class="oro">${vacia ? 'Empezar' : `Continuar<small>${limpio(ultima.nombre)}</small>`}</button><button class="chico">Ajustes</button></div>`;
acomodar(); addEventListener('resize', acomodar);
