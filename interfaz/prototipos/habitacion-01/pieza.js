// La pieza armada con la partida: el cuarto con lo del club y lo que ganó, el jugador sentado en la cama y el borde de todo lo que se toca, él incluido. Todo se pinta antes de mostrarla.
import { escudoDe } from '../comun/escudo.js';
import { limpio } from '../comun/objetos/piezas.js';
import { etapaDe } from '../comun/persona/edad.js';
import { archivosSentados, ropaDe, sentada } from '../comun/persona/persona.js';
import { MEDIDAS } from './medidas.js';
import { PERSONAS } from './personas.js';

const aca = (ruta) => new URL(ruta, import.meta.url).href;
/** Lo que se toca. El jugador va primero y el celular, que lo tiene en la mano, último: cada uno se toca por encima de los de antes. */
export const OBJETOS = { jugador: 'Mi perfil', bandera: 'Mi club', lata: 'Ahorros', laptop: 'Laptop', cuaderno: 'Cuaderno', album: 'Álbum', celular: 'Celular' };
const SIN_CLUB = ['8a7f70', 'e9dcc0'];
const NUBES = [1, 2, 3]; const MOTAS = 12; const VUELTAS = 32;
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

/** La bandera del club: la tela, dos franjas del otro color y el escudo grande en el medio. */
function bandera([tela, detalle], escudo) {
  const [w, h] = [600, 860]; const l = lienzo(w, h); const c = l.getContext('2d'); c.fillStyle = `#${tela}`; c.fillRect(0, 0, w, h);
  c.fillStyle = `#${detalle}`; for (const [y, alto] of [[56, 40], [112, 12], [h - 96, 40], [h - 124, 12]]) c.fillRect(0, y, w, alto);
  if (escudo) c.drawImage(escudo, w / 2 - 205, h / 2 - 246, 410, 492); return l;
}
/** El escritorio de la laptop con los colores del club. */
function escritorio([tela, detalle], [luz, banda, encima]) {
  const l = lienzo(luz.naturalWidth, luz.naturalHeight); const c = l.getContext('2d'); const b = lienzo(l.width, l.height); const cb = b.getContext('2d'); cb.fillStyle = `#${detalle}`; cb.fillRect(0, 0, b.width, b.height); cb.globalCompositeOperation = 'destination-in'; cb.drawImage(banda, 0, 0);
  c.fillStyle = `#${tela}`; c.fillRect(0, 0, l.width, l.height); c.drawImage(b, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(luz, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(encima, 0, 0); return l;
}

/** El cuarto en una sola imagen, con lo que cambia ya puesto. */
async function pintarCuarto(vista, { club, ganado, lata }, colores) {
  const { foto: [w, h], puntas, parches } = MEDIDAS[vista]; const van = [...ganado, ...(lata ? [`lata-${lata}`] : [])];
  const [fondo, tela, bolsillo, escudo, laptop, ...puestos] = await Promise.all([foto(deVista(vista, 'cuarto')), foto(deVista(vista, 'tela')), foto(deVista(vista, 'bolsillo')), club && escudoPintado(club, 480), Promise.all(DE_LA_LAPTOP.map(foto)), ...van.map((n) => foto(deVista(vista, n)))]);
  const l = lienzo(w, h); const c = l.getContext('2d'); c.drawImage(fondo, 0, 0); van.forEach((n, i) => c.drawImage(puestos[i], parches[n][0], parches[n][1]));
  /** Pinta solo donde está la tela, por encima de sus pliegues. */
  const sobreLaTela = (cual, mascara, que, donde) => { const [x, y, ancho, alto] = parches[cual]; const t = lienzo(ancho, alto); const ct = t.getContext('2d'); ct.fillStyle = `#${colores[0]}`; ct.fillRect(0, 0, ancho, alto); ct.translate(-x, -y); if (que) entrePuntas(ct, que, donde); ct.globalCompositeOperation = 'destination-in'; ct.drawImage(mascara, x, y); c.drawImage(t, x, y); };
  c.globalCompositeOperation = 'multiply'; sobreLaTela('tela', tela, bandera(colores, escudo), puntas.bandera); sobreLaTela('bolsillo', bolsillo, escudo, puntas.parche); c.globalCompositeOperation = 'source-over'; entrePuntas(c, escritorio(colores, laptop), puntas.pantalla);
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

/** El borde del jugador, que cambia con su cuerpo y su pelo: sale de su propia silueta, corrida para todos lados. */
function bordeDelJugador(partes, { foto: [w, h], compuesto }, pendiente) {
  const [x, y] = [0, 1].map((k) => Math.min(...partes.map((q) => q.lugar[k]))); const [x2, y2] = [0, 1].map((k) => Math.max(...partes.map((q) => q.lugar[k] + q.lugar[k + 2])));
  const punto = compuesto[2] / (w < h ? 393 : 1366); const aire = punto * 6; const [ancho, alto] = [(x2 - x) * w + aire * 2, (y2 - y) * h + aire * 2].map(Math.ceil); const lugar = [x - aire / w, y - aire / h, ancho / w, alto / h];
  const silueta = lienzo(ancho, alto); const cs = silueta.getContext('2d'); for (const q of partes) cs.drawImage(q.foto, (q.lugar[0] - x) * w + aire, (q.lugar[1] - y) * h + aire);
  const l = lienzo(ancho, alto); const c = l.getContext('2d'); const corrida = (radio) => { for (let i = 0; i < VUELTAS; i++) c.drawImage(silueta, Math.cos((i / VUELTAS) * 2 * Math.PI) * radio, Math.sin((i / VUELTAS) * 2 * Math.PI) * radio); };
  corrida(punto * 2.7); c.globalCompositeOperation = 'destination-out'; corrida(punto); c.globalCompositeOperation = 'source-in'; c.fillStyle = pendiente ? '#ffc64a' : '#fff6e0'; c.fillRect(0, 0, ancho, alto);
  const copia = lienzo(ancho, alto); if (pendiente) copia.getContext('2d').drawImage(l, 0, 0);
  const o = caja(`objeto jugador ${pendiente ? 'pendiente' : ''}`, ...(pendiente ? [enSuLugar(copia, lugar, 'halo')] : []), enSuLugar(l, lugar, 'linea')); o.style.setProperty('--i', 0); return o;
}

let ultima = null; // la que se armó recién: volver a la pieza con todo igual no la pinta de nuevo
/**
 * @param {'celular'|'pc'} vista @param {ReturnType<import('./datos.js').piezaALaVista>} datos
 * @returns {Promise<HTMLElement>} lista para poner en la pantalla, con un botón `data-a` por objeto
 */
export async function armarPieza(vista, datos) {
  const clave = JSON.stringify([vista, datos.persona, datos.club, datos.ganado, datos.lata, datos.lesion, datos.pendientes]); if (ultima?.clave === clave) return ultima.pieza;
  const m = MEDIDAS[vista]; const { aspecto, sexo, edad } = datos.persona; const suya = PERSONAS[vista][etapaDe(edad)]; const zonas = { ...m.zonas, ...suya?.zonas }; const colores = datos.club ? await ropaDe(datos.club) : SIN_CLUB;
  const [cuarto, p] = await Promise.all([pintarCuarto(vista, datos, colores), sentada({ aspecto, sexo, edad, ropa: colores }, vista)]); const [w, h] = m.foto; const cielo = m.parches.cielo;
  const contornos = { ...m.contornos, lata: m.contornos.lata[datos.lata], celular: (suya?.celular ?? m.contornos.celular)[aspecto.cuerpo] }; const pendiente = (n) => datos.pendientes.includes(n);
  const objetos = Object.keys(OBJETOS).map((n, i) => (n === 'jugador' ? bordeDelJugador([p.atras, p.cuerpo, p.cabeza], m, pendiente(n)) : objeto(n, i, contornos[n], cuarto, pendiente(n), zonas[n])));
  const pieza = caja(`pieza de-${vista}`, enSuLugar(cuarto, [0, 0, 1, 1]),
    elemento(`<div class="cielo" style="${porcentajes([cielo[0] / w, cielo[1] / h, cielo[2] / w, cielo[3] / h])};--por-donde:url(${deVista(vista, 'cielo')})">${NUBES.map((n) => `<i style="background-image:url(${aca(`imagenes/nube-${n}.webp`)})"></i>`).join('')}</div>`),
    elemento('<div class="sol"></div>'), elemento(`<div class="polvo">${Array.from({ length: MOTAS }, (_, i) => `<i style="--i:${i};--x:${(i * 37) % 44};--y:${(i * 23) % 26}"></i>`).join('')}</div>`),
    ...objetos.slice(0, -1), caja('cabeza', parte(p.atras)), caja('cuerpo', parte(p.cuerpo)), caja('cabeza', parte(p.cabeza), parte(p.cerrados, 'cerrados')), objetos.at(-1),
    ...Object.entries(OBJETOS).map(([n, nombre]) => elemento(`<button class="cosa ${n}" data-a="${n}" aria-label="${nombre}${pendiente(n) ? ': hay algo para hacer' : ''}" style="${porcentajes(zonas[n])}">${n === 'jugador' && datos.lesion ? `<span class="alerta">${datos.lesion.map(limpio).join('<br>')}</span>` : ''}</button>`)));
  const [x, y, ancho, alto] = m.compuesto; for (const [que, cuanto] of Object.entries({ fw: w, fh: h, cx: x, cy: y, cw: ancho, ch: alto })) pieza.style.setProperty(`--${que}`, cuanto);
  ultima = { clave, pieza }; return pieza;
}
