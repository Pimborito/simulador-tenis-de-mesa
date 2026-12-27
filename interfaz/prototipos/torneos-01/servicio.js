// La conexión con la API. La pone quien abre la laptop: el juego, con la partida de verdad, o la prueba, con sus casos.

let servicio = null;
/** @param {{ enviar: Function, ver: Function }} cual el de `comun/servicio.js` */
export function conectar(cual) { servicio = cual; }
export const enviar = (...datos) => servicio.enviar(...datos);
export const ver = (pantalla) => servicio.ver(pantalla);
/** Una pantalla con lo que se eligió en ella; lo que está sin elegir no se manda. */
export const verCon = async (pantalla, elegido) => (await enviar('ver', { pantalla, ...Object.fromEntries(Object.entries(elegido).filter(([, valor]) => valor)) })).datos;
