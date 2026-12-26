// El que pinta a la persona: corre en un trabajador aparte, así la pantalla no se frena mientras colorea punto por punto. Lo usa `persona.js`, que explica de dónde salen las piezas.
import { ENCUADRES } from './encuadres.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const json = async (ruta) => { const r = await fetch(aca(ruta)); if (!r.ok) throw new Error(`No se pudo bajar ${ruta}`); return r.json(); };
const LARGOS = ['melena', 'largo', 'trenzas', 'rulosLargos']; // caen sobre los hombros: la pieza de adelante cambia con el cuerpo
const CUELLO = 505; // dónde cae, de 0 a 1000: a un zurdo se le da vuelta el cuerpo sobre esa línea y la paleta queda en la otra mano. Con el pelo largo, que cae por delante y se recorta contra la paleta, se da vuelta toda la persona
const GUARDADAS = 90; // cuántas piezas ya pintadas se recuerdan

let datos; let chicas; const sentados = new Map(); // las piezas de la persona sentada en su cama, por forma de pantalla (`celular` o `pc`): otra carpeta con lo mismo adentro
const bajadas = new Map(); const pintadas = new Map();

async function pixeles(ruta) {
  const r = await fetch(aca(ruta)); if (!r.ok) throw new Error(`No se pudo bajar ${ruta}`);
  const mapa = await createImageBitmap(await r.blob()); const c = lienzoDe(mapa.width, mapa.height); c.drawImage(mapa, 0, 0); return c.getImageData(0, 0, mapa.width, mapa.height);
}
function lienzoDe(ancho, alto) { return new OffscreenCanvas(ancho, alto).getContext('2d', { willReadFrequently: true }); }

/** Baja las medidas, los colores y la lámina de las piezas en chico. Hay que esperarla antes de pintar. */
function preparar() {
  datos ??= (async () => {
    const [medidas, curvas, color, clases] = await Promise.all([json('medidas.json'), json('curvas.json'), pixeles('chicas.webp'), pixeles('chicas-clases.webp')]);
    chicas = { color: lienzoDe(color.width, color.height), clases: lienzoDe(color.width, color.height) }; chicas.color.putImageData(color, 0, 0); chicas.clases.putImageData(clases, 0, 0);
    return { carpeta: '', medidas, curvas, tablas: new Map() };
  })();
  return datos;
}
function prepararSentado(vista) {
  if (!sentados.has(vista)) {
    const carpeta = `sentado/${vista}/`; const pedido = Promise.all([json(`${carpeta}medidas.json`), json('sentado/curvas.json')]).then(([medidas, curvas]) => ({ carpeta, medidas, curvas, tablas: new Map() }));
    pedido.catch(() => sentados.delete(vista)); sentados.set(vista, pedido);
  }
  return sentados.get(vista);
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
  const cual = d.carpeta + nombre;
  if (!bajadas.has(cual)) {
    const sombra = nombre.startsWith('sombra-'); const lugar = sombra ? d.medidas.sombras[nombre.slice(7)] : d.medidas.piezas[nombre];
    const pedido = Promise.all([pixeles(`${d.carpeta}piezas/${nombre}.webp`), sombra || nombre === 'anteojos' ? null : pixeles(`${d.carpeta}piezas/${nombre}-clases.webp`)]).then(([color, clases]) => ({ color, clases, lugar }));
    pedido.catch(() => bajadas.delete(cual)); bajadas.set(cual, pedido);
  }
  return bajadas.get(cual);
}

/** La misma pieza dada vuelta sobre la línea del cuello, con su lugar. */
function darVuelta(c, [x, y, ancho, alto], cuello) {
  const otra = lienzoDe(ancho, alto); otra.setTransform(-1, 0, 0, 1, ancho, 0); otra.drawImage(c.canvas, 0, 0); otra.setTransform(1, 0, 0, 1, 0, 0); return { c: otra, lugar: [Math.round(2 * cuello - x - ancho), y, ancho, alto] };
}

async function pintada(d, nombre, tintes, sombra, enChico, alReves = false) {
  const clave = [d.carpeta, enChico ? 'chica' : 'grande', nombre, ...tintes.flat(), sombra, alReves].join('|');
  if (!pintadas.has(clave)) {
    const hacer = (async () => {
      const { color, clases, lugar: suyo } = await traer(d, nombre, enChico); let lugar = suyo; let c = lienzoDe(lugar[2], lugar[3]);
      c.putImageData(tintes.length ? colorear(color, clases, tintes.map(([grupo, tinte]) => [tabla(d, grupo, tinte), tabla(d, 'original', grupo)])) : color, 0, 0);
      if (alReves) ({ c, lugar } = darVuelta(c, lugar, CUELLO * (enChico ? 0.25 : 1))); // antes de la sombra del pelo, que no se da vuelta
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

/** Las piezas de una persona ya pintadas, de atrás para adelante. */
function piezasDe(d, { aspecto, sexo, ropa, gesto, mano }, enChico) {
  const { cuerpo, cara, piel, pelo, colorDePelo, anteojos } = aspecto;
  const fin = LARGOS.includes(pelo) ? `-${enChico ? 'normal' : cuerpo}` : ''; const delPelo = [['pelo', colorDePelo]]; const deLaCara = [['piel', piel], ['ceja', colorDePelo]]; const cabeza = (nombre) => pintada(d, nombre, deLaCara, `sombra-cabeza-${pelo}`, enChico);
  return {
    atras: pintada(d, `pelo-${pelo}-atras`, delPelo, '', enChico),
    cuerpo: pintada(d, `cuerpo-${cuerpo}`, [['piel', piel], ['tela', ropa[0]], ['tela', ropa[1]]], `sombra-cuerpo-${pelo}${fin}`, enChico, mano === 'zurda' && !LARGOS.includes(pelo)),
    ...(d.carpeta ? { cabeza: cabeza(`cabeza-${sexo}-${cara}`), cerrados: cabeza(`cerrados-${sexo}-${cara}`) } : { cabeza: cabeza(`cabeza-${sexo}-${cara}-${gesto}`) }),
    anteojos: anteojos ? pintada(d, 'anteojos', [], '', enChico) : null,
    adelante: pintada(d, `pelo-${pelo}-adelante${fin}`, delPelo, '', enChico),
  };
}

/** La persona armada y pintada, lista para mostrar. */
async function pintar(quien, { encuadre, enChico }) {
  const pilas = await Promise.all(Object.values(piezasDe(await preparar(), quien, enChico)));
  const k = enChico ? 0.25 : 1; const [x, y, ancho, alto] = ENCUADRES[encuadre].map((v) => v * k); const c = new OffscreenCanvas(Math.round(ancho), Math.round(alto)).getContext('2d');
  if (quien.mano === 'zurda' && LARGOS.includes(quien.aspecto.pelo)) c.setTransform(-1, 0, 0, 1, 2 * (CUELLO * k - x), 0);
  for (const p of pilas) if (p) c.drawImage(p.foto, p.lugar[0] - x, p.lugar[1] - y);
  return c.canvas.transferToImageBitmap();
}

/** La persona sentada en su cama, en tres partes que se mueven por separado: el pelo de atrás, el cuerpo y la cabeza (con los ojos abiertos y cerrados). Cada una con su lugar en la foto de la pieza, de 0 a 1. */
async function pintarSentada(quien, vista) {
  const d = await prepararSentado(vista); const p = Object.fromEntries(await Promise.all(Object.entries(piezasDe(d, quien, false)).map(async ([n, x]) => [n, await x]))); const [W, H] = d.medidas.foto;
  const juntar = (...pilas) => {
    const van = pilas.filter(Boolean); const x = Math.min(...van.map((q) => q.lugar[0])); const y = Math.min(...van.map((q) => q.lugar[1])); const ancho = Math.max(...van.map((q) => q.lugar[0] + q.lugar[2])) - x; const alto = Math.max(...van.map((q) => q.lugar[1] + q.lugar[3])) - y;
    const c = new OffscreenCanvas(ancho, alto).getContext('2d'); for (const q of van) c.drawImage(q.foto, q.lugar[0] - x, q.lugar[1] - y); return { foto: c.canvas.transferToImageBitmap(), lugar: [x / W, y / H, ancho / W, alto / H] };
  };
  return { atras: juntar(p.atras), cuerpo: juntar(p.cuerpo), cabeza: juntar(p.cabeza, p.anteojos, p.adelante), cerrados: juntar(p.cerrados, p.anteojos, p.adelante) };
}

// Los pedidos van en orden, en dos filas: las copias en chico no esperan a que bajen las piezas del retrato. El que quedó viejo, porque para el mismo lugar ya se pidió otra persona, no se pinta.
const ultimos = new Map(); const filas = { grande: Promise.resolve(), chico: Promise.resolve() };
async function atender({ id, lugar, quien, como, que }) {
  try {
    if (que === 'sentada') { const partes = await pintarSentada(quien, como.vista); postMessage({ id, dato: partes }, Object.values(partes).map((p) => p.foto)); return; }
    if (que === 'preparar') { const { curvas } = await preparar(); postMessage({ id, dato: curvas.clubes }); return; }
    if (ultimos.get(lugar) !== id) { postMessage({ id, dato: null }); return; }
    const foto = await pintar(quien, como); postMessage({ id, dato: foto }, [foto]);
  } catch (error) { postMessage({ id, motivo: error.message }); }
}
globalThis.onmessage = ({ data }) => { if (data.lugar) ultimos.set(data.lugar, data.id); const fila = data.como?.enChico ? 'chico' : 'grande'; filas[fila] = filas[fila].then(() => atender(data)); };
