// La conexión con la API. Usa el trabajador de prueba, que además de los mensajes de siempre sabe armar los casos de `prueba/casos.js`.

import { crearCliente } from '../../../api/cliente.js';

const INTENTOS = 2; // el motor son muchos archivos: si uno no baja la primera vez, se vuelve a probar

const conectar = () => crearCliente({ trabajador: new Worker(new URL('./prueba/trabajador.js', import.meta.url), { type: 'module' }) });

let cliente = null;

/** Manda un mensaje. Un `ok: false` sale como error con su motivo, que ya viene escrito para mostrar. */
export async function enviar(tipo, datos = {}) {
  const respuesta = await cliente.enviar({ tipo, ...datos });
  if (!respuesta.ok) throw new Error(respuesta.motivo);
  return respuesta;
}

export const ver = async (pantalla) => (await enviar('ver', { pantalla })).datos;

export async function iniciar() {
  for (let intento = 1; ; intento++) {
    cliente = conectar();
    const respuesta = await cliente.enviar({ tipo: 'estado' });
    if (respuesta.ok) return;
    cliente.cerrar();
    if (intento === INTENTOS) throw new Error('No se pudo cargar el motor del juego. Revisá la conexión y probá de nuevo.');
  }
}
