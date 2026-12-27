// Cuánto se espera un golpe el que lo recibe (números en ANTICIPACION de data/adaptacionIA.js): quien repite siempre lo mismo se vuelve previsible, y el otro llega
// mejor y pega mejor. Vale en todo el punto (v0.128.0; antes, solo en el peloteo, v0.93.0): el saque, la recepción, la tercera bola y el peloteo, para todos los golpes y
// para los dos lados, y solo en el motor detallado. Desde la v0.141.0 también se espera el lado (`saleAntes`): el que siempre abre deja de sorprender. No gasta azar.

import { ANTICIPACION } from '../../data/adaptacionIA.js';
import { POSICION } from '../../data/posicion.js';
import { nivelDeLectura, puntosParaLeer } from './ia.js';

/** Con qué nombre lleva la libreta los golpes de cada fase (engine/partido/libreta.js). */
const EN_LA_LIBRETA = { saque: 'saques', recepcion: 'recepciones', tercera: 'terceras', peloteo: 'peloteos' };

/** Cuántas veces seguidas lo pegó en el peloteo de este punto, contando la del lugar `turno` (1: es la primera). `enJuego`: cuántos juegan el punto. */
function vecesSeguidas(golpe, golpes, turno, enJuego) {
  let veces = 1;
  for (let i = turno - enJuego; i >= 0 && golpes[i].fase === 'peloteo' && golpes[i].golpe === golpe; i -= enJuego) veces += 1;
  return veces;
}

/** De 0 a 1: cuánto pasa `parte` de `desde` (1 si es todo). */
const loQuePasa = (parte, desde) => Math.max(0, parte - desde) / (1 - desde);

/** Lo que se lo espera por costumbre: porque lo usa casi siempre en esa fase o porque vive de dos golpes y ese es uno. 0 si el otro vio pocos. */
function porCostumbre(golpe, fase, observaciones, lector) {
  const A = ANTICIPACION;
  const total = observaciones.cuenta[EN_LA_LIBRETA[fase]];
  if (total < puntosParaLeer(lector.jugador, lector.lectura)) return 0;
  const veces = observaciones.golpes[EN_LA_LIBRETA[fase]];
  const suyas = veces[golpe] ?? 0;
  const solo = A.porCostumbre[fase] * loQuePasa(suyas / total, A.costumbreMinima);
  const deADos = A.deADos[fase];
  if (!deADos || suyas < total * A.minimoDeCadaUno) return solo;
  // Los dos que más usa: el golpe tiene que ser uno de ellos.
  let primero = 0, segundo = 0;
  for (const clave in veces) {
    const n = veces[clave];
    if (n > primero) { segundo = primero; primero = n; } else if (n > segundo) segundo = n;
  }
  return suyas < segundo || segundo < total * A.minimoDeCadaUno ? solo : Math.max(solo, deADos.suma * loQuePasa((primero + segundo) / total, deADos.desde));
}

/**
 * Lo que se suma al `ajuste` del que recibe un golpe (0 si no se lo espera).
 * @param {string} golpe
 * @param {object} op
 * @param {'saque'|'recepcion'|'tercera'|'peloteo'} op.fase la de ese golpe
 * @param {Array} op.golpes los del punto
 * @param {number} op.turno el lugar de ese golpe en el punto (puede ser el próximo, que todavía no se pegó)
 * @param {number} op.enJuego cuántos juegan el punto (2 en singles, 4 en dobles)
 * @param {{ ctx }} op.pega
 * @param {{ jugador, lectura }} op.recibe `lectura`: el factor de la dificultad (1 = como siempre)
 */
export function anticipacion(golpe, { fase, golpes, turno, enJuego, pega, recibe }) {
  const A = ANTICIPACION;
  const seguidas = fase === 'peloteo' ? Math.min(A.topeDeSeguidas, A.porSeguida * (vecesSeguidas(golpe, golpes, turno, enJuego) - 1)) : 0;
  const suma = seguidas + porCostumbre(golpe, fase, pega.ctx.observaciones, recibe);
  if (suma === 0) return 0;
  return suma * loQueAprovecha(recibe);
}
/** Qué parte de lo que se podría dar cuenta aprovecha, según cómo lee el juego. */
const loQueAprovecha = ({ jugador, lectura }) => ANTICIPACION.sinLectura + (1 - ANTICIPACION.sinLectura) * Math.min(1, nivelDeLectura(jugador) * lectura);

/**
 * Cuánto se corre antes de que le peguen (v0.141.0), por lo que viene haciendo el otro cuando lo agarra en una punta, hacia la otra. Ver
 * `POSICION.saleAntes` y `recuperar` (posicion.js).
 * @param {{ ctx }} pega el que le va a pegar @param {{ jugador, lectura }} recibe el que se acomoda
 */
export function saleAntes(pega, recibe) {
  const { fuerza, prudencia } = POSICION.saleAntes; const { abre, repite } = pega.ctx.observaciones.lados;
  return (fuerza * loQueAprovecha(recibe) * Math.max(0, abre - repite)) / (abre + repite + prudencia);
}
