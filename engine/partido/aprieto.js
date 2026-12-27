// La presión que se junta en el punto (v0.143.0; números en data/aprieto.js). La usa el motor detallado (`puntoDetallado.js`): cada jugador lleva su `aprieto` en la posición
// (`posicion.js`), así se publica con ella. Funciones puras: no gastan azar.

import { APRIETO } from '../../data/aprieto.js';
import { limitar } from '../util.js';
import { loQueCorrioDeMas } from './posicion.js';

const A = APRIETO;

/** Lo difícil que es una pelota para el que la va a jugar: lo buena que es y lo que tuvo que correr de más. @param {object} pos la suya, al pegarle */
export const loQueCuesta = (calidad, pelota, pos) => calidad + A.exigencia.porCorrer * Math.max(0, loQueCorrioDeMas(pos, pelota));

/** Qué tan exigido llega, de 0 a 1. */
const exigencia = (calidad, pelota, pos) => limitar((loQueCuesta(calidad, pelota, pos) - A.exigencia.desde) / (A.exigencia.hasta - A.exigencia.desde), 0, 1);

/**
 * Cuánto cambia el error de un golpe por el aprieto que trae y por la pelota que le llega. Se suma al `ajuste` de `probabilidadError`: negativo, falla más.
 * @param {{ jugador: { estilo: string }, pos: object, pelota: object, calidad: number, golpe: { riesgo: number }, habilidad: number }} op `pos`: la del que pega, con su `aprieto`; `pelota` y
 *   `calidad`: las de la que llega
 */
export function ajusteDelAprieto({ jugador, pos, pelota, calidad, golpe: { riesgo }, habilidad }) {
  const pesa = A.enUnaComoda + (1 - A.enUnaComoda) * exigencia(calidad, pelota, pos);
  const porElAprieto = A.peso * (A.porEstilo[jugador.estilo] ?? 1) * (pos.aprieto ?? 0) * pesa * (A.sinRiesgo + A.porRiesgo * riesgo);
  return A.base - porElAprieto - A.dificultad.peso * (calidad - A.dificultad.centro) - A.riesgo.peso * (riesgo - A.riesgo.centro) - A.parejo.enElError * (habilidad - A.parejo.centro);
}

/** Cuánto mejor sale la pelota que deja, por lo floja que era la que llegó. Se suma al `ajuste` de `calidadGolpe`. */
export const loQueCastiga = (calidad, habilidad) => A.castigo.peso * (A.castigo.centro - calidad) - A.parejo.enLaPelota * (habilidad - A.parejo.centro);

/** Con cuánto aprieto queda después de devolver esa pelota con ese golpe. */
export function aprietoAlDevolver(pos, pelota, calidad, { riesgo }) {
  const exige = exigencia(calidad, pelota, pos); const { conUnaComoda, conUnaExigida } = A.queda;
  const junta = Math.min(A.tope, (pos.aprieto ?? 0) * (conUnaComoda + (conUnaExigida - conUnaComoda) * exige) + exige);
  return junta * (1 - A.alivio.parte * Math.max(0, 1 - riesgo / A.alivio.riesgo));
}
