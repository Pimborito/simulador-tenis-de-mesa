// Almacenes de partidas guardadas. Los dos tienen la misma interfaz (todo asíncrono):
//   guardar(ranura, bytes, cabecera)  escribe los bytes y su cabecera juntos
//   leer(ranura)                      los bytes, o null si no hay
//   listar()                          { ranura: cabecera } de las ranuras que existen, sin leer los bytes
//   borrar(ranura)
// Uno es el real, con IndexedDB (navegador); el otro está en memoria y sirve para las pruebas en Node.

/** Almacén en memoria. */
export function crearAlmacenEnMemoria() {
  const partidas = new Map();
  const cabeceras = new Map();
  return {
    async guardar(ranura, bytes, cabecera) {
      partidas.set(ranura, bytes);
      cabeceras.set(ranura, cabecera);
    },
    async leer(ranura) {
      return partidas.get(ranura) ?? null;
    },
    async listar() {
      return Object.fromEntries(cabeceras);
    },
    async borrar(ranura) {
      partidas.delete(ranura);
      cabeceras.delete(ranura);
    },
  };
}

const PARTIDAS = 'partidas';
const CABECERAS = 'cabeceras';

/** Envuelve un pedido de IndexedDB en una promesa. */
const esperar = (pedido) => new Promise((ok, mal) => { pedido.onsuccess = () => ok(pedido.result); pedido.onerror = () => mal(pedido.error); });
const terminar = (transaccion) => new Promise((ok, mal) => { transaccion.oncomplete = () => ok(); transaccion.onerror = () => mal(transaccion.error); transaccion.onabort = () => mal(transaccion.error ?? new Error('Se canceló la escritura.')); });

/**
 * Almacén en IndexedDB: un depósito para los bytes de cada partida y otro, chico, para sus cabeceras, así listar
 * las ranuras no lee las partidas. Guardar escribe los dos en una sola transacción: o quedan los dos o ninguno.
 * @param {string} nombre nombre de la base
 * @param {IDBFactory} [indexedDBDelNavegador]
 */
export function crearAlmacenIndexedDB(nombre = 'simulador-tenis-de-mesa', indexedDBDelNavegador = globalThis.indexedDB) {
  let abierta = null;
  function base() {
    abierta ??= new Promise((ok, mal) => {
      const pedido = indexedDBDelNavegador.open(nombre, 1);
      pedido.onupgradeneeded = () => {
        pedido.result.createObjectStore(PARTIDAS);
        pedido.result.createObjectStore(CABECERAS);
      };
      pedido.onsuccess = () => ok(pedido.result);
      pedido.onerror = () => mal(pedido.error);
    });
    return abierta;
  }
  return {
    async guardar(ranura, bytes, cabecera) {
      const t = (await base()).transaction([PARTIDAS, CABECERAS], 'readwrite');
      t.objectStore(PARTIDAS).put(bytes, ranura);
      t.objectStore(CABECERAS).put(cabecera, ranura);
      await terminar(t);
    },
    async leer(ranura) {
      const t = (await base()).transaction(PARTIDAS, 'readonly');
      return (await esperar(t.objectStore(PARTIDAS).get(ranura))) ?? null;
    },
    async listar() {
      const t = (await base()).transaction(CABECERAS, 'readonly');
      const almacen = t.objectStore(CABECERAS);
      const [claves, valores] = await Promise.all([esperar(almacen.getAllKeys()), esperar(almacen.getAll())]);
      return Object.fromEntries(claves.map((c, i) => [c, valores[i]]));
    },
    async borrar(ranura) {
      const t = (await base()).transaction([PARTIDAS, CABECERAS], 'readwrite');
      t.objectStore(PARTIDAS).delete(ranura);
      t.objectStore(CABECERAS).delete(ranura);
      await terminar(t);
    },
  };
}
