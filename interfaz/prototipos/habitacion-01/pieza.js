// La pieza armada con la partida: el cuarto con lo del club y lo que ganó, el jugador sentado en la cama y el borde de cada cosa que se toca. Todo se pinta antes de mostrarla.
import { escudoDe } from '../comun/escudo.js';
import { archivosSentados, ropaDe, sentada } from '../comun/persona/persona.js';
import { MEDIDAS } from './medidas.js';

const aca = (ruta) => new URL(ruta, import.meta.url).href;
export const OBJETOS = { placard: 'Placard', lata: 'Ahorros', laptop: 'Laptop', cuaderno: 'Cuaderno', album: 'Álbum', celular: 'Celular' };
const SIN_CLUB = ['8a7f70', 'e9dcc0'];
const NUBES = [1, 2, 3]; const MOTAS = 12;
const DE_LA_LAPTOP = ['luz', 'banda', 'encima'].map((n) => aca(`imagenes/pantalla-${n}.webp`));
const deVista = (vista, n) => aca(`imagenes/${vista}/${n}.webp`);

/** Todas las fotos de una forma de pantalla. */
export const fotosDeLaPieza = async (vista) => [...['cuarto', ...Object.keys(MEDIDAS[vista].parches)].map((n) => deVista(vista, n)), ...DE_LA_LAPTOP, ...NUBES.map((n) => aca(`imagenes/nube-${n}.webp`)), ...await archivosSentados(vista)];

const lienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: Math.round(ancho), height: Math.round(alto) });
async function foto(ruta) { const i = Object.assign(new Image(), { src: ruta }); await i.decode(); return i; }
/** El escudo como imagen, para poder pintarlo. */
async function escudoPintado({ id, nombre, identidad }, ancho) {
  const svg = escudoDe(id, nombre, identidad).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${ancho * 1.2}" `); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { return await foto(url); } finally { URL.revokeObjectURL(url); }
}

/** Dibuja `imagen` entre cuatro puntas (arriba a la izquierda, arriba a la derecha, abajo a la derecha, abajo a la izquierda), de a tiras. */
function entrePuntas(c, imagen, [a, b, d, e]) {
  const TIRAS = 24; const { width: w, height: h } = imagen; const entre = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i < TIRAS; i++) {
    const [p, q, r] = [entre(a, e, i / TIRAS), entre(b, d, i / TIRAS), entre(a, e, (i + 1) / TIRAS)]; const alto = h / TIRAS;
    c.save(); c.transform((q[0] - p[0]) / w, (q[1] - p[1]) / w, (r[0] - p[0]) / alto, (r[1] - p[1]) / alto, p[0], p[1]); c.drawImage(imagen, 0, i * alto, w, Math.min(alto + 1, h - i * alto), 0, 0, w, Math.min(alto + 1, h - i * alto)); c.restore();
  }
}

function banderin([tela, detalle], escudo) {
  const [w, h] = [450, 600]; const l = lienzo(w, h); const c = l.getContext('2d');
  for (const [margen, color] of [[0, detalle], [19, tela]]) { c.fillStyle = `#${color}`; c.beginPath(); for (const [x, y] of [[margen, 0], [w - margen, 0], [w - margen, h * 0.68], [w / 2, h - margen * 1.5], [margen, h * 0.68]]) c.lineTo(x, y); c.fill(); }
  if (escudo) c.drawImage(escudo, w / 2 - 130, 75, 260, 312); return l;
}
/** El escritorio de la laptop con los colores del club. */
function escritorio([tela, detalle], [luz, banda, encima]) {
  const l = lienzo(luz.naturalWidth, luz.naturalHeight); const c = l.getContext('2d'); const b = lienzo(l.width, l.height); const cb = b.getContext('2d'); cb.fillStyle = `#${detalle}`; cb.fillRect(0, 0, b.width, b.height); cb.globalCompositeOperation = 'destination-in'; cb.drawImage(banda, 0, 0);
  c.fillStyle = `#${tela}`; c.fillRect(0, 0, l.width, l.height); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(luz, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(encima, 0, 0); return l;
}

/** El cuarto en una sola imagen, con lo que cambia ya puesto. */
async function pintarCuarto(vista, { club, ganado, lata }, colores) {
  const { foto: [w, h], puntas, parches } = MEDIDAS[vista]; const van = [...ganado, ...(lata ? [`lata-${lata}`] : [])];
  const [fondo, bolsillo, escudo, laptop, ...puestos] = await Promise.all([foto(deVista(vista, 'cuarto')), foto(deVista(vista, 'bolsillo')), club && escudoPintado(club, 320), Promise.all(DE_LA_LAPTOP.map(foto)), ...van.map((n) => foto(deVista(vista, n)))]);
  const l = lienzo(w, h); const c = l.getContext('2d'); c.drawImage(fondo, 0, 0); van.forEach((n, i) => c.drawImage(puestos[i], parches[n][0], parches[n][1]));
  const [x, y, ancho, alto] = parches.bolsillo; const b = lienzo(ancho, alto); const cb = b.getContext('2d'); cb.fillStyle = `#${colores[0]}`; cb.fillRect(0, 0, ancho, alto); cb.translate(-x, -y); if (escudo) entrePuntas(cb, escudo, puntas.parche); cb.globalCompositeOperation = 'destination-in'; cb.drawImage(bolsillo, x, y);
  c.globalCompositeOperation = 'multiply'; entrePuntas(c, banderin(colores, escudo), puntas.banderin); c.drawImage(b, x, y); c.globalCompositeOperation = 'source-over'; entrePuntas(c, escritorio(colores, laptop), puntas.pantalla);
  return l;
}

const porcentajes = ([x, y, w, h]) => `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`;
const elemento = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const enSuLugar = (cosa, lugar, clase = '') => { cosa.className = clase; cosa.style.cssText = porcentajes(lugar); return cosa; };
function parte({ foto: imagen, lugar }, clase) { const l = lienzo(imagen.width, imagen.height); l.getContext('bitmaprenderer').transferFromImageBitmap(imagen); return enSuLugar(l, lugar, clase); }
const caja = (clase, ...cosas) => { const d = elemento(`<div class="${clase}"></div>`); d.append(...cosas); return d; };

/** Un objeto que se toca: su recorte, que salta al tocarlo, y su borde. Lo pendiente lleva además un resplandor. */
function objeto(n, i, contorno, cuarto, pendiente, zona) {
  const { width: w, height: h } = cuarto; const trazo = (clase) => elemento(`<svg class="${clase}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${contorno}"/></svg>`); const [x, y, ancho, alto] = zona;
  const o = caja(`objeto ${n} ${pendiente ? 'pendiente' : ''}`, ...(pendiente ? [trazo('halo')] : []), trazo('linea')); o.style.cssText = `--i:${i};transform-origin:${(x + ancho / 2) * 100}% ${(y + alto) * 100}%`;
  if (n !== 'celular') {
    const camino = new Path2D(contorno); const [cx, cy, cw, ch] = [x * w - 20, y * h - 20, ancho * w + 40, alto * h + 40].map(Math.round); const l = lienzo(cw, ch); const c = l.getContext('2d'); c.translate(-cx, -cy); c.clip(camino); c.drawImage(cuarto, 0, 0); o.prepend(enSuLugar(l, [cx / w, cy / h, cw / w, ch / h], 'recorte'));
  }
  return o;
}

let ultima = null; // la que se armó recién: volver a la pieza con todo igual no la pinta de nuevo
/**
 * @param {'celular'|'pc'} vista @param {ReturnType<import('./datos.js').piezaALaVista>} datos
 * @returns {Promise<HTMLElement>} lista para poner en la pantalla, con un botón `data-a` por objeto
 */
export async function armarPieza(vista, datos) {
  const clave = JSON.stringify([vista, datos.persona, datos.club, datos.ganado, datos.lata, datos.pendientes]); if (ultima?.clave === clave) return ultima.pieza;
  const m = MEDIDAS[vista]; const { aspecto, sexo } = datos.persona; const colores = datos.club ? await ropaDe(datos.club) : SIN_CLUB;
  const [cuarto, p] = await Promise.all([pintarCuarto(vista, datos, colores), sentada({ aspecto, sexo, ropa: colores }, vista)]); const [w, h] = m.foto; const cielo = m.parches.cielo;
  const contornos = { ...m.contornos, lata: m.contornos.lata[datos.lata], celular: m.contornos.celular[aspecto.cuerpo] }; const objetos = Object.keys(OBJETOS).map((n, i) => objeto(n, i, contornos[n], cuarto, datos.pendientes.includes(n), m.zonas[n]));
  const pieza = caja(`pieza de-${vista}`, enSuLugar(cuarto, [0, 0, 1, 1]),
    elemento(`<div class="cielo" style="${porcentajes([cielo[0] / w, cielo[1] / h, cielo[2] / w, cielo[3] / h])};--por-donde:url(${deVista(vista, 'cielo')})">${NUBES.map((n) => `<i style="background-image:url(${aca(`imagenes/nube-${n}.webp`)})"></i>`).join('')}</div>`),
    elemento('<div class="sol"></div>'), elemento(`<div class="polvo">${Array.from({ length: MOTAS }, (_, i) => `<i style="--i:${i};--x:${(i * 37) % 44};--y:${(i * 23) % 26}"></i>`).join('')}</div>`),
    ...objetos.slice(0, -1), caja('cabeza', parte(p.atras)), caja('cuerpo', parte(p.cuerpo)), caja('cabeza', parte(p.cabeza), parte(p.cerrados, 'cerrados')), objetos.at(-1),
    ...Object.entries(OBJETOS).map(([n, nombre]) => elemento(`<button class="cosa ${n}" data-a="${n}" aria-label="${nombre}${datos.pendientes.includes(n) ? ': hay algo para hacer' : ''}" style="${porcentajes(m.zonas[n])}"></button>`)));
  const [x, y, ancho, alto] = m.compuesto; for (const [que, cuanto] of Object.entries({ fw: w, fh: h, cx: x, cy: y, cw: ancho, ch: alto })) pieza.style.setProperty(`--${que}`, cuanto);
  ultima = { clave, pieza }; return pieza;
}
