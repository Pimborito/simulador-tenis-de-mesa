// La API en un Web Worker (v0.49): la interfaz no se traba mientras el motor juega una semana (que tarda ~0,4 s). El trabajador
// recibe `{ id, mensaje }`, lo pasa a la puerta única y contesta `{ id, respuesta }`. Se usa a través de api/cliente.js.
// `atendedor` es la parte pura (sin Worker), así que se prueba en Node.

import { crearJuego } from './juego.js';
import { crearGuardado } from '../guardado/guardado.js';
import { crearAlmacenIndexedDB, crearAlmacenEnMemoria } from '../guardado/almacen.js';

/** Arma un juego con guardado y devuelve la función que atiende los pedidos del cliente. */
export function atendedor({ almacen } = {}) {
  const juego = crearJuego({ guardado: crearGuardado({ almacen: almacen ?? crearAlmacenEnMemoria() }) });
  return async ({ id, mensaje }) => ({ id, respuesta: await juego.enviar(mensaje) });
}

// Dentro de un Worker del navegador: el guardado va a IndexedDB.
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const atender = atendedor({ almacen: crearAlmacenIndexedDB() });
  globalThis.onmessage = async (evento) => globalThis.postMessage(await atender(evento.data));
}
