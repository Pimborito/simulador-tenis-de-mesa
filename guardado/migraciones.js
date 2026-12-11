// Migraciones de la partida guardada. Cada paso lleva los datos del formato N al N+1; la clave es el formato de
// origen. Cuando cambie la forma de la partida: subir VERSION_PARTIDA (engine/carrera/partida.js) y sumar acá
// el paso que arregla las partidas viejas. Hoy no hay ninguno: el formato 1 es el primero.

export const MIGRACIONES = {
  // 1: (datos) => { ...; return datos; },   // ejemplo: pasa del formato 1 al 2
};

/**
 * Lleva `datos` del formato `desde` al formato `hasta`, aplicando los pasos en orden.
 * Falla si la partida es de un formato más nuevo que el del juego o si falta un paso.
 */
export function migrar(datos, desde, hasta, migraciones = MIGRACIONES) {
  if (desde > hasta) throw new Error(`La partida es del formato ${desde} y este juego llega hasta el ${hasta}: hace falta una versión más nueva del juego.`);
  let actual = datos;
  for (let formato = desde; formato < hasta; formato++) {
    const paso = migraciones[formato];
    if (!paso) throw new Error(`No hay migración del formato ${formato} al ${formato + 1}.`);
    actual = paso(actual) ?? actual;
    actual.version = formato + 1;
  }
  return actual;
}
