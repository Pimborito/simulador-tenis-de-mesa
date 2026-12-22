// Lee los archivos de recursos/ (ver preparar/convertir.mjs) y arma las geometrías.
import * as T from '../lib/three.module.min.js';

const TIPOS = { f: Float32Array, i: Uint32Array, b: Int8Array, c: Uint8Array };
const NOMBRES = { posicion: 'position', normal: 'normal' };
const NORMALIZADOS = new Set(['b']);

export async function leerMallas(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`No se pudo bajar ${url.pathname.split('/').pop()}`);
  const datos = await new Response(respuesta.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const largo = new DataView(datos).getUint32(0, true);
  const cabecera = JSON.parse(new TextDecoder().decode(new Uint8Array(datos, 4, largo)));
  const base = 4 + largo;
  return Object.fromEntries(Object.entries(cabecera).map(([malla, arreglos]) => {
    const g = new T.BufferGeometry();
    for (const [atributo, { tipo, tamano, desde, cantidad }] of Object.entries(arreglos)) {
      const valores = new TIPOS[tipo](datos, base + desde, cantidad);
      if (atributo === 'indice') g.setIndex(new T.BufferAttribute(valores, 1));
      else g.setAttribute(NOMBRES[atributo] ?? atributo, new T.BufferAttribute(valores, tamano, NORMALIZADOS.has(tipo) || atributo === 'color'));
    }
    return [malla, g];
  }));
}
