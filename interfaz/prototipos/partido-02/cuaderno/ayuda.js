// La página de lo que significa cada dibujo: se abre con el "?" y se cierra cuando uno quiere. Usa los mismos dibujos del cuaderno, así nunca quedan distintos.

import { SAQUES_DETALLADOS } from '../../../../data/golpes.js';
import { armar } from '../pagina.js';
import { NOMBRES } from '../textos.js';
import { deCostado, giroDibujado, PISTAS, riesgoDibujado } from './golpes.js';
import { COLORES, cruz, palitos } from './mano.js';
import { marcaDe, persona } from './persona.js';
import { dibujito } from './plano.js';

const SAQUES = {
  cortoAbajo: 'Cae cerca de la red y con corte: cuesta atacarlo.', cortoSinEfecto: 'Igual de corto, pero sin efecto: engaña al que espera corte.', largoRapido: 'Rápido al fondo, para sorprender.',
  lateral: 'A media mesa; la pelota se abre hacia un costado.', penduloCortoCortado: 'Corto, con corte y lateral a la vez.', penduloInverso: 'Lateral para el otro lado.',
  tomahawk: 'Largo, lateral y con topspin.', largoCortado: 'Al fondo y con corte.',
};
/** Cada golpe que no es saque: en qué fase se toma el dibujo y qué hace. */
const GOLPES = [
  ['peloteo', 'ataque', 'Plano fuerte', 'Pegarle plano y rápido.'], ['tercera', 'atacarFuerte', 'Atacar fuerte', 'Salir a definir después del saque.'], ['peloteo', 'remate', 'Remate', 'El golpe más fuerte, a una pelota que quedó alta.'],
  ['peloteo', 'topDePotencia', 'Top de lejos', 'Atacar fuerte desde atrás de la mesa.'], ['peloteo', 'contraataque', 'Contraataque', 'Devolver un ataque atacando.'],
  ['recepcion', 'top', 'Top', 'Levantar y atacar con efecto hacia adelante.'], ['tercera', 'topSeguro', 'Top seguro', 'Un top con menos riesgo.'], ['recepcion', 'flip', 'Flip', 'Atacar una pelota corta, sobre la mesa.'],
  ['recepcion', 'banana', 'Banana', 'Flip de revés que sale con efecto lateral.'], ['peloteo', 'salidaConEfecto', 'Con efecto', 'Sacarla con mucho giro para complicar.'], ['tercera', 'colocar', 'Colocar', 'Buscar el lugar antes que la fuerza.'],
  ['peloteo', 'bloqueo', 'Bloqueo', 'Parar el ataque poniendo la paleta.'], ['peloteo', 'bloqueoActivo', 'Bloqueo activo', 'Bloquear empujando: apura más.'], ['recepcion', 'bloqueoRecepcion', 'Bloqueo (al recibir)', 'Parar un saque largo sin atacarlo.'],
  ['peloteo', 'corte', 'Corte', 'Devolver con la pelota girando para atrás.'], ['peloteo', 'corteAgresivo', 'Corte agresivo', 'Corte rápido y al fondo.'], ['recepcion', 'cortePesado', 'Corte pesado', 'Recibir cargándole mucho corte.'],
  ['recepcion', 'tocarCorto', 'Tocar corto', 'Dejarla cerca de la red para que no ataque.'], ['tercera', 'toqueCorto', 'Toque corto', 'Lo mismo, ya en juego.'], ['recepcion', 'empujarLargo', 'Empujar largo', 'Empujarla al fondo con corte.'],
  ['peloteo', 'globo', 'Globo', 'Alta y larga, para ganar tiempo cuando llegás mal.'],
];

const fila = (dibujo, nombre, dice) => `<div><dt>${dibujo}</dt><dd>${nombre ? `<b>${nombre}</b>` : ''}${dice}</dd></div>`;
const lista = (titulo, filas) => `<h3>${titulo}</h3><dl>${filas.join('')}</dl>`;
const svg = (caja, dentro, ancho = 92, alto = 54) => `<svg viewBox="${caja}" width="${ancho}" height="${alto}" fill="none" stroke-linecap="round" stroke-linejoin="round">${dentro}</svg>`;
const raya = (color, ancho, mas = '') => svg('0 0 90 20', `<path d="M6 12Q45 4 84 11" stroke="${color}" stroke-width="${ancho}" ${mas}/>`, 90, 20);
const circulo = (dentro) => svg('0 0 60 36', `<ellipse cx="30" cy="18" rx="26" ry="14" ${dentro}/>`, 60, 36);
const elCuerpo = (como) => svg('0 0 130 110', persona({ quien: 'usuario', lado: 'usuario' }, { cuerpo: [65, 58], ...como }), 100, 84);
/** Un punto en chiquito de muestra, con dos rayas. */
const punto = (gano) => dibujito({ ganoElUsuario: gano, golpes: [] }).replace('<g></g>', '<g><path d="M110 420L230 110"/><path d="M230 110L90 380"/></g>');

const COMO_LEER = [
  fila(raya(COLORES.verde, 4), null, 'En cada golpe, la línea es el camino de la pelota vista de costado: sale del punto y pica en la mesa. Cuanto más gruesa, más rápida.'),
  fila(raya(COLORES.verde, 2, 'stroke-dasharray="2 6"'), null, 'Cortada en puntitos: es una pelota lenta.'),
  fila(svg('-12 -12 24 24', giroDibujado('topeado', 2.4), 30, 30), null, 'Flecha roja que gira hacia adelante: topspin.'),
  fila(svg('-12 -12 24 24', giroDibujado('cortado', 2.4), 30, 30), null, 'Gira hacia atrás: corte.'),
  fila(svg('-12 -12 24 24', giroDibujado('lateral', 2.4), 30, 30), null, 'De costado: efecto lateral. Sin flecha, casi no trae efecto.'),
];
const marcas = ({ dobles, ellos }) => [
  fila(`<span class="riesgo r2">${riesgoDibujado(2).replace(/^<em[^>]*>|<\/em>$/g, '')}</span>`, 'Riesgo', 'Cuantas más marcas, más fácil es errarlo con la pelota que llega: verde poco, naranja medio, rojo mucho.'),
  fila(PISTAS.mal.dibujo, 'Tachado', 'A esa pelota le queda mal.'), fila(PISTAS.bien.dibujo, 'Tilde', 'Le queda bien.'), fila(PISTAS.espera.dibujo, 'Ojo', `${ellos} ya se lo ${dobles ? 'esperan' : 'espera'}.`),
  fila(svg('0 0 90 14', `<path d="M4 5Q45 14 86 5" stroke="${COLORES.profe}" stroke-width="3.4"/>`, 90, 14), 'Subrayado azul', 'Es lo que te dijo el profe. Podés hacerle caso o no: a veces ve mal.'),
  fila(circulo(`stroke="${COLORES.profe}" stroke-width="3.4"`), 'Lado rodeado en azul', 'El profe te dijo que la mandes ahí.'),
  fila(circulo('fill="#ffd84a" fill-opacity=".42" stroke="#13263a" stroke-width="1.9" stroke-dasharray="6 5"'), 'Lado amarillo', `El hueco: ${dobles ? 'el que la recibe' : ellos} quedó lejos de ese lado.`),
];
/** Quién es cada marca de la mesa. */
function quienEsQuien({ dobles, ellos, delLado }) {
  if (!dobles) return `Vos sos el círculo azul y ${ellos} la cruz roja.`;
  return `Vos sos el círculo azul, ${delLado('usuario')[1].nombre} el círculo fino y ${ellos} las cruces rojas. En la mesa, los otros tres llevan su inicial.`;
}
const enLaMesa = (cancha) => [
  fila(elCuerpo({ pelota: [95, 50], desde: [65, 58], llega: 0 }), 'Llegás cómodo', `La pelota al lado y los pies firmes. ${quienEsQuien(cancha)}`),
  ...(cancha.dobles ? [fila(`<span class="las-marcas">${cancha.jugadores.map(marcaDe).join('')}</span>`, 'El orden', 'Debajo del tanteador, quién pega después de quién. Queda marcado el que tiene la pelota.')] : []),
  fila(elCuerpo({ pelota: [120, 50], desde: [10, 70], llega: 2 }), 'Llegás exigido', 'Brazo estirado, patinada y gotas.'),
  fila(elCuerpo({ presion: 3 }), 'Presión', 'Vueltas naranjas, de una a tres: cuanto más apretado viene en el punto, más fácil que falle o la deje corta.'),
  fila(svg('0 0 30 30', cruz([15, 15], 9, COLORES.tinta, 4), 30, 30), 'Cruz donde pica', 'Esa pelota no entró.'),
  fila(svg('0 0 60 20', [8, 30, 50].map((x) => `<circle cx="${x}" cy="10" r="4" stroke="${COLORES.lapiz}" stroke-width="1.6"/>`).join(''), 60, 20), 'Circulitos en lápiz', 'Dónde te cayeron los saques anteriores.'),
  fila(palitos(7), 'Palitos', 'En "Lo que vi", cuántas veces hizo eso.'),
  fila(`<span>${punto(true)} ${punto(false)}</span>`, 'Punto en chiquito', 'Verde si lo ganaste, rojo si lo perdiste.'),
];

/** Las marcas que se ven al elegir: todas en el detalle táctico, solo las del profe en el intermedio y ninguna en el simple. */
const alElegir = (cancha, detalle) => (detalle === 'simple' ? [] : detalle === 'intermedio' ? marcas(cancha).slice(4, 6) : marcas(cancha));

/** La abre encima del cuaderno. `alCerrar` avisa cuando la cierra el jugador; devuelve cómo sacarla. */
export function abrirAyuda(escenario, cancha, detalle, alCerrar) {
  const pagina = armar(`<div class="ayuda"><header><h2>Qué es cada dibujo</h2><button>Cerrar</button></header>
    ${lista('Cómo se lee un golpe', COMO_LEER)}
    ${lista('Saques', Object.entries(SAQUES).map(([clave, dice]) => fila(deCostado('saque', clave), NOMBRES[clave] ?? SAQUES_DETALLADOS[clave].nombre, dice)))}
    ${lista('Golpes', GOLPES.map(([fase, clave, nombre, dice]) => fila(deCostado(fase, clave), nombre, dice)))}
    ${alElegir(cancha, detalle).length ? lista('Marcas al elegir', alElegir(cancha, detalle)) : ''}
    ${lista('En la mesa', enLaMesa(cancha))}</div>`);
  const sacar = () => { pagina.remove(); alCerrar(); };
  pagina.querySelector('header button').addEventListener('click', sacar); escenario.append(pagina); return sacar;
}
