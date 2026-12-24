// La conexión con la API. La pone quien abre la laptop: el juego, con la partida de verdad, o la prueba, con sus casos.

let servicio = null;
/** @param {{ enviar: Function, ver: Function }} cual el de `comun/servicio.js` */
export function conectar(cual) { servicio = cual; }
export const enviar = (...datos) => servicio.enviar(...datos);
export const ver = (pantalla) => servicio.ver(pantalla);
