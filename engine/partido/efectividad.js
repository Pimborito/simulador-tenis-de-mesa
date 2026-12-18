// Lo bien que le sale a un golpe la pelota que llega, en el motor detallado (v0.62.1 recepciones, v0.62.2 terceras y peloteo). Sin tablas:
// se calcula con las afinidades de data/golpes.js (`AFINIDAD_DE_RECEPCION` y `AFINIDAD_DE_GOLPE`) sobre la pelota. Positivo = le conviene
// (menos error, más calidad); negativo = le cuesta. Funciones puras: no gastan azar.

import { AFINIDAD_DE_RECEPCION, AFINIDAD_DE_GOLPE } from '../../data/golpes.js';
import { limitar } from '../util.js';

/** Lo más que ayuda o estorba una pelota (los 4 saques de siempre llegaban a ±0.35 en la tabla vieja). */
const TOPE_A_FAVOR = 0.4;
const TOPE_EN_CONTRA = -0.45;

/**
 * Se suma, sobre la pelota que llega: la profundidad (`corta`, `media` o `larga`), `velocidad` × (velocidad − 0.4), `alta` o `rasante` si lo es,
 * y `cortado`, `lateral` o `topeado` × la intensidad de ese efecto. Una clave que falta vale 0.
 */
function afinidadSobre(a, pelota) {
  const intensidad = pelota.intensidad ?? 0;
  let e = (a.velocidad ?? 0) * (pelota.velocidad - 0.4);
  e += a[pelota.profundidad] ?? 0;
  if (pelota.altura === 'alta') e += a.alta ?? 0;
  else if (pelota.altura === 'rasante') e += a.rasante ?? 0;
  if (pelota.efecto === 'cortado') e += (a.cortado ?? 0) * intensidad;
  else if (pelota.efecto === 'lateral') e += (a.lateral ?? 0) * intensidad;
  else if (pelota.efecto === 'topeado') e += (a.topeado ?? 0) * intensidad;
  return limitar(e, TOPE_EN_CONTRA, TOPE_A_FAVOR);
}

/**
 * @param {string} recepcion clave de RECEPCIONES_DETALLADAS
 * @param {{ efecto, intensidad, velocidad, altura, profundidad }} pelota la que llega (una `pelota` del motor o el descriptor de un saque)
 */
export const efectividadDeRecepcion = (recepcion, pelota) => afinidadSobre(AFINIDAD_DE_RECEPCION[recepcion], pelota);

/** Lo mismo para una tercera bola o un golpe de peloteo (claves de TERCERAS_DETALLADAS y PELOTEO_DETALLADO). */
export const efectividadDeGolpe = (golpe, pelota) => afinidadSobre(AFINIDAD_DE_GOLPE[golpe], pelota);
