// La conexión de un prototipo con la API. Cada uno trae su trabajador de prueba, que además de los mensajes de siempre arma sus casos.

import { crearCliente } from '../../../api/cliente.js';

const INTENTOS = 2; // el motor son muchos archivos: si uno no baja la primera vez, se vuelve a probar

/** @param {URL} trabajador dónde está el trabajador del prototipo */
export function crearServicio(trabajador) {
  let cliente = null;

  /** Manda un mensaje. Un `ok: false` sale como error con su motivo, que ya viene escrito para mostrar. */
  async function enviar(tipo, datos = {}) {
    const respuesta = await cliente.enviar({ tipo, ...datos });
    if (respuesta.ok === false) throw new Error(respuesta.motivo);
    return respuesta;
  }

  async function iniciar() {
    for (let intento = 1; ; intento++) {
      cliente = crearCliente({ trabajador: new Worker(trabajador, { type: 'module' }) });
      const respuesta = await cliente.enviar({ tipo: 'estado' });
      if (respuesta.ok) return;
      cliente.cerrar();
      if (intento === INTENTOS) throw new Error('No se pudo cargar el motor del juego. Revisá la conexión y probá de nuevo.');
    }
  }

  return { iniciar, enviar, ver: async (pantalla) => (await enviar('ver', { pantalla })).datos };
}
