// Prueba de la pantalla principal, con vidas de ejemplo: todavía no guarda ni carga nada. `?vacia` muestra la primera vez que se abre el juego y `?mesa=club` o `?mesa=torneo`, las otras dos mesas. `?nuevo` cambia la tercera vida por una en un club que no es del catálogo.
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { apoyarEn, vista } from './geometria.js';
import { armarDobladas, doblada } from './camisetas.js';
import { LUGARES } from './medidas.js';
import { mover } from './movimiento/movimiento.js';
import { selector } from './prueba/selector.js';

const VIDAS = [
  { clubId: 'river', club: 'Atlético Ribera', nombre: 'Maximiliano Echeverría', etapa: 'Entrenador', edad: 58, anio: 2069, semana: 41 },
  { clubId: 'nikkei', club: 'Nexo Tenis de Mesa', nombre: 'Nico Ferreyra', etapa: 'Jugador', edad: 16, anio: 2031, semana: 12, ultima: true },
  { clubId: 'astros', club: 'Horizonte', nombre: 'Sol Benítez', etapa: 'Jugadora', edad: 24, anio: 2042, semana: 3 },
];
const MEDIDAS = { pc: [260, 337], celular: [560, 188] }; // el tamaño con que se dibuja el carnet; las mismas de portada.css
const NUEVO = { clubId: 'club-31', club: 'Cometa del Sur', identidad: { escudo: { forma: 'clasico', fondo: 'banda', dibujo: 'estrella', iniciales: null, colores: ['petroleo', 'naranja', 'marfil'] }, camiseta: { patron: 'uve', colores: ['petroleo', 'naranja', 'marfil'] } } };
const pedido = new URLSearchParams(location.search), vacia = pedido.has('vacia'), mesa = pedido.get('mesa') ?? 'comedor';
if (pedido.has('nuevo')) Object.assign(VIDAS[2], NUEVO);
const escena = document.querySelector('#escena');

const carnet = (v) => `<button class="vida${v.ultima ? ' ultima' : ''}"><span class="club">${escudoDe(v.clubId, v.club, v.identidad)}<span>${limpio(v.club)}</span></span><span class="quien"><b>${limpio(v.nombre)}</b><span>${v.etapa}, ${v.edad} años</span></span><span class="cuando">Semana ${v.semana} de ${v.anio}</span></button>`;
const enBlanco = '<button class="vida nueva"><span class="quien"><i>+</i><b>Vida nueva</b></span></button>';

const ultima = VIDAS.find((v) => v.ultima);
escena.dataset.mesa = mesa;
escena.innerHTML = `<div class="mundo"><div class="foto"></div><div class="ambiente"></div><canvas class="pelotas"></canvas>${vacia ? enBlanco.repeat(3) : VIDAS.map(doblada).join('') + VIDAS.map(carnet).join('')}</div>
  <div class="titulo"><h1><span>Una Vida</span> <span>de Mesa</span></h1><p>De la mesa chica a la mesa grande</p></div>
  <div class="acciones"><button class="oro">${vacia ? 'Empezar' : `Continuar<small>${limpio(ultima.nombre)}</small>`}</button><button class="chico">Ajustes</button></div>`;

const acomodarElAmbiente = mover(escena, mesa);
function acomodar() {
  escena.querySelectorAll('.vida').forEach((v, i) => apoyarEn(v, ...MEDIDAS[vista()], LUGARES[vista()][v.classList.contains('nueva') ? 'blanco' : 'vida'][i], escena));
  if (!vacia) armarDobladas(escena, VIDAS);
  acomodarElAmbiente();
}
acomodar(); addEventListener('resize', acomodar);
selector(vacia ? 'vacia' : mesa);
