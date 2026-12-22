import { crearCliente } from '../api/cliente.js';

export function crearServicio() {
  const cliente = crearCliente();
  return { enviar: mensaje => cliente.enviar(mensaje), cerrar: () => cliente.cerrar() };
}
