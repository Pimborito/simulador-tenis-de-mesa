// Lo bien que le sale a una recepción el saque que llega, en el motor detallado (v0.62.1). Sin tabla: se calcula con las reglas de
// `AFINIDAD_DE_RECEPCION` (data/golpes.js) sobre la pelota. Positivo = le conviene (menos error, más calidad); negativo = le cuesta.
// Funciones puras: no gastan azar.

import { AFINIDAD_DE_RECEPCION } from '../../data/golpes.js';
import { limitar } from '../util.js';

/** Lo más que ayuda o estorba una pelota (los 4 saques de siempre llegaban a ±0.35 en la tabla vieja). */
const TOPE_A_FAVOR = 0.4;
const TOPE_EN_CONTRA = -0.45;

/**
 * @param {string} recepcion clave de RECEPCIONES_DETALLADAS
 * @param {{ efecto, intensidad, velocidad, profundidad }} pelota la que llega (una `pelota` del motor o el descriptor de un saque)
 */
export function efectividadDeRecepcion(recepcion, pelota) {
  const a = AFINIDAD_DE_RECEPCION[recepcion];
  const intensidad = pelota.intensidad ?? 0;
  let e = a.velocidad * (pelota.velocidad - 0.4);
  e += a[pelota.profundidad === 'corta' ? 'corta' : pelota.profundidad === 'larga' ? 'larga' : 'media'];
  if (pelota.efecto === 'cortado') e += a.cortado * intensidad;
  else if (pelota.efecto === 'lateral') e += a.lateral * intensidad;
  else if (pelota.efecto === 'topeado') e += a.topeado * intensidad;
  return limitar(e, TOPE_EN_CONTRA, TOPE_A_FAVOR);
}
