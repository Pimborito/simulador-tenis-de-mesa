// Cuánto se espera un golpe el que lo recibe (v0.93.0, números en ANTICIPACION de data/adaptacionIA.js): quien repite siempre lo mismo en el peloteo se vuelve
// previsible, y el otro llega mejor y pega mejor. Vale para todos los golpes y para los dos lados, y solo en el motor detallado. No gasta azar.

import { ANTICIPACION } from '../../data/adaptacionIA.js';
import { nivelDeLectura, puntosParaLeer } from './ia.js';

/** Cuántas veces seguidas lo pegó en este punto, contando la del lugar `turno` (1: es la primera). `enJuego`: cuántos juegan el punto. */
function vecesSeguidas(golpe, golpes, turno, enJuego) {
  let veces = 1;
  for (let i = turno - enJuego; i >= 0 && golpes[i].fase === 'peloteo' && golpes[i].golpe === golpe; i -= enJuego) veces += 1;
  return veces;
}

/** Qué tan acostumbrado lo tiene en el partido: 0 si no llega a `costumbreMinima` de sus golpes del peloteo (o el otro vio pocos), 1 si pega siempre ese. */
function costumbre(golpe, observaciones, lector) {
  const total = observaciones.cuenta.peloteos;
  if (total < puntosParaLeer(lector.jugador, lector.lectura)) return 0;
  return Math.max(0, (observaciones.golpes.peloteos[golpe] ?? 0) / total - ANTICIPACION.costumbreMinima) / (1 - ANTICIPACION.costumbreMinima);
}

/**
 * Lo que se suma al `ajuste` del que recibe un golpe del peloteo (0 si no se lo espera).
 * @param {string} golpe
 * @param {object} op
 * @param {Array} op.golpes los del punto
 * @param {number} op.turno el lugar de ese golpe en el punto (puede ser el próximo, que todavía no se pegó)
 * @param {number} op.enJuego cuántos juegan el punto (2 en singles, 4 en dobles)
 * @param {{ ctx }} op.pega
 * @param {{ jugador, lectura }} op.recibe `lectura`: el factor de la dificultad (1 = como siempre)
 */
export function anticipacion(golpe, { golpes, turno, enJuego, pega, recibe }) {
  const A = ANTICIPACION;
  const seguidas = Math.min(A.topeDeSeguidas, A.porSeguida * (vecesSeguidas(golpe, golpes, turno, enJuego) - 1));
  const habitual = A.porCostumbre * costumbre(golpe, pega.ctx.observaciones, recibe);
  if (seguidas + habitual === 0) return 0;
  return (seguidas + habitual) * (A.sinLectura + (1 - A.sinLectura) * Math.min(1, nivelDeLectura(recibe.jugador) * recibe.lectura));
}
