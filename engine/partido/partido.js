// Partido con reglas reales: sets a 11 (diferencia de 2), mejor de 5 o 7,
// saque cada 2 puntos (cada 1 desde 10-10), cambio de primer sacador en cada set.
// Un único motor para todos los modos: lo que cambia es el decisor de cada lado.

import { jugarPunto } from './punto.js';
import { calcularFormaPartido, aplicarOficio, PENALIDAD_LESION } from './habilidad.js';
import { generarLesion, aplicarLesion } from '../progresion.js';
import { ABANDONO } from '../../data/wo.js';
import { crearDecisorIA, crearPerfilTactico } from './ia.js';

/**
 * Juega un partido completo.
 * @param {object} op
 * @param {object} op.jugadorA
 * @param {object} op.jugadorB
 * @param {object} op.azar
 * @param {number} [op.mejorDe] 5 o 7
 * @param {object} [op.decisorA] si no se pasa, juega la IA (modo 1)
 * @param {object} [op.decisorB]
 * @param {string} [op.planA] plan táctico de la IA
 * @param {string} [op.planB]
 * @param {boolean} [op.registrarPuntos] guarda el detalle de cada punto (para mostrar o analizar)
 * @param {function} [op.entreSets] (estadoPartido) => void, para cambiar planes entre sets (entrenador)
 * @param {function} [op.decidirAbandono] (jugador, lesion) => true si abandona | null (decide la IA), cuando
 *   un jugador se lesiona en el partido; si sigue, juega con la penalidad por lesión
 * @returns resultado con abandono: { lado } si alguien abandonó (los sets que faltaban se completan)
 */
export function jugarPartido({ jugadorA, jugadorB, azar, mejorDe = 5, decisorA, decisorB, planA = 'equilibrado', planB = 'equilibrado', registrarPuntos = false, entreSets, decidirAbandono }) {
  for (const j of [jugadorA, jugadorB]) {
    if (!j.perfilTactico) j.perfilTactico = crearPerfilTactico(j, azar);
  }

  const lados = [
    { jugador: jugadorA, decisor: decisorA ?? crearDecisorIA(jugadorA, jugadorA.perfilTactico, planA, azar), ctx: crearCtx(jugadorA, azar) },
    { jugador: jugadorB, decisor: decisorB ?? crearDecisorIA(jugadorB, jugadorB.perfilTactico, planB, azar), ctx: crearCtx(jugadorB, azar) },
  ];
  aplicarOficio(lados);

  const setsParaGanar = Math.ceil(mejorDe / 2);
  const sets = [];
  const setsGanados = [0, 0];
  const puntos = [];
  const estadisticas = [crearEstadisticas(), crearEstadisticas()];
  let primerSacadorDelSet = azar.chance(0.5) ? 0 : 1;
  let abandono = null;

  while (!abandono && setsGanados[0] < setsParaGanar && setsGanados[1] < setsParaGanar) {
    const marcador = [0, 0];
    const setsJugados = sets.length;
    const setDecisivo = setsGanados[0] === setsParaGanar - 1 && setsGanados[1] === setsParaGanar - 1;

    while (!setTerminado(marcador)) {
      abandono = lesionEnElPartido(lados, setsJugados, azar, decidirAbandono);
      if (abandono) break;
      const totalPuntos = marcador[0] + marcador[1];
      const sacador = quienSaca(primerSacadorDelSet, totalPuntos);
      const restador = 1 - sacador;
      const clave = esPuntoClave(marcador, setDecisivo);
      for (const lado of lados) {
        lado.ctx.setsJugados = setsJugados;
        lado.ctx.puntoClave = clave;
      }

      const situacion = { marcador: [...marcador], setsGanados: [...setsGanados], setNumero: setsJugados + 1, puntoClave: clave, sacadorIndice: sacador };
      const resultado = jugarPunto({ sacador: lados[sacador], restador: lados[restador], azar, situacion });
      const ganador = resultado.ganador === 'sacador' ? sacador : restador;
      marcador[ganador] += 1;

      contarEstadisticas(estadisticas, resultado, sacador, ganador, clave);
      if (registrarPuntos) puntos.push({ set: setsJugados + 1, marcador: [...marcador], sacador, ganador, final: resultado.final, golpes: resultado.golpes, puntoClave: clave });
    }

    if (abandono) {
      completarPorAbandono(abandono.lado, marcador, sets, setsGanados, setsParaGanar);
      break;
    }
    const ganadorSet = marcador[0] > marcador[1] ? 0 : 1;
    setsGanados[ganadorSet] += 1;
    sets.push([...marcador]);
    primerSacadorDelSet = 1 - primerSacadorDelSet;
    if (entreSets && setsGanados[0] < setsParaGanar && setsGanados[1] < setsParaGanar) {
      entreSets({ sets: [...sets], setsGanados: [...setsGanados], lados });
    }
  }

  const ganador = setsGanados[0] > setsGanados[1] ? 0 : 1;
  return {
    ganador,
    ganadorId: lados[ganador].jugador.id,
    perdedorId: lados[1 - ganador].jugador.id,
    sets,
    setsGanados,
    ajustado: esAjustado(sets, setsGanados, setsParaGanar),
    estadisticas,
    formas: lados.map((l) => l.ctx.forma.tipoDia),
    abandono,
    observaciones: lados.map((l) => l.ctx.observaciones),
    puntos: registrarPuntos ? puntos : null,
  };
}

/**
 * Lesión en pleno partido, antes de cada punto: la chance sube con el cansancio, la propensión y los sets
 * jugados. Si el lesionado abandona, devuelve { lado }; si sigue, juega con la penalidad por lesión.
 */
function lesionEnElPartido(lados, setsJugados, azar, decidirAbandono) {
  for (let lado = 0; lado < 2; lado++) {
    const { jugador, ctx } = lados[lado];
    if (jugador.estado.lesion) continue; // ya juega lesionado
    const chance = ABANDONO.lesionPorPunto * (jugador.propensionLesion ?? 1) * (1 + jugador.estado.cansancio / 50) * (1 + setsJugados * 0.25);
    if (!azar.chance(chance)) continue;
    const lesion = generarLesion(azar);
    aplicarLesion(jugador, lesion);
    const abandona = (jugador.esNpc === false ? decidirAbandono?.(jugador, lesion) : null) ?? azar.chance(ABANDONO.abandona[lesion.gravedad]);
    if (abandona) return { lado };
    ctx.forma.ajuste -= PENALIDAD_LESION;
  }
  return null;
}

/**
 * Cierra el partido de quien abandonó: el set en juego queda en 11 para el que sigue (o 2 más si el que
 * abandonó tenía 10 o más) y los sets que faltan se completan 11-0.
 */
function completarPorAbandono(ladoQueAbandona, marcador, sets, setsGanados, setsParaGanar) {
  const sigue = 1 - ladoQueAbandona;
  const set = [...marcador];
  set[sigue] = Math.max(11, set[ladoQueAbandona] + 2);
  sets.push(set);
  setsGanados[sigue] += 1;
  while (setsGanados[sigue] < setsParaGanar) {
    sets.push(sigue === 0 ? [11, 0] : [0, 11]);
    setsGanados[sigue] += 1;
  }
}

function crearCtx(jugador, azar) {
  return {
    forma: calcularFormaPartido(jugador, azar),
    setsJugados: 0,
    puntoClave: false,
    observaciones: { saques: {}, recepciones: {} },
  };
}

function setTerminado([a, b]) {
  return (a >= 11 || b >= 11) && Math.abs(a - b) >= 2;
}

function quienSaca(primerSacador, totalPuntos) {
  // Saque cada 2 puntos hasta 10-10; desde ahí, cada punto.
  const turno = totalPuntos < 20 ? Math.floor(totalPuntos / 2) : 10 + (totalPuntos - 20);
  return turno % 2 === 0 ? primerSacador : 1 - primerSacador;
}

function esPuntoClave([a, b], setDecisivo) {
  if (a >= 9 && b >= 9) return true;
  if ((a >= 10 || b >= 10) && Math.abs(a - b) <= 2) return true;
  return setDecisivo && a >= 8 && b >= 8;
}

function esAjustado(sets, setsGanados, setsParaGanar) {
  const llegoAlUltimo = setsGanados[0] === setsParaGanar - 1 || setsGanados[1] === setsParaGanar - 1;
  const setsPorDos = sets.filter(([a, b]) => Math.abs(a - b) === 2).length;
  return llegoAlUltimo || setsPorDos >= 2;
}

function crearEstadisticas() {
  return { puntos: 0, ganadores: 0, erroresNoForzados: 0, erroresSaque: 0, puntosClaveGanados: 0, puntosClaveJugados: 0, puntosConSaque: 0, puntosGanadosConSaque: 0, golpesTotales: 0 };
}

function contarEstadisticas(est, resultado, sacador, ganador, clave) {
  const perdedor = 1 - ganador;
  est[ganador].puntos += 1;
  if (resultado.final === 'ganador') est[ganador].ganadores += 1;
  if (resultado.final === 'error') est[perdedor].erroresNoForzados += 1;
  if (resultado.final === 'errorSaque') est[sacador].erroresSaque += 1;
  est[sacador].puntosConSaque += 1;
  if (ganador === sacador) est[sacador].puntosGanadosConSaque += 1;
  if (clave) {
    est[0].puntosClaveJugados += 1;
    est[1].puntosClaveJugados += 1;
    est[ganador].puntosClaveGanados += 1;
  }
  est[0].golpesTotales += resultado.golpes.length;
  est[1].golpesTotales += resultado.golpes.length;
}
