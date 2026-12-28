// La presión que se junta en el punto (v0.143.0; números en data/aprieto.js). La usa el motor detallado (`puntoDetallado.js`): cada jugador lleva su `aprieto` en la posición
// (`posicion.js`), así se publica con ella. Funciones puras: no gastan azar.

import { APRIETO } from '../../data/aprieto.js';
import { limitar } from '../util.js';
import { loQueCorrioDeMas } from './posicion.js';

const A = APRIETO;

/** Lo que suma al error el riesgo del golpe (un golpe seguro, resta). Arriesgar le cuesta más al que pega mal y menos al que pega bien. */
function loQueCuestaElRiesgo(habilidad, { riesgo }) {
  const { peso, centro, porHabilidad } = A.riesgo; const deMas = riesgo - centro;
  return peso * deMas * (deMas > 0 ? Math.max(0, 1 - porHabilidad * (habilidad - A.parejo.centro)) : 1);
}

/** Cuánto le pesa a un jugador el aprieto con ese golpe: más cuanto más arriesga, y menos si vive de aguantar y va seguro (`porEstilo`); si sale a pegar, ese alivio se va. */
const loQuePesa = ({ estilo }, { riesgo }) => { const aguanta = A.porEstilo[estilo] ?? 1; return (aguanta + (1 - aguanta) * Math.min(1, riesgo)) * (A.sinRiesgo + A.porRiesgo * riesgo); };

/** Lo difícil que es una pelota para el que la va a jugar: lo buena que es y lo que tuvo que correr de más. @param {object} pos la suya, al pegarle */
export const loQueCuesta = (calidad, pelota, pos) => calidad + A.exigencia.porCorrer * Math.max(0, loQueCorrioDeMas(pos, pelota));

/** Qué tan exigido llega, de 0 a 1. */
const exigencia = (calidad, pelota, pos) => limitar((loQueCuesta(calidad, pelota, pos) - A.exigencia.desde) / (A.exigencia.hasta - A.exigencia.desde), 0, 1);

/**
 * Cuánto cambia el error de un golpe por el aprieto que trae y por la pelota que le llega. Se suma al `ajuste` de `probabilidadError`: negativo, falla más.
 * @param {{ jugador: { estilo: string }, pos: object, pelota: object, calidad: number, golpe: { riesgo: number }, habilidad: number }} op `pos`: la del que pega, con su `aprieto`; `pelota` y
 *   `calidad`: las de la que llega
 */
export function ajusteDelAprieto({ jugador, pos, pelota, calidad, golpe, habilidad }) {
  const pesa = A.enUnaComoda + (1 - A.enUnaComoda) * exigencia(calidad, pelota, pos);
  const porElAprieto = A.peso * loQuePesa(jugador, golpe) * (pos.aprieto ?? 0) * pesa;
  return A.base - porElAprieto - A.dificultad.peso * (calidad - A.dificultad.centro) - loQueCuestaElRiesgo(habilidad, golpe) - A.parejo.enElError * (habilidad - A.parejo.centro);
}

/** Cuánto mejor sale la pelota que deja, por lo floja que era la que llegó. Se suma al `ajuste` de `calidadGolpe`. */
export const loQueCastiga = (calidad, habilidad) => A.castigo.peso * (A.castigo.centro - calidad) - A.parejo.enLaPelota * (habilidad - A.parejo.centro);

/** Cuánto más floja sale la pelota que deja, por el aprieto con que queda y lo que arriesga. Se suma al `ajuste` de `calidadGolpe`. */
export const loQueAfloja = (jugador, golpe, aprieto) => A.enLaPelota.base - A.enLaPelota.peso * loQuePesa(jugador, golpe) * aprieto;

/** Con cuánto aprieto queda después de devolver esa pelota con ese golpe. */
export function aprietoAlDevolver(pos, pelota, calidad, { riesgo }) {
  const exige = exigencia(calidad, pelota, pos); const { conUnaComoda, conUnaExigida } = A.queda;
  const junta = Math.min(A.tope, (pos.aprieto ?? 0) * (conUnaComoda + (conUnaExigida - conUnaComoda) * exige) + exige);
  return junta * (1 - A.alivio.parte * Math.max(0, 1 - riesgo / A.alivio.riesgo));
}
