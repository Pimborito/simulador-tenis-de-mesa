// Resolución de un punto como cadena de golpes:
// saque → recepción → tercera bola → cuarta → peloteo libre.
// Cada golpe recibe la calidad de la pelota anterior (dificultad) y termina en error o en una pelota
// de cierta calidad que pasa al rival. Si el rival falla una pelota muy buena, es punto ganador.

import { SAQUES, RECEPCIONES, TERCERAS_BOLAS, GOLPES_PELOTEO, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { habilidadEfectiva } from './habilidad.js';
import { sigmoide, limitar } from '../util.js';

// Parámetros de calibración (se ajustan con pruebas/calibracion.js).
export const CALIBRACION = {
  escalaHabilidad: 140,   // cuánto pesa la diferencia de habilidad en el error
  pesoDificultad: 3.0,   // cuánto pesa la calidad de la pelota que llega
  pesoRiesgo: 2.2,       // cuánto pesa el riesgo elegido
  constante: -3.4,       // nivel general de error
  ruidoCalidad: 0.12,
  pesoHabilidadCalidad: 0.3, // cuánto mejora la pelota que deja un jugador mejor
  umbralGanador: 0.66,   // dificultad desde la que un error del rival cuenta como ganador
  maxGolpes: 40,
};

const C = CALIBRACION;

/** Probabilidad de error de un golpe. ajuste: positivo = más fácil. */
function probabilidadError(habilidad, dificultad, riesgo, ajuste = 0) {
  return sigmoide(-((habilidad - 50) / C.escalaHabilidad) + dificultad * C.pesoDificultad + riesgo * C.pesoRiesgo + C.constante - ajuste * 3);
}

/** Calidad de la pelota que deja un golpe acertado. */
function calidadGolpe(golpe, habilidad, dificultad, azar, ajuste = 0) {
  const q = golpe.calidadBase + ((habilidad - 50) / 100) * C.pesoHabilidadCalidad - dificultad * 0.22 + ajuste + azar.normal(0, C.ruidoCalidad);
  return limitar(q, 0.05, 1.2);
}

/**
 * Juega un punto.
 * @param {object} p
 * @param {object} p.sacador { jugador, decisor, ctx }  (ctx: forma, setsJugados, puntoClave, observaciones)
 * @param {object} p.restador igual que sacador
 * @param {object} p.azar
 * @returns {{ ganador: 'sacador'|'restador', golpes: Array, final: 'ganador'|'error'|'errorSaque' }}
 */
export function jugarPunto({ sacador, restador, azar, situacion }) {
  const golpes = [];
  const lados = [sacador, restador];

  // --- Saque ---
  const eleccionSaque = sacador.decisor.elegirSaque(situacionPara(situacion, sacador, restador));
  const saque = SAQUES[eleccionSaque.tipo];
  const habSaque = habilidadEfectiva(sacador.jugador, 'saque', null, sacador.ctx, { conMovimiento: false });
  const pErrorSaque = sigmoide(-((habSaque - 50) / 20) + saque.riesgo * 1.5 - 4.4);
  registrarObservacion(sacador.ctx, 'saques', eleccionSaque.tipo, eleccionSaque.zona);
  if (azar.chance(pErrorSaque)) {
    golpes.push({ quien: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, resultado: 'error' });
    return { ganador: 'restador', golpes, final: 'errorSaque' };
  }
  let calidad = limitar(saque.calidadBase + ((habSaque - 50) / 100) * 0.6 + azar.normal(0, 0.08), 0.05, 1);
  golpes.push({ quien: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, calidad });

  // --- Recepción ---
  const eleccionRec = restador.decisor.elegirRecepcion({ ...situacionPara(situacion, restador, sacador), saque: eleccionSaque });
  const rec = RECEPCIONES[eleccionRec.tipo];
  const efect = EFECTIVIDAD_RECEPCION[eleccionSaque.tipo][eleccionRec.tipo];
  registrarObservacion(restador.ctx, 'recepciones', eleccionRec.tipo, eleccionRec.zona);
  const habRec = habilidadEfectiva(restador.jugador, rec.atributo, eleccionSaque.zona, restador.ctx, { conMovimiento: false });
  if (azar.chance(probabilidadError(habRec, calidad, rec.riesgo, efect))) {
    golpes.push({ quien: 1, fase: 'recepcion', golpe: eleccionRec.tipo, resultado: 'error' });
    return { ganador: 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
  }
  calidad = calidadGolpe(rec, habRec, calidad, azar, efect);
  let zona = eleccionRec.zona;
  let cortada = false;
  golpes.push({ quien: 1, fase: 'recepcion', golpe: eleccionRec.tipo, zona, calidad });

  // --- Tercera bola y peloteo ---
  let turno = 0; // 0 = sacador, 1 = restador
  for (let n = 3; n <= C.maxGolpes; n++) {
    const actual = lados[turno];
    const rival = lados[1 - turno];
    const sit = { ...situacionPara(situacion, actual, rival), dificultad: calidad, zonaQueLlega: zona, golpeNumero: n, pelotaCortada: cortada };

    let eleccion;
    let golpe;
    if (n === 3) {
      eleccion = actual.decisor.elegirTercera(sit);
      golpe = TERCERAS_BOLAS[eleccion.tipo];
    } else {
      eleccion = actual.decisor.elegirPeloteo(sit);
      golpe = GOLPES_PELOTEO[eleccion.tipo];
    }

    // Atacar una pelota cortada cuesta más (efecto abajo).
    let ajuste = 0;
    if (cortada && golpe.riesgo >= 0.7) ajuste -= 0.06;

    const hab = habilidadEfectiva(actual.jugador, golpe.atributo, zona, actual.ctx);
    if (azar.chance(probabilidadError(hab, calidad, golpe.riesgo, ajuste))) {
      golpes.push({ quien: turno, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, resultado: 'error' });
      return { ganador: turno === 0 ? 'restador' : 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
    }
    calidad = calidadGolpe(golpe, hab, calidad, azar, ajuste);
    zona = eleccion.zona;
    cortada = eleccion.tipo === 'corte';
    golpes.push({ quien: turno, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, zona, calidad });
    turno = 1 - turno;
  }
  // Peloteo larguísimo: lo define quien tenga más resistencia.
  const ganaSacador = sacador.jugador.atributos.resistencia + azar.normal(0, 10) >= restador.jugador.atributos.resistencia;
  return { ganador: ganaSacador ? 'sacador' : 'restador', golpes, final: 'error' };
}

function situacionPara(situacion, propio, rival) {
  return { ...situacion, propio: propio.jugador, rival: rival.jugador, ctxPropio: propio.ctx, ctxRival: rival.ctx };
}

/** Lo que cada jugador muestra en el partido: el rival lo puede ir descubriendo (tendencias). */
function registrarObservacion(ctx, tipo, golpe, zona) {
  const obs = ctx.observaciones[tipo];
  const clave = `${golpe}:${zona}`;
  obs[clave] = (obs[clave] ?? 0) + 1;
}
