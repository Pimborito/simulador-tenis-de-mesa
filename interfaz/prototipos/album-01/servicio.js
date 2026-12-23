// La conexión con la API, con el trabajador que arma los casos de `prueba/casos.js`.

import { crearServicio } from '../comun/servicio.js';

const servicio = crearServicio(new URL('./prueba/trabajador.js', import.meta.url));

export const { iniciar, enviar } = servicio;
/** @param {string} pantalla @param {object} [filtro] lo que acepte esa pantalla, por ejemplo `rivalId` en `torneosJugados` */
export const ver = async (pantalla, filtro = {}) => (await enviar('ver', { pantalla, ...filtro })).datos;
