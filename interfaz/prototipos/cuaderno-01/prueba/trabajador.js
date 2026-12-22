// El trabajador de la prueba: la misma puerta de la API, más el mensaje `caso` { clave }, que cambia la partida por la de `casos.js`.

import { crearJuego } from '../../../../api/juego.js';
import { crearPartida } from '../../../../engine/carrera/partida.js';
import { planDelProfe } from '../../../../engine/carrera/planDelProfe.js';
import { CASOS } from './casos.js';

const NICO = { semilla: 3, zona: 'berazategui', estilo: 'atacante', arranque: 'deAdolescente', nombre: 'Nico', familia: 'media', sexo: 'm' };

let juego = crearJuego();

function abrirCaso({ clave }) {
  const caso = CASOS.find((c) => c.clave === clave);
  if (!caso) return { ok: false, motivo: `No existe el caso "${clave}"` };
  const partida = crearPartida(NICO);
  caso.preparar(partida, { planDelProfe });
  juego = crearJuego({ partida });
  return juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
}

globalThis.onmessage = async ({ data: { id, mensaje } }) => {
  let respuesta;
  try { respuesta = await (mensaje.tipo === 'caso' ? abrirCaso(mensaje) : juego.enviar(mensaje)); } catch (error) { respuesta = { ok: false, motivo: error.message }; }
  globalThis.postMessage({ id, respuesta });
};
