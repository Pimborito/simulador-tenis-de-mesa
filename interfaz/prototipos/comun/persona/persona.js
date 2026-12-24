// La persona del juego: se arma con piezas sacadas en Blender (cuerpo, cabeza, pelo de atrás y de adelante, anteojos) y acá se les ponen los colores. La usan todas las pantallas que la muestran.
// Las piezas salieron todas con el mismo encuadre, así que apiladas encajan. Se sacaron con piel media, pelo castaño y ropa gris; `curvas.json` dice de qué color queda cada luz con los demás.

const aca = (ruta) => new URL(ruta, import.meta.url);
const json = async (ruta) => { const r = await fetch(aca(ruta)); if (!r.ok) throw new Error(`No se pudo bajar ${ruta}`); return r.json(); };
const LARGOS = ['melena', 'largo', 'trenzas', 'rulosLargos']; // caen sobre los hombros: la pieza de adelante cambia con el cuerpo
/** Qué parte de la foto se muestra: x, y, ancho y alto sobre 1000 × 1500. */
export const ENCUADRES = { entero: [90, 90, 820, 1390], busto: [140, 36, 720, 884], cara: [190, 45, 620, 830] };
const GUARDADAS = 90; // cuántas piezas ya pintadas se recuerdan

let datos; let chicas;
const bajadas = new Map(); const pintadas = new Map();

async function pixeles(ruta) {
  const r = await fetch(aca(ruta)); if (!r.ok) throw new Error(`No se pudo bajar ${ruta}`);
  const mapa = await createImageBitmap(await r.blob()); const c = lienzoDe(mapa.width, mapa.height); c.drawImage(mapa, 0, 0); return c.getImageData(0, 0, mapa.width, mapa.height);
}
function lienzoDe(ancho, alto) { return new OffscreenCanvas(ancho, alto).getContext('2d', { willReadFrequently: true }); }

/** Baja las medidas, los colores y la lámina de las piezas en chico. Hay que esperarla antes de pintar. */
export function preparar() {
  datos ??= (async () => {
    const [medidas, curvas, color, clases] = await Promise.all([json('medidas.json'), json('curvas.json'), pixeles('chicas.webp'), pixeles('chicas-clases.webp')]);
    chicas = { color: lienzoDe(color.width, color.height), clases: lienzoDe(color.width, color.height) }; chicas.color.putImageData(color, 0, 0); chicas.clases.putImageData(clases, 0, 0);
    return { medidas, curvas, tablas: new Map() };
  })();
  return datos;
}

/** De los 33 puntos de una curva a los 256 niveles de luz. */
function tabla(d, grupo, clave) {
  const nombre = `${grupo}/${clave}`;
  if (!d.tablas.has(nombre)) {
    const puntos = d.curvas[grupo][clave]; if (!puntos) throw new Error(`No hay curva de ${nombre}`);
    d.tablas.set(nombre, Float32Array.from({ length: 768 }, (_, i) => { const t = Math.floor(i / 3) / 8; const k = Math.min(31, Math.floor(t)); return puntos[k][i % 3] + (puntos[k + 1][i % 3] - puntos[k][i % 3]) * (t - k); }));
  }
  return d.tablas.get(nombre);
}

const matiz = (es, era) => Math.min(1.5, Math.max(0.6, (es + 16) / (era + 16)));

/**
 * Pinta una pieza. `tintes` va en el orden de las clases (rojo, verde, azul): el color que toca a esa luz y el que tenía. Lo que el punto se aparta del suyo (un reflejo más cálido o más frío) se conserva.
 * Lo que no es de ninguna clase queda como salió.
 */
function colorear(color, clases, tintes) {
  const o = new Uint8ClampedArray(color.data); const m = clases.data;
  for (let i = 0; i < o.length; i += 4) {
    if (!o[i + 3]) continue;
    let r = 0; let g = 0; let b = 0; let suma = 0; const luz = Math.min(255, Math.round(o[i] * 0.3 + o[i + 1] * 0.59 + o[i + 2] * 0.11)) * 3;
    for (let k = 0; k < tintes.length; k++) {
      const w = m[i + k] > 12 ? m[i + k] / 255 : 0; if (!w) continue;
      const [nuevo, viejo] = tintes[k]; r += nuevo[luz] * matiz(o[i], viejo[luz]) * w; g += nuevo[luz + 1] * matiz(o[i + 1], viejo[luz + 1]) * w; b += nuevo[luz + 2] * matiz(o[i + 2], viejo[luz + 2]) * w; suma += w;
    }
    if (!suma) continue;
    const queda = Math.max(0, 1 - suma); const total = suma > 1 ? suma : 1;
    o[i] = r / total + o[i] * queda; o[i + 1] = g / total + o[i + 1] * queda; o[i + 2] = b / total + o[i + 2] * queda;
  }
  return new ImageData(o, color.width, color.height);
}

/** La foto de una pieza y sus clases: de su archivo o de la lámina chica, con el lugar donde va. */
function traer(d, nombre, enChico) {
  if (enChico) { const [x, y, w, h, a, b] = d.medidas.chicas[nombre]; return { color: chicas.color.getImageData(x, y, w, h), clases: chicas.clases.getImageData(x, y, w, h), lugar: [a, b, w, h] }; }
  if (!bajadas.has(nombre)) {
    const sombra = nombre.startsWith('sombra-'); const lugar = sombra ? d.medidas.sombras[nombre.slice(7)] : d.medidas.piezas[nombre];
    const pedido = Promise.all([pixeles(`piezas/${nombre}.webp`), sombra || nombre === 'anteojos' ? null : pixeles(`piezas/${nombre}-clases.webp`)]).then(([color, clases]) => ({ color, clases, lugar }));
    pedido.catch(() => bajadas.delete(nombre)); bajadas.set(nombre, pedido);
  }
  return bajadas.get(nombre);
}

async function pintada(d, nombre, tintes, sombra, enChico) {
  const clave = [enChico ? 'chica' : 'grande', nombre, ...tintes.flat(), sombra].join('|');
  if (!pintadas.has(clave)) {
    const hacer = (async () => {
      const { color, clases, lugar } = await traer(d, nombre, enChico); const c = lienzoDe(lugar[2], lugar[3]);
      c.putImageData(tintes.length ? colorear(color, clases, tintes.map(([grupo, tinte]) => [tabla(d, grupo, tinte), tabla(d, 'original', grupo)])) : color, 0, 0);
      if (sombra && (enChico ? d.medidas.chicas[sombra] : d.medidas.sombras[sombra.slice(7)])) {
        const s = await traer(d, sombra, enChico); const suya = lienzoDe(s.color.width, s.color.height); suya.putImageData(s.color, 0, 0); const silueta = lienzoDe(lugar[2], lugar[3]); silueta.drawImage(c.canvas, 0, 0);
        c.globalCompositeOperation = 'multiply'; c.drawImage(suya.canvas, s.lugar[0] - lugar[0], s.lugar[1] - lugar[1], s.lugar[2], s.lugar[3]); c.globalCompositeOperation = 'destination-in'; c.drawImage(silueta.canvas, 0, 0);
      }
      return { foto: c.canvas, lugar };
    })();
    hacer.catch(() => pintadas.delete(clave)); pintadas.set(clave, hacer);
    if (pintadas.size > GUARDADAS) pintadas.delete(pintadas.keys().next().value);
  }
  return pintadas.get(clave);
}

/** Los dos colores de la remera de un club: la tela y el detalle. */
export async function ropaDe(club) {
  const { curvas } = await preparar(); if (!club?.identidad) return curvas.clubes[club?.id] ?? curvas.clubes.tmr;
  const { COLORES } = await import('../identidad/colores.js'); const [tela, , detalle] = club.identidad.camiseta.colores; return [tela, detalle].map((c) => COLORES[c][1].slice(1));
}

/**
 * Dibuja a la persona en `lienzo`, que toma la medida del encuadre. Si mientras baja se pide otra en el mismo lienzo, gana la última.
 * @param {HTMLCanvasElement} lienzo
 * @param {{ aspecto: object, sexo: 'm'|'f', ropa: [string, string], gesto?: 'neutral'|'sonriente'|'concentrado' }} quien `aspecto`, con las claves del motor
 * @param {{ encuadre?: keyof typeof ENCUADRES, enChico?: boolean }} [como] `enChico`: con la lámina chica, que ya está bajada
 */
export async function pintarPersona(lienzo, { aspecto, sexo, ropa, gesto = 'sonriente' }, { encuadre = 'busto', enChico = false } = {}) {
  const turno = lienzo.turno = Symbol('pintada'); const d = await preparar(); const { cuerpo, cara, piel, pelo, colorDePelo, anteojos } = aspecto;
  const fin = LARGOS.includes(pelo) ? `-${enChico ? 'normal' : cuerpo}` : ''; const delPelo = [['pelo', colorDePelo]];
  const pilas = await Promise.all([
    pintada(d, `pelo-${pelo}-atras`, delPelo, '', enChico),
    pintada(d, `cuerpo-${cuerpo}`, [['piel', piel], ['tela', ropa[0]], ['tela', ropa[1]]], `sombra-cuerpo-${pelo}${fin}`, enChico),
    pintada(d, `cabeza-${sexo}-${cara}-${gesto}`, [['piel', piel], ['ceja', colorDePelo]], `sombra-cabeza-${pelo}`, enChico),
    anteojos ? pintada(d, 'anteojos', [], '', enChico) : null,
    pintada(d, `pelo-${pelo}-adelante${fin}`, delPelo, '', enChico),
  ]);
  if (lienzo.turno !== turno) return false;
  const k = enChico ? 0.25 : 1; const [x, y, ancho, alto] = ENCUADRES[encuadre].map((v) => v * k); lienzo.width = Math.round(ancho); lienzo.height = Math.round(alto); const c = lienzo.getContext('2d');
  for (const p of pilas) if (p) c.drawImage(p.foto, p.lugar[0] - x, p.lugar[1] - y);
  return true;
}
