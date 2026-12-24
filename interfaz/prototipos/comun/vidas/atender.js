// El trabajador de las pantallas que juegan una vida guardada (portada, crear y habitación): la puerta de la API con el guardado del navegador.
import { crearJuego } from '../../../../api/juego.js';
import { crearAlmacenIndexedDB } from '../../../../guardado/almacen.js';
import { crearGuardado } from '../../../../guardado/guardado.js';

const BASE = 'una-vida-de-mesa-prototipos'; // aparte de la del juego publicado: borrar una vida acá no toca nada de allá

/** @param {Record<string, (mensaje: object) => Promise<object>>} [propios] mensajes que solo entiende una pantalla */
export function atender(propios = {}) {
  const juego = crearJuego({ guardado: crearGuardado({ almacen: crearAlmacenIndexedDB(BASE) }) });
  globalThis.onmessage = async ({ data: { id, mensaje } }) => {
    let respuesta;
    try { respuesta = await (propios[mensaje.tipo]?.(mensaje) ?? juego.enviar(mensaje)); } catch (error) { respuesta = { ok: false, motivo: error.message }; }
    globalThis.postMessage({ id, respuesta });
  };
}
