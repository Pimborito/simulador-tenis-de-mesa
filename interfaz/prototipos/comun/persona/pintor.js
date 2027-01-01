// El que pinta a la persona: corre en un trabajador aparte, así la pantalla no se frena mientras colorea punto por punto. Lo usa `persona.js`, que explica de dónde salen las piezas.
import { canasDe, conLaCabeza, encuadreDe, etapaDe } from './edad.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const json = async (ruta) => { const r = await fetch(aca(ruta)); if (!r.ok) throw new Error(`No se pudo bajar ${ruta}`); return r.json(); };
const LARGOS = ['melena', 'largo', 'trenzas', 'rulosLargos']; // caen sobre los hombros: la pieza de adelante cambia con el cuerpo
const CUELLO = 505; // dónde cae, de 0 a 1000: a un zurdo se le da vuelta el cuerpo sobre esa línea y la paleta queda en la otra mano. Con el pelo largo, que cae por delante y se recorta contra la paleta, se da vuelta toda la persona
const GUARDADAS = 90; // cuántas piezas ya pintadas se recuerdan

let datos; let deLasEdades; let chicas; const sentados = new Map(); // las piezas de la persona sentada en su cama, por forma de pantalla (`celular` o `pc`): otra carpeta con lo mismo adentro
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
/** Lo que cambia con la edad y de entrenador (`edades/`): los cuerpos, las caras, las barbas y las formas de los pelos largos. Los peinados, los anteojos y sus sombras son los de siempre, corridos con la cabeza. */
function prepararEdades() {
  deLasEdades ??= Promise.all([preparar(), json('edades/medidas.json')]).then(([base, medidas]) => ({ base, e: { carpeta: 'edades/', medidas, curvas: base.curvas, tablas: base.tablas } }));
  deLasEdades.catch(() => { deLasEdades = null; }); return deLasEdades;
}
function prepararSentado(vista) {
  if (!sentados.has(vista)) {
    const carpeta = `sentado/${vista}/`; const pedido = Promise.all([json(`${carpeta}medidas.json`), json('sentado/curvas.json')]).then(([medidas, curvas]) => ({ carpeta, medidas, curvas, tablas: new Map() }));
    pedido.catch(() => sentados.delete(vista)); sentados.set(vista, pedido);
  }
  return sentados.get(vista);
}

/** Las medidas de una carpeta de piezas. */
const preparada = async (carpeta) => (carpeta === 'edades/' ? (await prepararEdades()).e : prepararSentado(carpeta.split('/')[1]));

/** De los 33 puntos de una curva a los 256 niveles de luz. */
function tabla(d, grupo, clave) {
  const nombre = `${grupo}/${clave}`;
  if (!d.tablas.has(nombre)) {
    const [color, canoso] = clave.split('~'); // `castanio~0.4`: con canas, una parte del color de las canas
    if (canoso) { // primero pierde el color y después se aclara: si no, un castaño queda rosado
      const [suyo, canas] = [tabla(d, grupo, color), tabla(d, grupo, 'canas')]; const gris = (i) => { const k = i - (i % 3); return suyo[k] * 0.3 + suyo[k + 1] * 0.59 + suyo[k + 2] * 0.11; }; const pierde = Math.min(1, canoso * 1.3);
      d.tablas.set(nombre, suyo.map((v, i) => { const palido = v + (gris(i) - v) * pierde; return palido + (canas[i] - palido) * canoso; })); return d.tablas.get(nombre);
    }
    const puntos = d.curvas[grupo][color]; if (!puntos) throw new Error(`No hay curva de ${nombre}`);
    d.tablas.set(nombre, Float32Array.from({ length: 768 }, (_, i) => { const t = Math.floor(i / 3) / 8; const k = Math.min(31, Math.floor(t)); return puntos[k][i % 3] + (puntos[k + 1][i % 3] - puntos[k][i % 3]) * (t - k); }));
  }
  return d.tablas.get(nombre);
}

const matiz = (es, era, cuanto) => 1 + (Math.min(1.5, Math.max(0.6, (es + 16) / (era + 16))) - 1) * cuanto;
/** En el pelo canoso los reflejos de color se notan demasiado: va una parte. */
const reflejoDe = (tinte) => (tinte === 'canas' ? 0.25 : 1 - 0.75 * Number(tinte.split('~')[1] ?? 0));

/**
 * Pinta una pieza. `tintes` va en el orden de las clases (rojo, verde, azul): el color que toca a esa luz, el que tenía y cuánto del reflejo se conserva. Lo que el punto se aparta del suyo (un reflejo más cálido o más frío) queda.
 * Lo que no es de ninguna clase queda como salió.
 */
function colorear(color, clases, tintes) {
  const o = new Uint8ClampedArray(color.data); const m = clases.data;
  for (let i = 0; i < o.length; i += 4) {
    if (!o[i + 3]) continue;
    let r = 0; let g = 0; let b = 0; let suma = 0; const luz = Math.min(255, Math.round(o[i] * 0.3 + o[i + 1] * 0.59 + o[i + 2] * 0.11)) * 3;
    for (let k = 0; k < tintes.length; k++) {
      const w = m[i + k] > 12 ? m[i + k] / 255 : 0; if (!w) continue;
      const [nuevo, viejo, q] = tintes[k]; r += nuevo[luz] * matiz(o[i], viejo[luz], q) * w; g += nuevo[luz + 1] * matiz(o[i + 1], viejo[luz + 1], q) * w; b += nuevo[luz + 2] * matiz(o[i + 2], viejo[luz + 2], q) * w; suma += w;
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
    const pedido = Promise.all([pixeles(`${d.carpeta}piezas/${nombre}.webp`), sombra || nombre === 'anteojos' || nombre.startsWith('adelante-') ? null : pixeles(`${d.carpeta}piezas/${nombre}-clases.webp`)]).then(([color, clases]) => ({ color, clases, lugar }));
    pedido.catch(() => bajadas.delete(cual)); bajadas.set(cual, pedido);
  }
  return bajadas.get(cual);
}

/** La misma pieza dada vuelta sobre la línea del cuello, con su lugar. */
function darVuelta(c, [x, y, ancho, alto], cuello) {
  const otra = lienzoDe(ancho, alto); otra.setTransform(-1, 0, 0, 1, ancho, 0); otra.drawImage(c.canvas, 0, 0); otra.setTransform(1, 0, 0, 1, 0, 0); return { c: otra, lugar: [Math.round(2 * cuello - x - ancho), y, ancho, alto] };
}

/**
 * Una pieza pintada, con su lugar. `mapa`: si va pegada a la cabeza, cuánto se achica y se corre. `sombra`: la que le hace el pelo, `{ d, nombre, mapa }`. `forma`: la silueta que la recorta, `[carpeta, nombre]`.
 */
async function pintada(d, nombre, tintes, { sombra = null, forma = null, mapa = null, enChico = false, alReves = false } = {}) {
  const clave = [d.carpeta, enChico ? 'chica' : 'grande', nombre, ...tintes.flat(), sombra?.nombre, sombra?.mapa, forma, mapa, alReves].join('|');
  if (!pintadas.has(clave)) {
    const hacer = (async () => {
      const { color, clases, lugar: suyo } = await traer(d, nombre, enChico); let lugar = suyo; let c = lienzoDe(lugar[2], lugar[3]);
      c.putImageData(tintes.length ? colorear(color, clases, tintes.map(([grupo, tinte]) => [tabla(d, grupo, tinte), tabla(d, 'original', grupo), reflejoDe(tinte)])) : color, 0, 0);
      if (alReves) ({ c, lugar } = darVuelta(c, lugar, CUELLO * (enChico ? 0.25 : 1))); // antes de la sombra del pelo, que no se da vuelta
      // una forma hecha sobre la figura joven (`forma[2]`) recorta antes de correr la pieza con la cabeza; una de la edad, que ya está en su lugar, después
      const recortar = async (cual) => { const f = await traer({ carpeta: cual[0], medidas: (await preparada(cual[0])).medidas }, cual[1], false); const suya = lienzoDe(f.color.width, f.color.height); suya.putImageData(f.color, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(suya.canvas, f.lugar[0] - lugar[0], f.lugar[1] - lugar[1]); };
      if (forma?.[2]) await recortar(forma);
      if (mapa) { lugar = conLaCabeza(mapa, lugar); const otra = lienzoDe(Math.ceil(lugar[2]), Math.ceil(lugar[3])); otra.imageSmoothingQuality = 'high'; otra.drawImage(c.canvas, 0, 0, lugar[2], lugar[3]); c = otra; lugar = [lugar[0], lugar[1], c.canvas.width, c.canvas.height]; }
      if (forma && !forma[2]) await recortar(forma);
      if (sombra && (enChico ? sombra.d.medidas.chicas[sombra.nombre] : sombra.d.medidas.sombras[sombra.nombre.slice(7)])) {
        const s = await traer(sombra.d, sombra.nombre, enChico); const suya = lienzoDe(s.color.width, s.color.height); suya.putImageData(s.color, 0, 0); const silueta = lienzoDe(lugar[2], lugar[3]); silueta.drawImage(c.canvas, 0, 0); const donde = conLaCabeza(sombra.mapa, s.lugar);
        c.globalCompositeOperation = 'multiply'; c.drawImage(suya.canvas, donde[0] - lugar[0], donde[1] - lugar[1], donde[2], donde[3]); c.globalCompositeOperation = 'destination-in'; c.drawImage(silueta.canvas, 0, 0);
      }
      return { foto: c.canvas, lugar };
    })();
    hacer.catch(() => pintadas.delete(clave)); pintadas.set(clave, hacer);
    if (pintadas.size > GUARDADAS) pintadas.delete(pintadas.keys().next().value);
  }
  return pintadas.get(clave);
}

/** Los colores que van en cada parte, en el orden de las clases. */
function tintesDe({ aspecto: { piel, colorDePelo }, ropa, edad }) {
  const canas = canasDe(edad); const cabello = canas && colorDePelo !== 'canas' ? `${colorDePelo}~${canas.toFixed(2)}` : colorDePelo;
  return { pelo: [['pelo', cabello]], cara: [['piel', piel], ['ceja', cabello]], cuerpo: [['piel', piel], ['tela', ropa[0]], ['tela', ropa[1]]] };
}

/** Las piezas de una persona ya pintadas, de atrás para adelante. */
function piezasDe(d, quien, enChico) {
  const { aspecto: { cuerpo, cara, pelo, anteojos }, sexo, gesto, mano } = quien; const tintes = tintesDe(quien); const largo = LARGOS.includes(pelo); const fin = largo ? `-${enChico ? 'normal' : cuerpo}` : '';
  const cabeza = (nombre) => pintada(d, nombre, tintes.cara, { sombra: { d, nombre: `sombra-cabeza-${pelo}` }, enChico });
  return {
    atras: pintada(d, `pelo-${pelo}-atras`, tintes.pelo, { enChico }),
    cuerpo: pintada(d, `cuerpo-${cuerpo}`, tintes.cuerpo, { sombra: { d, nombre: `sombra-cuerpo-${pelo}${fin}` }, enChico, alReves: mano === 'zurda' && !largo }),
    ...(d.carpeta ? { cabeza: cabeza(`cabeza-${sexo}-${cara}`), cerrados: cabeza(`cerrados-${sexo}-${cara}`) } : { cabeza: cabeza(`cabeza-${sexo}-${cara}-${gesto}`) }),
    anteojos: anteojos ? pintada(d, 'anteojos', [], { enChico }) : null,
    adelante: pintada(d, `pelo-${pelo}-adelante${fin}`, tintes.pelo, { enChico }),
  };
}

/**
 * Lo mismo a otra edad, con barba o de entrenador. Los peinados, los anteojos y sus sombras salen de `base`, sobre la figura joven, y van corridos con la cabeza; lo que cambia, de `e`.
 * @param {{ base: object, e: object, sentada?: boolean, parpadea?: boolean }} de sentada: las piezas son las de una pantalla, sin gesto; parpadea: trae además los ojos cerrados
 */
function piezasConEdad({ base, e, sentada = false, parpadea = false }, quien, etapa) {
  const { aspecto: { cuerpo, cara, pelo, anteojos, barba }, sexo, gesto, mano, entrenador } = quien; const tintes = tintesDe(quien); const largo = LARGOS.includes(pelo); const mapa = e.medidas.cabeza[etapa] ?? null;
  const rol = `${etapa}${entrenador && !sentada ? '-entrenador' : ''}`; const deE = (n) => (n in e.medidas.piezas ? e : base); const cuerpoSuyo = `cuerpo-${rol}-${cuerpo}`; const conPlanilla = largo && entrenador && !sentada;
  const suCabeza = (n) => { const con = `${n}-${etapa}-${sexo}-${cara}${sentada ? '' : '-sonriente'}`; const suya = con in e.medidas.piezas; return pintada(suya ? e : base, suya ? con : `${n}-${sexo}-${cara}${sentada ? '' : `-${gesto}`}`, tintes.cara, { sombra: { d: base, nombre: `sombra-cabeza-${pelo}`, mapa } }); };
  const forma = [`adelante-${rol}-${pelo}-${cuerpo}`, `adelante-${rol}-${pelo}`, ...(sentada ? [`adelante-joven-${pelo}`] : [])].find((n) => n in e.medidas.piezas); // en la oficina, el pelo corto usa la forma del joven
  return {
    atras: pintada(base, `pelo-${pelo}-atras`, tintes.pelo, { mapa }),
    cuerpo: pintada(deE(cuerpoSuyo), cuerpoSuyo in e.medidas.piezas ? cuerpoSuyo : `cuerpo-${cuerpo}`, tintes.cuerpo, { sombra: { d: conPlanilla ? e : base, nombre: conPlanilla ? `sombra-entrenador-${pelo}` : `sombra-cuerpo-${pelo}${largo ? `-${cuerpo}` : ''}`, mapa }, alReves: mano === 'zurda' && !largo && !sentada }),
    cabeza: suCabeza('cabeza'), ...(parpadea ? { cerrados: suCabeza('cerrados') } : {}),
    barba: conBarba(quien) && etapa !== 'chico' ? pintada(e, `barba-${etapa}-${cara}-${barba}`, tintes.pelo) : null,
    anteojos: anteojos ? pintada(base, 'anteojos', [], { mapa }) : null,
    adelante: forma ? pintada(base, `pelo-${pelo}-atras`, tintes.pelo, { mapa, forma: [e.carpeta, forma, sentada && forma.startsWith('adelante-joven-')] }) : pintada(base, `pelo-${pelo}-adelante${largo ? `-${cuerpo}` : ''}`, tintes.pelo, { mapa }),
  };
}
const conBarba = ({ aspecto: { barba } }) => Boolean(barba) && barba !== 'ninguna';

/** La persona armada y pintada, lista para mostrar. En chico, siempre la figura joven. */
async function pintar(quien, { encuadre, enChico }) {
  const etapa = enChico ? 'joven' : etapaDe(quien.edad); const deSiempre = enChico || (etapa === 'joven' && !quien.entrenador && !conBarba(quien));
  const pilas = await Promise.all(Object.values(deSiempre ? piezasDe(await preparar(), quien, enChico) : piezasConEdad(await prepararEdades(), quien, etapa)));
  const { ver, sale: [ancho, alto] } = encuadreDe(encuadre, etapa, deSiempre ? null : (await prepararEdades()).e.medidas.cabeza[etapa]); const k = enChico ? 0.25 : 1; const [x, y] = ver.map((v) => v * k); const agranda = ancho / ver[2];
  const c = new OffscreenCanvas(Math.round(ancho * k), Math.round(alto * k)).getContext('2d'); c.imageSmoothingQuality = 'high'; const daVuelta = quien.mano === 'zurda' && LARGOS.includes(quien.aspecto.pelo);
  c.setTransform(daVuelta ? -agranda : agranda, 0, 0, agranda, daVuelta ? (2 * CUELLO * k - x) * agranda : -x * agranda, -y * agranda);
  for (const p of pilas) if (p) c.drawImage(p.foto, p.lugar[0], p.lugar[1]);
  return c.canvas.transferToImageBitmap();
}

/** La persona en su lugar de una pantalla, en partes que se dibujan por separado: el pelo de atrás, el cuerpo y la cabeza (sentada, con los ojos abiertos y cerrados). Cada una con su lugar en la foto de la pieza, de 0 a 1. */
async function pintarSentada(quien, { vista, lugar }) {
  // En la habitación, la figura joven tiene sus piezas y las otras edades van aparte; en la oficina y en el patio está todo junto. Parada en el patio no parpadea.
  const junto = lugar !== 'cuarto'; const parpadea = lugar !== 'patio'; const d = await prepararSentado(junto ? `${lugar}-${vista}` : vista); const etapa = etapaDe(quien.edad); const deSiempre = !junto && etapa === 'joven' && !conBarba(quien);
  const piezas = deSiempre ? piezasDe(d, quien, false) : piezasConEdad({ base: d, e: junto ? d : await prepararSentado(`cuarto-${vista}`), sentada: true, parpadea }, quien, etapa);
  const p = Object.fromEntries(await Promise.all(Object.entries(piezas).map(async ([n, x]) => [n, await x]))); const [W, H] = d.medidas.foto;
  const juntar = (...pilas) => {
    const van = pilas.filter(Boolean); const x = Math.floor(Math.min(...van.map((q) => q.lugar[0]))); const y = Math.floor(Math.min(...van.map((q) => q.lugar[1]))); const ancho = Math.ceil(Math.max(...van.map((q) => q.lugar[0] + q.lugar[2]))) - x; const alto = Math.ceil(Math.max(...van.map((q) => q.lugar[1] + q.lugar[3]))) - y;
    const c = new OffscreenCanvas(ancho, alto).getContext('2d'); for (const q of van) c.drawImage(q.foto, q.lugar[0] - x, q.lugar[1] - y); return { foto: c.canvas.transferToImageBitmap(), lugar: [x / W, y / H, ancho / W, alto / H] };
  };
  return { atras: juntar(p.atras), cuerpo: juntar(p.cuerpo), cabeza: juntar(p.cabeza, p.barba, p.anteojos, p.adelante), ...(p.cerrados ? { cerrados: juntar(p.cerrados, p.barba, p.anteojos, p.adelante) } : {}) };
}

// Los pedidos van en orden, en dos filas: las copias en chico no esperan a que bajen las piezas del retrato. El que quedó viejo, porque para el mismo lugar ya se pidió otra persona, no se pinta.
const ultimos = new Map(); const filas = { grande: Promise.resolve(), chico: Promise.resolve() };
async function atender({ id, lugar, quien, como, que }) {
  try {
    if (que === 'sentada') { const partes = await pintarSentada(quien, como); postMessage({ id, dato: partes }, Object.values(partes).map((p) => p.foto)); return; }
    if (que === 'preparar') { const { curvas } = await preparar(); postMessage({ id, dato: curvas.clubes }); return; }
    if (ultimos.get(lugar) !== id) { postMessage({ id, dato: null }); return; }
    const foto = await pintar(quien, como); postMessage({ id, dato: foto }, [foto]);
  } catch (error) { postMessage({ id, motivo: error.message }); }
}
globalThis.onmessage = ({ data }) => { if (data.lugar) ultimos.set(data.lugar, data.id); const fila = data.como?.enChico ? 'chico' : 'grande'; filas[fila] = filas[fila].then(() => atender(data)); };
