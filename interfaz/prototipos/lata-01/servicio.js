// La conexión con la API, con el trabajador que arma los casos de `prueba/casos.js`.
// El préstamo se firma hoy y la plata entra al avanzar la semana. La API no dice cuál quedó firmado (pedido al motor del 22/12/2026): mientras tanto se recuerda acá.

import { crearServicio } from '../comun/servicio.js';

const servicio = crearServicio(new URL('./prueba/trabajador.js', import.meta.url));
let firmado = null;

export const { iniciar, ver } = servicio;
export const prestamoFirmado = () => firmado;

export async function enviar(tipo, datos = {}) {
  const respuesta = await servicio.enviar(tipo, datos);
  if (tipo === 'prestamo') firmado = datos.monto ? { origen: datos.origen, monto: datos.monto } : null;
  if (tipo === 'caso' || tipo === 'jugarSemana') firmado = null;
  return respuesta;
}
