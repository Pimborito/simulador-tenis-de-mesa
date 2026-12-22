// Pasa las mallas de Club-17-fuentes.zip a archivos livianos para este prototipo.
// Uso: node convertir.mjs <carpeta descomprimida de Club-17-fuentes> <carpeta de salida>
// Cada archivo: largo de la cabecera (uint32), cabecera JSON con las piezas y sus arreglos, y los datos seguidos. Todo con gzip.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import * as T from '../lib/three.module.min.js';
import { skin } from '../escena/gesto.js';

const [, , origen, destino] = process.argv;
const json = (ruta) => JSON.parse(readFileSync(join(origen, ruta), 'utf8'));
const bin = (ruta) => readFileSync(join(origen, ruta));
const TIPOS = { f: Float32Array, i: Uint32Array, b: Int8Array, c: Uint8Array };

function guardar(nombre, mallas) {
  const cabecera = {};
  const datos = [];
  let desde = 0;
  for (const [malla, arreglos] of Object.entries(mallas)) {
    cabecera[malla] = {};
    for (const [atributo, [tipo, tamano, valores]] of Object.entries(arreglos)) {
      const crudo = Buffer.from(new TIPOS[tipo](valores).buffer);
      cabecera[malla][atributo] = { tipo, tamano, desde, cantidad: valores.length };
      const relleno = (4 - (crudo.length % 4)) % 4;
      datos.push(crudo, Buffer.alloc(relleno));
      desde += crudo.length + relleno;
    }
  }
  let texto = Buffer.from(JSON.stringify(cabecera));
  texto = Buffer.concat([texto, Buffer.alloc((4 - (texto.length % 4)) % 4, 32)]);
  const largo = Buffer.alloc(4); largo.writeUInt32LE(texto.length);
  const salida = gzipSync(Buffer.concat([largo, texto, ...datos]), { level: 9 });
  writeFileSync(join(destino, nombre), salida);
  console.log(nombre, (salida.length / 1024).toFixed(0), 'KB', Object.entries(mallas).map(([k, a]) => `${k}: ${a.indice[2].length / 3} triángulos`).join(', '));
}

// El salón. La luz va horneada en el color, con la misma cuenta que el club de GPT.
const SOL = new T.Vector3(-0.46, -0.39, 0.81).normalize();
const CONTRALUZ = new T.Vector3(0.4, 0.7, 0.54).normalize();
const MATERIAL = { pared: 0, piso: 1, tapa: 2, luz: 3 };

function luzHorneada(c, p, n, oclusion, sombra, enElPiso) {
  const base = new T.Color(`#${c.slice(0, 6)}`);
  const occ = enElPiso ? 1 : 0.24 + 0.76 * oclusion;
  const sol = Math.max(0, n.dot(SOL)) * (enElPiso ? 1 : 0.19 + 0.81 * sombra);
  const borde = Math.max(0, n.dot(CONTRALUZ)) ** 2 * 0.67;
  const ventana = Math.max(0, (Math.abs(p.x) - 4.2) * 0.32) * Math.max(0, n.x * Math.sign(p.x) + 0.2);
  const lampara = Math.max(0, 1 - Math.abs(p.y - 4.45) * 1.1) * Math.max(0, 1 - Math.abs(p.z - 3.01) * 0.46) * (0.5 + 0.5 * Math.cos((p.x - 2.75) * 2.28));
  const h = 0.48 + 0.13 * n.z;
  const rebote = 0.02 * (1 - n.z);
  let rgb = [
    (base.r * (h + sol * 1.03 + borde + ventana * 0.91 + lampara * 1.35) + rebote + 0.005) * occ,
    (base.g * (h + sol * 0.84 + borde * 0.69 + ventana * 0.52 + lampara * 0.64) + rebote * 0.64 + 0.004) * occ,
    (base.b * (0.49 + 0.19 * n.z + sol * 0.65 + borde * 0.45 + ventana * 0.23 + lampara * 0.2) + rebote * 0.55 + 0.006) * occ,
  ];
  if (c === '164497' && n.z > 0.95) rgb = [0.028, 0.092, 0.445];
  if (c === 'ecc59c' || c === 'e7b786') rgb = [0.94, 0.562, 0.329];
  if (c === 'be7545') rgb = [0.47, 0.164, 0.051];
  if (c.endsWith('L')) rgb = [1, 0.787, 0.422];
  return rgb.map((t) => Math.round(255 * Math.min(1, Math.sqrt(Math.max(0.0001, t / (0.939 + 0.225 * t))))));
}

const vacia = () => ({ posicion: [], normal: [], color: [], material: [], indice: [] });

function salon() {
  const [geometrias, piezas] = json('maqueta/geometria.json');
  const luz = bin('maqueta/sombras.bin');
  const mallas = { salon: vacia(), mesa: vacia() };
  let lugar = 0;
  for (const [clave, c, matriz, raiz] of piezas) {
    const [v, caras] = geometrias[clave];
    const cantidad = v.length / 6;
    const mia = lugar; lugar += cantidad;
    if (/^(Fondo|Jugador|Profe|Pelota|Rolo)/.test(raiz)) continue;
    const m = new T.Matrix4().set(...matriz);
    const enLaMesa = raiz.startsWith('Mesa');
    if (enLaMesa) {
      const caja = new T.Vector3(matriz[3], matriz[7], 0);
      if (caja.x > 0 || caja.y > 0) continue; // las cuatro mesas son iguales: alcanza con una
      if (c === '263959' || c === '415571') continue; // la tela de la red se dibuja aparte, calada
      m.premultiply(new T.Matrix4().makeTranslation(3.35, 2.26, 0)).premultiply(new T.Matrix4().makeRotationZ(Math.PI / 2));
    }
    const enElPiso = raiz.startsWith('Parquet');
    const malla = mallas[enLaMesa ? 'mesa' : 'salon'];
    const normales = new T.Matrix3().getNormalMatrix(m);
    const primero = malla.posicion.length / 3;
    for (const i of caras) malla.indice.push(primero + i);
    const p = new T.Vector3(); const n = new T.Vector3();
    for (let j = 0; j < cantidad; j++) {
      p.fromArray(v, j * 6).multiplyScalar(0.0001).applyMatrix4(m);
      n.fromArray(v, j * 6 + 3).applyNormalMatrix(normales);
      malla.posicion.push(p.x, p.y, p.z);
      malla.normal.push(...n.toArray().map((x) => Math.round(x * 127)));
      malla.color.push(...luzHorneada(c, p, n, luz[2 * (mia + j)] / 255, luz[2 * (mia + j) + 1] / 255, enElPiso));
      malla.material.push(c.endsWith('L') ? MATERIAL.luz : enElPiso ? MATERIAL.piso : enLaMesa && c === '164497' && n.z > 0.95 ? MATERIAL.tapa : MATERIAL.pared);
    }
  }
  guardar('salon.gz', Object.fromEntries(Object.entries(mallas).map(([k, a]) => [k, {
    posicion: ['f', 3, a.posicion], normal: ['b', 3, a.normal], color: ['c', 3, a.color], material: ['c', 1, a.material], indice: ['i', 1, a.indice] }])));
}

// El jugador: cuerpo, paleta con la mano, seis peinados y anteojos. Cada punto lleva los dos huesos que lo mueven.
const TINTES = { e89a60: 1, '03878af': 2, '105057f': 3, c77346: 4 };
const LA_PALETA = (i) => i >= 45 && i <= 51;
const SOLAPADAS = [14, 29];

function jugador() {
  const mallas = Object.fromEntries(['cuerpo', 'paleta', 'pelo0', 'pelo1', 'pelo2', 'pelo3', 'pelo4', 'pelo5', 'anteojos']
    .map((k) => [k, { posicion: [], normal: [], pigmento: [], huesos: [], tinte: [], indice: [] }]));
  for (const archivo of ['juego', 'nico', 'pelo']) {
    const [geometrias, piezas] = json(`clubes/${archivo}.json`);
    const luz = bin(`clubes/${archivo}.bin`);
    let lugar = 0;
    piezas.forEach(([clave, c, matriz], i) => {
      const [v, caras] = geometrias[clave];
      const cantidad = v.length / 6;
      const mia = lugar; lugar += cantidad;
      let destinoDeLaPieza;
      let esCabeza = true;
      const m = [...matriz];
      if (archivo === 'pelo') {
        const b = Math.round(m[3] / 3.5);
        m[3] -= 3.5 * b;
        destinoDeLaPieza = ['pelo1', 'pelo3', 'pelo4', 'pelo5', 'anteojos'][b];
      } else if (i >= 75) destinoDeLaPieza = archivo === 'juego' ? 'pelo0' : 'pelo2';
      else if (archivo === 'juego') { destinoDeLaPieza = LA_PALETA(i) ? 'paleta' : 'cuerpo'; esCabeza = false; } else return;
      const malla = mallas[destinoDeLaPieza];
      const matrizFinal = new T.Matrix4().set(...m).premultiply(new T.Matrix4().makeRotationZ((-58 * Math.PI) / 180));
      const normales = new T.Matrix3().getNormalMatrix(matrizFinal);
      const color = new T.Color(`#${c.slice(0, 6)}`);
      const primero = malla.posicion.length / 3;
      if (esCabeza || !SOLAPADAS.includes(i)) for (const x of caras) malla.indice.push(primero + x);
      const p = new T.Vector3(); const n = new T.Vector3();
      for (let j = 0; j < cantidad; j++) {
        p.fromArray(v, j * 6).multiplyScalar(0.0001).applyMatrix4(matrizFinal);
        n.fromArray(v, j * 6 + 3).applyNormalMatrix(normales);
        const huesos = esCabeza ? [3, 3, 0] : skin(i, p); // skin acomoda además el punto
        malla.posicion.push(p.x, p.y, p.z);
        malla.normal.push(...n.toArray().map((x) => Math.round(x * 127)));
        malla.pigmento.push(color.r, color.g, color.b, 0.39 + (0.61 * luz[2 * (mia + j)]) / 255);
        malla.huesos.push(...huesos);
        malla.tinte.push(esCabeza ? 0 : TINTES[c] ?? 0);
      }
    });
  }
  guardar('jugador.gz', Object.fromEntries(Object.entries(mallas).map(([k, a]) => [k, {
    posicion: ['f', 3, a.posicion], normal: ['b', 3, a.normal], pigmento: ['f', 4, a.pigmento], huesos: ['f', 3, a.huesos], tinte: ['c', 1, a.tinte], indice: ['i', 1, a.indice] }])));
}

salon();
jugador();
