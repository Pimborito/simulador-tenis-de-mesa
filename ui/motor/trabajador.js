// El trabajador (Web Worker) de la sesión de juego (v0.46): corre el motor real en segundo plano para que la pantalla no se
// congele al jugar semanas. Recibe { id, mensaje } y responde { id, ok, respuesta } o { id, ok: false, error }.
// El primer mensaje es { tipo: 'iniciar', semilla, avanzar } (la partida de muestra); los demás los atiende la sesión.

import { crearSesion, partidaDeMuestra, atender } from './sesion.js';

let sesion = null;

self.onmessage = ({ data: { id, mensaje } }) => {
  try {
    if (mensaje.tipo === 'iniciar') {
      sesion = crearSesion(partidaDeMuestra(mensaje.semilla, mensaje.avanzar));
      self.postMessage({ id, ok: true, respuesta: atender(sesion, { tipo: 'vista', pantalla: 'inicio' }) });
      return;
    }
    if (!sesion) throw new Error('La partida no empezó');
    self.postMessage({ id, ok: true, respuesta: atender(sesion, mensaje) });
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message ?? error) });
  }
};
