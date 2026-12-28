// Lo que comparten las piezas a pantalla completa (la habitación y la oficina): pintar el cuarto, los bordes de lo que se toca, la persona sentada y un botón por cosa.
// En todas, `jugador` es la persona sentada (uno mismo) y `celular` el que tiene en la mano.
import { escudoDe } from '../escudo.js';
import { limpio } from '../objetos/piezas.js';

const VUELTAS = 32;
const parada = matchMedia('(max-aspect-ratio: 1/1)');
/** Cuál de las dos fotos va: la de la pantalla parada o la apaisada. */
export const vistaDeAhora = () => (parada.matches ? 'celular' : 'pc');

export const lienzo = (ancho, alto) => Object.assign(document.createElement('canvas'), { width: Math.round(ancho), height: Math.round(alto) });
export async function foto(ruta) { const i = Object.assign(new Image(), { src: ruta }); await i.decode(); return i; }
/** El escudo como imagen, para poder pintarlo. */
export async function escudoPintado({ id, nombre, identidad }, ancho) {
  const svg = escudoDe(id, nombre, identidad).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${ancho * 1.2}" `); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { return await foto(url); } finally { URL.revokeObjectURL(url); }
}

/** Dibuja `imagen` entre cuatro puntas (arriba a la izquierda, arriba a la derecha, abajo a la derecha, abajo a la izquierda), de a tiras. */
export function entrePuntas(c, imagen, [a, b, d, e]) {
  const TIRAS = 24; const { width: w, height: h } = imagen; const entre = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i < TIRAS; i++) {
    const [p, q, r] = [entre(a, e, i / TIRAS), entre(b, d, i / TIRAS), entre(a, e, (i + 1) / TIRAS)]; const alto = h / TIRAS;
    c.save(); c.transform((q[0] - p[0]) / w, (q[1] - p[1]) / w, (r[0] - p[0]) / alto, (r[1] - p[1]) / alto, p[0], p[1]); c.drawImage(imagen, 0, i * alto, w, Math.min(alto + 1, h - i * alto), 0, 0, w, Math.min(alto + 1, h - i * alto)); c.restore();
  }
}

/** La bandera del club: la tela, dos franjas del otro color y el escudo grande en el medio. */
export function banderaDelClub([tela, detalle], escudo) {
  const [w, h] = [600, 860]; const l = lienzo(w, h); const c = l.getContext('2d'); c.fillStyle = `#${tela}`; c.fillRect(0, 0, w, h);
  c.fillStyle = `#${detalle}`; for (const [y, alto] of [[56, 40], [112, 12], [h - 96, 40], [h - 124, 12]]) c.fillRect(0, y, w, alto);
  if (escudo) c.drawImage(escudo, w / 2 - 205, h / 2 - 246, 410, 492); return l;
}

/** Pinta solo donde está la máscara (la tela, la hoja), de `fondo` y con `que` entre sus puntas. `caja`: dónde va la máscara en la foto. */
export function pintarSobre(c, [x, y, ancho, alto], mascara, { fondo, que, puntas }) {
  const t = lienzo(ancho, alto); const ct = t.getContext('2d'); if (fondo) { ct.fillStyle = fondo; ct.fillRect(0, 0, ancho, alto); } ct.translate(-x, -y); if (que) entrePuntas(ct, que, puntas); ct.globalCompositeOperation = 'destination-in'; ct.drawImage(mascara, x, y); c.drawImage(t, x, y);
}

export const porcentajes = ([x, y, w, h]) => `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`;
export const elemento = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const enSuLugar = (cosa, lugar, clase = '') => { cosa.className = clase; cosa.style.cssText = porcentajes(lugar); return cosa; };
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

/** El borde de la persona, que cambia con su cuerpo y su pelo: sale de su propia silueta, corrida para todos lados. */
function bordeDeLaPersona(partes, { foto: [w, h], compuesto }, pendiente) {
  const [x, y] = [0, 1].map((k) => Math.min(...partes.map((q) => q.lugar[k]))); const [x2, y2] = [0, 1].map((k) => Math.max(...partes.map((q) => q.lugar[k] + q.lugar[k + 2])));
  const punto = compuesto[2] / (w < h ? 393 : 1366); const aire = punto * 6; const [ancho, alto] = [(x2 - x) * w + aire * 2, (y2 - y) * h + aire * 2].map(Math.ceil); const lugar = [x - aire / w, y - aire / h, ancho / w, alto / h];
  const silueta = lienzo(ancho, alto); const cs = silueta.getContext('2d'); for (const q of partes) cs.drawImage(q.foto, (q.lugar[0] - x) * w + aire, (q.lugar[1] - y) * h + aire);
  const l = lienzo(ancho, alto); const c = l.getContext('2d'); const corrida = (radio) => { for (let i = 0; i < VUELTAS; i++) c.drawImage(silueta, Math.cos((i / VUELTAS) * 2 * Math.PI) * radio, Math.sin((i / VUELTAS) * 2 * Math.PI) * radio); };
  corrida(punto * 2.7); c.globalCompositeOperation = 'destination-out'; corrida(punto); c.globalCompositeOperation = 'source-in'; c.fillStyle = pendiente ? '#ffc64a' : '#fff6e0'; c.fillRect(0, 0, ancho, alto);
  const copia = lienzo(ancho, alto); if (pendiente) copia.getContext('2d').drawImage(l, 0, 0);
  const o = caja(`objeto jugador ${pendiente ? 'pendiente' : ''}`, ...(pendiente ? [enSuLugar(copia, lugar, 'halo')] : []), enSuLugar(l, lugar, 'linea')); o.style.setProperty('--i', 0); return o;
}

/**
 * La pieza armada, lista para poner en la pantalla.
 * @param {object} op
 * @param {'celular'|'pc'} op.vista @param {object} op.medidas las de esa vista, que escribe el taller: `foto`, `compuesto`
 * @param {HTMLCanvasElement} op.cuarto ya pintado con la partida @param {object} op.persona las partes de `sentada`
 * @param {Record<string, string>} op.cosas lo que se toca, `{ clave: nombre }`; cada una se toca por encima de las de antes, y `celular` va al final
 * @param {object} op.contornos @param {object} op.zonas de cada cosa @param {string[]} op.pendientes
 * @param {string[]} [op.delante] las que están delante de la persona (lo de arriba del escritorio)
 * @param {Element[]} [op.adornos] lo que se mueve en el cuarto @param {Record<string, string>} [op.carteles] el HTML que va adentro del botón de una cosa
 */
export function juntarPieza({ vista, medidas: m, cuarto, persona: p, cosas, contornos, zonas, pendientes, delante = [], adornos = [], carteles = {} }) {
  const pendiente = (n) => pendientes.includes(n); const claves = Object.keys(cosas);
  const objetos = new Map(claves.map((n, i) => [n, n === 'jugador' ? bordeDeLaPersona([p.atras, p.cuerpo, p.cabeza], m, pendiente(n)) : objeto(n, i, contornos[n], cuarto, pendiente(n), zonas[n])]));
  const atras = claves.filter((n) => n !== 'celular' && !delante.includes(n)); const de = (lista) => lista.map((n) => objetos.get(n));
  const pieza = caja(`pieza de-${vista}`, enSuLugar(cuarto, [0, 0, 1, 1]), ...adornos, ...de(atras),
    caja('cabeza', parte(p.atras)), caja('cuerpo', parte(p.cuerpo)), caja('cabeza', parte(p.cabeza), parte(p.cerrados, 'cerrados')), ...de(delante), ...de(claves.filter((n) => n === 'celular')),
    ...Object.entries(cosas).map(([n, nombre]) => elemento(`<button class="cosa ${n}" data-a="${n}" aria-label="${limpio(nombre)}${pendiente(n) ? ': hay algo para hacer' : ''}" style="${porcentajes(zonas[n])}">${carteles[n] ?? ''}</button>`)));
  const [w, h] = m.foto; const [x, y, ancho, alto] = m.compuesto; for (const [que, cuanto] of Object.entries({ fw: w, fh: h, cx: x, cy: y, cw: ancho, ch: alto })) pieza.style.setProperty(`--${que}`, cuanto);
  return pieza;
}

/**
 * Pone la pieza en `lugar` y la hace andar: se cambia al girar la pantalla, se enciende con el mouse encima y salta al tocar.
 * @param {{ lugar: Element, pieza: Element, armar: (vista: string) => Promise<Element>, tocar: (que: string) => void, senal: AbortSignal }} op
 */
export function ponerPieza({ lugar, pieza, armar, tocar, senal }) {
  lugar.replaceChildren(pieza); let puesta = pieza;
  parada.addEventListener('change', async () => { const otra = await armar(vistaDeAhora()); if (!senal.aborted) lugar.replaceChildren(puesta = otra); }, { signal: senal });
  const elDe = (boton) => lugar.querySelector(`.objeto.${boton.dataset.a}`);
  for (const [que, encendido] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) lugar.addEventListener(que, ({ target, pointerType }) => { if (target.matches('.cosa') && pointerType !== 'touch') elDe(target).classList.toggle('encendido', encendido); }, { signal: senal });
  lugar.addEventListener('click', ({ target }) => { const boton = target.closest('.cosa'); if (!boton) return; elDe(boton).classList.add('salta'); tocar(boton.dataset.a); }, { signal: senal });
  senal.addEventListener('abort', () => { for (const o of puesta.querySelectorAll('.salta, .encendido')) o.classList.remove('salta', 'encendido'); });
}
