// Qué golpes se pueden hacer con la pelota que llega y desde donde está parado el jugador (v0.92.0, reglas en CUANDO_SE_PUEDE de data/golpes.js). Es la misma
// regla para todos en el motor detallado: lo que se le ofrece al usuario, lo que elige su jugador y lo que elige el rival. Funciones puras.

import { CUANDO_SE_PUEDE, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO } from '../../data/golpes.js';

const CATALOGO = { recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };
const DE_LA_PELOTA = ['profundidad', 'altura', 'efecto'];

/**
 * @param {string} fase 'recepcion' | 'tercera' | 'peloteo'
 * @param {string} golpe
 * @param {{ profundidad, altura, efecto }} pelota la que llega
 * @param {{ distancia }} [posicion] dónde está parado; sin ella (los consejos del profe antes del partido) solo se mira la pelota
 */
export function sePuede(fase, golpe, pelota, posicion = null) {
  const regla = CUANDO_SE_PUEDE[fase][golpe];
  if (!regla) return true;
  if (DE_LA_PELOTA.some((dato) => regla[dato] && !regla[dato].includes(pelota[dato]))) return false;
  const { desde = 0, hasta = 1 } = regla.distancia ?? {};
  return !posicion || (posicion.distancia >= desde && posicion.distancia <= hasta);
}

/** Los golpes de la fase que se pueden hacer, como en el catálogo: `{ clave: golpe }`. Nunca queda vacío. */
export const golpesPosibles = (fase, pelota, posicion = null) => Object.fromEntries(Object.entries(CATALOGO[fase]).filter(([golpe]) => sePuede(fase, golpe, pelota, posicion)));

/** Deja en cero el peso de lo que no se puede hacer. En el motor rápido, que no tiene pelota, no cambia nada. Modifica y devuelve `pesos`. */
export function quitarImposibles(pesos, fase, sit) {
  if (!sit.pelotaQueLlega) return pesos;
  for (const golpe in pesos) if (!sePuede(fase, golpe, sit.pelotaQueLlega, sit.posicion)) pesos[golpe] = 0;
  return pesos;
}
