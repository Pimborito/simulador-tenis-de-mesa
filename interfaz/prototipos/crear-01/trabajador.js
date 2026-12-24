// El trabajador de esta pantalla: la puerta de la API y, además, `sortear`, que crea una vida cualquiera en otra partida solo para ver a quién inventa el juego. La de verdad no se toca.

import { crearJuego } from '../../../api/juego.js';

const juego = crearJuego();
const propios = {
  async sortear() {
    const { ok, motivo, estado } = await crearJuego().enviar({ tipo: 'nuevaPartida', semilla: Math.floor(Math.random() * 1e9), arranque: 'deAdolescente' });
    return ok ? { ok, persona: estado.persona } : { ok, motivo };
  },
};
globalThis.onmessage = async ({ data: { id, mensaje } }) => {
  let respuesta;
  try { respuesta = await (propios[mensaje.tipo]?.(mensaje) ?? juego.enviar(mensaje)); } catch (error) { respuesta = { ok: false, motivo: error.message }; }
  globalThis.postMessage({ id, respuesta });
};
