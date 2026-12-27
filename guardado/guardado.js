// Guardado de la partida: lo que usan las pantallas. Junta el formato (formato.js), la compresión opcional
// (compresion.js) y un almacén (almacen.js).
//
// Ranuras: 'manual1', 'manual2', 'manual3' (las elige el usuario) y el autoguardado, que alterna entre 'autoA' y
// 'autoB': siempre se escribe sobre la más vieja, así que si una escritura se corta queda la anterior sana.
// Las vidas de prueba (v0.151.0) van siempre a 'prueba', a mano o solas, y ninguna otra puede ir ahí: así no pisan a las normales ni se cargan en su lugar.

import { empaquetar, desempaquetar, cabeceraDe } from './formato.js';
import { VIDA_DE_PRUEBA } from '../data/vidaDePrueba.js';
import { comprimir, descomprimir, esGzip, aBytes, aTexto } from './compresion.js';

export const RANURAS_MANUALES = ['manual1', 'manual2', 'manual3'];
export const RANURAS_AUTO = ['autoA', 'autoB'];
export const RANURA_DE_PRUEBA = 'prueba';
const NOTA = 'nota:';

/** Bytes de un archivo de guardado: el texto de formato.js, comprimido con gzip o no. */
async function aArchivo(texto, comprimirArchivo) {
  return comprimirArchivo ? comprimir(texto) : aBytes(texto);
}

async function deArchivo(bytes) {
  return esGzip(bytes) ? descomprimir(bytes) : aTexto(bytes);
}

/**
 * @param {object} op
 * @param {object} op.almacen uno de almacen.js
 * @param {boolean} [op.comprimir] gzip en lo que se guarda (true por defecto)
 */
export function crearGuardado({ almacen, comprimir: comprimirArchivo = true }) {
  async function guardarEn(ranura, partida) {
    if (Boolean(partida.dePrueba) !== (ranura === RANURA_DE_PRUEBA)) throw new Error(VIDA_DE_PRUEBA.motivos[partida.dePrueba ? 'ranura' : 'ranuraDePrueba']);
    const texto = empaquetar(partida);
    const bytes = await aArchivo(texto, comprimirArchivo);
    await almacen.guardar(ranura, bytes, cabeceraDe(texto));
    return { bytes: bytes.length };
  }

  /** Cabeceras de las ranuras que existen (nada de lo pesado se lee). Las notas no son partidas: no se listan. */
  const listar = async () => Object.fromEntries(Object.entries(await almacen.listar()).filter(([ranura]) => !ranura.startsWith(NOTA)));

  /** Una nota del dispositivo, fuera de las partidas (v0.116.0): un dato chico que tiene que durar aunque no haya ninguna guardada. */
  const leerNota = async (clave) => { const bytes = await almacen.leer(NOTA + clave); return bytes ? JSON.parse(aTexto(bytes)) : null; };
  const anotar = (clave, valor) => (valor === null ? almacen.borrar(NOTA + clave) : almacen.guardar(NOTA + clave, aBytes(JSON.stringify(valor)), { nota: true }));

  async function cargar(ranura) {
    const bytes = await almacen.leer(ranura);
    if (!bytes) throw new Error(`No hay una partida guardada en ${ranura}.`);
    return desempaquetar(await deArchivo(bytes));
  }

  /** La ranura de autoguardado que toca escribir: la que no existe o la más vieja. */
  async function proximaRanuraAuto() {
    const cabeceras = await listar();
    const [a, b] = RANURAS_AUTO;
    if (!cabeceras[a]) return a;
    if (!cabeceras[b]) return b;
    return cabeceras[a].fecha <= cabeceras[b].fecha ? a : b;
  }

  async function autoguardar(partida) {
    const ranura = partida.dePrueba ? RANURA_DE_PRUEBA : await proximaRanuraAuto();
    return { ranura, ...(await guardarEn(ranura, partida)) };
  }

  /** Las ranuras de las vidas normales: [ranura, cabecera]. */
  const lasNormales = async () => Object.entries(await listar()).filter(([ranura]) => ranura !== RANURA_DE_PRUEBA);

  /** La ranura con el guardado más nuevo, sin la de prueba, o null si no hay ninguna. */
  async function ultima() {
    const cabeceras = await lasNormales();
    if (!cabeceras.length) return null;
    return cabeceras.sort((x, y) => y[1].fecha - x[1].fecha)[0][0];
  }

  /**
   * Carga la última ranura de una vida normal; si está dañada (un guardado cortado), prueba con las demás, de la más nueva a la más vieja.
   * @returns {Promise<{ranura: string, partida: object}|null>}
   */
  async function cargarUltima() {
    const ranuras = (await lasNormales()).sort((x, y) => y[1].fecha - x[1].fecha).map(([r]) => r);
    for (const ranura of ranuras) {
      try {
        return { ranura, partida: await cargar(ranura) };
      } catch {
        // dañada: sigue con la siguiente
      }
    }
    return null;
  }

  /** Los bytes de un archivo de copia de seguridad (los mismos que se guardan). */
  const exportar = (partida) => aArchivo(empaquetar(partida), comprimirArchivo);

  /** La partida de un archivo de copia de seguridad. */
  const importar = async (bytes) => desempaquetar(await deArchivo(bytes));

  return { guardarEn, cargar, listar, autoguardar, ultima, cargarUltima, borrar: (r) => almacen.borrar(r), exportar, importar, leerNota, anotar };
}
