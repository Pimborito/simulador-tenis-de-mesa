// Lo que usa la interfaz para hablar con el juego en un Web Worker (v0.49):
//
//   import { crearCliente } from './api/cliente.js';
//   const juego = crearCliente();                      // arranca el trabajador
//   const r = await juego.enviar({ tipo: 'nuevaPartida', arranque: 'deChico' });
//
// Es la misma puerta que api/juego.js, pero siempre con `await`: el mensaje viaja al trabajador y la respuesta vuelve copiada.

/**
 * @param {object} [op]
 * @param {Worker} [op.trabajador] uno ya armado (por defecto crea el de api/trabajador.js)
 */
export function crearCliente({ trabajador = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' }) } = {}) {
  let proximo = 1;
  const esperando = new Map();
  trabajador.onmessage = (evento) => {
    const { id, respuesta } = evento.data;
    esperando.get(id)?.(respuesta);
    esperando.delete(id);
  };
  trabajador.onerror = (error) => {
    for (const resolver of esperando.values()) resolver({ ok: false, motivo: `El motor se cayó: ${error.message}` });
    esperando.clear();
  };
  return {
    /** Manda un mensaje y espera la respuesta. */
    enviar: (mensaje) => new Promise((resolver) => { const id = proximo++; esperando.set(id, resolver); trabajador.postMessage({ id, mensaje }); }),
    cerrar: () => trabajador.terminate(),
  };
}
