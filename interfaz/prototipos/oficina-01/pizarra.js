// Lo que se ve en la pizarra de la pared: "Mis alumnos", con la foto, el nombre y el nivel de cada uno. Se pinta en una hoja que después va sobre la pizarra de la foto.
import { foto, lienzo } from '../comun/pieza/armado.js';
import { retratoDe } from '../comun/persona/persona.js';

const [ANCHO, ALTO] = [1750, 1000];
const GIROS = [-2, 1.5, -1, 2, 1.2, -1.5]; const IMANES = ['#d8382e', '#f0a52a', '#2f7a63', '#1c5f9e'];
const ZONA = { x: 70, y: 180, ancho: 1610, alto: 780 }; const ENTRE = 44;

/** Cuántas columnas y filas entran con cada cantidad de alumnos. */
const grilla = (n) => { const columnas = n <= 8 ? 4 : Math.ceil(n / Math.ceil(n / 7)); return [columnas, Math.ceil(n / columnas)]; };

function imagenCubriendo(c, imagen, x, y, w, h) {
  const k = Math.max(w / imagen.width, h / imagen.height); const [sw, sh] = [w / k, h / k]; c.drawImage(imagen, (imagen.width - sw) / 2, (imagen.height - sh) * .2, sw, sh, x, y, w, h);
}

function tarjeta(c, a, cara, x, y, w, h, i) {
  const margen = w * .05; const texto = h * .26; const letra = Math.min(texto * .56, w * .17);
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate((GIROS[i % GIROS.length] * Math.PI) / 180); c.translate(-w / 2, -h / 2);
  c.shadowColor = '#0005'; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.shadowColor = 'transparent';
  const fondo = c.createLinearGradient(0, margen, 0, h - texto); fondo.addColorStop(0, '#cfe6ec'); fondo.addColorStop(1, '#8fbccb'); c.fillStyle = fondo; c.fillRect(margen, margen, w - margen * 2, h - texto - margen);
  imagenCubriendo(c, cara, margen, margen, w - margen * 2, h - texto - margen);
  c.textAlign = 'center'; c.fillStyle = '#17262c'; c.font = `700 ${letra}px k`; c.fillText(a.nombre, w / 2, h - texto + letra * .9, w - margen); c.fillStyle = '#2f7a63'; c.font = `700 ${letra * .66}px k`; c.fillText(`Nivel ${a.nivel}`, w / 2, h - texto + letra * 1.66, w - margen);
  c.fillStyle = IMANES[i % IMANES.length]; c.beginPath(); c.arc(w / 2, 4, Math.min(26, w * .07), 0, 7); c.fill();
  if (a.aviso) { const r = Math.min(44, w * .11); c.fillStyle = '#d8382e'; c.beginPath(); c.arc(w - r * .3, r * .3, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `700 ${r * 1.5}px k`; c.fillText('!', w - r * .3, r * .84); }
  c.restore();
}

/** Con pocos alumnos sobra lugar: la jugada de la semana, dibujada con marcador. */
function jugada(c, x) {
  c.save(); c.translate(x, 80); c.lineCap = 'round'; c.lineJoin = 'round';
  const trazo = (color, grueso, camino, rayas = []) => { c.strokeStyle = color; c.lineWidth = grueso; c.setLineDash(rayas); c.stroke(new Path2D(camino)); };
  trazo('#1d3a5a', 11, 'M70 60 530 54 536 640 64 646Z'); trazo('#1d3a5a', 6, 'M300 58 302 642'); trazo('#1d3a5a', 13, 'M30 352 570 348');
  trazo('#d8382e', 12, 'M190 590C260 520 390 380 470 200'); trazo('#d8382e', 12, 'M422 224 474 192 486 246'); trazo('#2f7a63', 12, 'M430 118C330 140 180 330 150 470', [26, 24]); trazo('#2f7a63', 12, 'M182 446 146 486 128 434');
  c.restore();
}

/**
 * @param {Array<{ nombre: string, nivel: number, aviso: boolean, aspecto: object, sexo: 'm'|'f', edad: number, mano: string }>} alumnos
 * @param {[string, string]} ropa los colores del club
 * @returns {Promise<HTMLCanvasElement>} la hoja de 1750 × 1000
 */
export async function pintarPizarra(alumnos, ropa) {
  const [caras] = await Promise.all([Promise.all(alumnos.map(async ({ aspecto, sexo, edad, mano }) => foto(await retratoDe({ aspecto, sexo, edad, mano, ropa }, { encuadre: 'cara' })))), document.fonts.load('700 60px k')]);
  const l = lienzo(ANCHO, ALTO); const c = l.getContext('2d'); const fondo = c.createLinearGradient(0, 0, ANCHO, ALTO); fondo.addColorStop(0, '#fbfaf4'); fondo.addColorStop(1, '#eef0ec'); c.fillStyle = fondo; c.fillRect(0, 0, ANCHO, ALTO);
  c.fillStyle = '#8a1a3c'; c.font = '700 96px k'; c.fillText('MIS ALUMNOS', 70, 116); c.fillRect(62, 134, c.measureText('MIS ALUMNOS').width + 30, 9);
  if (!alumnos.length) { c.fillStyle = '#1d3a5a'; c.font = '700 80px k'; c.textAlign = 'center'; c.fillText('Todavía no tenés alumnos', ANCHO / 2, ALTO / 2 + 80); return l; }
  if (alumnos.length <= 2) { alumnos.forEach((a, i) => tarjeta(c, a, caras[i], ZONA.x + i * 500, 200, 440, 690, i)); jugada(c, 1090); return l; }
  const [columnas, filas] = grilla(alumnos.length); const alto = Math.min((ZONA.alto - (filas - 1) * ENTRE) / filas, 620); const ancho = Math.min((ZONA.ancho - (columnas - 1) * ENTRE) / columnas, alto * .82);
  const x0 = ZONA.x + (ZONA.ancho - columnas * ancho - (columnas - 1) * ENTRE) / 2; const y0 = ZONA.y + (ZONA.alto - filas * alto - (filas - 1) * ENTRE) / 2;
  alumnos.forEach((a, i) => tarjeta(c, a, caras[i], x0 + (i % columnas) * (ancho + ENTRE), y0 + Math.floor(i / columnas) * (alto + ENTRE), ancho, alto, i));
  return l;
}
