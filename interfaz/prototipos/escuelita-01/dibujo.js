// El dibujo del patio: junta en un lienzo las piezas de la escuelita, le escribe el nombre en el cartel y para ahí al entrenador. Hay una vista parada (celular) y una apaisada (PC).

import { bajarFotos } from '../comun/pantalla/fotos.js';
import { sentada } from '../comun/persona/persona.js';
import { MEDIDAS } from './medidas.js';
import { piezasDe } from './piezas.js';

export const VISTA_PARADA = matchMedia('(max-aspect-ratio: 1/1)');
export const vistaDeAhora = () => (VISTA_PARADA.matches ? 'celular' : 'pc');
/** El tamaño de cartel sobre el que se escribe el nombre, antes de llevarlo al del dibujo. */
const CARTEL = { ancho: 500, alto: 74 };
const LETRA_DEL_CARTEL = { gastado: '#7a1f3d', nuevo: '#fff4dc' };

const imagenDe = (vista, nombre) => new URL(`./imagenes/${vista}/${nombre}.webp`, import.meta.url).href;
async function cargar(vista, nombre) { const imagen = new Image(); imagen.src = imagenDe(vista, nombre); await imagen.decode(); return imagen; }

/** Primero el piso; después de atrás para adelante, y quien está sentado en algo, justo después de eso. */
function orden(piezas, nombre) { const p = piezas[nombre]; return p.sobre ? [p.capa, -piezas[p.sobre].frente, 1] : [p.capa, -p.frente, 0]; }
const antes = (a, b) => a.orden[0] - b.orden[0] || a.orden[1] - b.orden[1] || a.orden[2] - b.orden[2];

/** El nombre en el cartel, que está inclinado: `[arriba izquierda, arriba derecha, abajo izquierda]` de su renglón. */
function escribir(c, [[x0, y0], [x1, y1], [x2, y2]], nombre, color) {
  c.save(); c.transform((x1 - x0) / CARTEL.ancho, (y1 - y0) / CARTEL.ancho, (x2 - x0) / CARTEL.alto, (y2 - y0) / CARTEL.alto, x0, y0);
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 52px n, sans-serif';
  c.fillText(nombre, CARTEL.ancho / 2, CARTEL.alto / 2, CARTEL.ancho - 16);
  c.restore();
}

/** La sombra de quien está parado, con el centro y medio metro de ancho en el dibujo. */
function sombra(c, [x, y], medio) {
  const r = Math.abs(medio[0] - x) * 0.72; const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, '#2a100866'); g.addColorStop(1, '#2a100800');
  c.save(); c.translate(x, y); c.scale(1, 0.62); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.restore();
}

/** El entrenador como lo tiene armado, con la remera de su club, en su lugar del patio. */
async function elEntrenador(vista, quien) {
  const { parte: [x, y, ancho, alto], frente, pies, medioMetro } = MEDIDAS[vista].entrenador;
  const { atras, cuerpo, cabeza } = await sentada(quien, vista, 'patio');
  return { orden: [1, -frente, 0], dibujar(c) { sombra(c, pies, medioMetro); for (const { foto, lugar: [px, py, pw, ph] } of [atras, cuerpo, cabeza]) c.drawImage(foto, x + px * ancho, y + py * alto, pw * ancho, ph * alto); } };
}

/**
 * @param {{ chicos: number, renombre: number, nombre: string } | null} escuelita `null`: el patio antes de abrirla
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function dibujarElPatio(escuelita, vista, entrenador) {
  await document.fonts.load('700 52px n');
  const { ancho, alto, piezas, carteles } = MEDIDAS[vista]; const { base, sueltas, conNombre, conEntrenador } = piezasDe(escuelita);
  await bajarFotos([base, ...sueltas].map((n) => imagenDe(vista, n)));
  const [fondo, ...imagenes] = await Promise.all([base, ...sueltas].map((n) => cargar(vista, n)));
  const cosas = sueltas.map((n, i) => ({
    orden: orden(piezas, n),
    dibujar(c) { c.drawImage(imagenes[i], piezas[n].x, piezas[n].y); if (conNombre && n.startsWith('cartel-')) escribir(c, carteles[n.slice(7)], escuelita.nombre, LETRA_DEL_CARTEL[n.slice(7)]); },
  }));
  if (conEntrenador) cosas.push(await elEntrenador(vista, entrenador));
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto, className: `el-patio de-${vista}` });
  lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', escuelita ? `El patio de ${escuelita.nombre}, con ${escuelita.chicos} chicos y vos dando la clase` : 'El patio donde puede funcionar tu escuelita');
  const c = lienzo.getContext('2d');
  c.drawImage(fondo, 0, 0, ancho, alto);
  for (const cosa of cosas.sort(antes)) cosa.dibujar(c);
  return lienzo;
}
