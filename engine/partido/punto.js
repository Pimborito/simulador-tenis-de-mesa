// Resolución de un punto como cadena de golpes:
// saque → recepción → tercera bola → cuarta → peloteo libre.
// Cada golpe recibe la calidad de la pelota anterior (dificultad) y termina en error o en una pelota
// de cierta calidad que pasa al rival. Si el rival falla una pelota muy buena, es punto ganador.
// Los golpes los pega una secuencia cíclica de jugadores: en singles [sacador, restador]; en dobles
// [sacador, restador, compañero del sacador, compañero del restador] (los golpes se alternan).

import { SAQUES, RECEPCIONES, TERCERAS_BOLAS, GOLPES_PELOTEO, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { ZONAS_SAQUE_DOBLES } from '../../data/dobles.js';
import { habilidadEfectiva } from './habilidad.js';
import { sigmoide, limitar } from '../util.js';
import { registrarObservacion } from './libreta.js';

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
  costoMedio: 0.04,      // calidad que pierde una pelota mandada al medio (al medio el rival devuelve peor, pero la pelota va con menos ángulo y presión)
};

const C = CALIBRACION;

/** Probabilidad de error de un golpe. ajuste: positivo = más fácil. */
export function probabilidadError(habilidad, dificultad, riesgo, ajuste = 0) {
  return sigmoide(-((habilidad - 50) / C.escalaHabilidad) + dificultad * C.pesoDificultad + riesgo * C.pesoRiesgo + C.constante - ajuste * 3);
}

/** Lo que cuesta mandar la pelota a una zona: al medio el rival devuelve con menos habilidad (ver `atributoDeGolpe`), pero la pelota sale con menos calidad. */
export const costoDeZona = (zona) => (zona === 'medio' ? C.costoMedio : 0);

/** Calidad de la pelota que deja un golpe acertado. */
export function calidadGolpe(golpe, habilidad, dificultad, azar, ajuste = 0) {
  const q = golpe.calidadBase + ((habilidad - 50) / 100) * C.pesoHabilidadCalidad - dificultad * 0.22 + ajuste + azar.normal(0, C.ruidoCalidad);
  return limitar(q, 0.05, 1.2);
}

/**
 * Juega un punto.
 * @param {object} p
 * @param {Array} p.secuencia jugadores en el orden en que pegan, empezando por el sacador; cada uno es
 *   { jugador, decisor, ctx } (ctx: forma, setsJugados, puntoClave, observaciones). En los golpes pares pega
 *   la pareja que recibe.
 * @param {object} p.azar
 * @param {object} p.situacion
 * Cada decisor recibe en `golpesDelPunto` la lista de golpes que ya se jugaron en este punto (la misma lista que se va llenando: se
 * lee, no se toca ni se guarda).
 * @returns {{ ganador: 'sacador'|'restador', golpes: Array, final: 'ganador'|'error'|'errorSaque' }}
 *   En cada golpe, quien: 0 = el lado que saca, 1 = el que recibe; pegador: índice en la secuencia.
 */
/** El motor rápido: el que juega los partidos del mundo (el detallado, `puntoDetallado.js`, juega los del usuario). */
export function jugarPunto({ secuencia, azar, situacion }) {
  const golpes = [];
  const dobles = secuencia.length === 4;
  const [sacador, restador] = secuencia;

  // --- Saque ---
  const eleccionSaque = sacador.decisor.elegirSaque({ ...situacionPara(situacion, sacador, restador), golpesDelPunto: golpes });
  if (dobles) eleccionSaque.zona = zonaDeSaqueCruzado(eleccionSaque.zona, restador.jugador, azar);
  const saque = SAQUES[eleccionSaque.tipo];
  const habSaque = habilidadEfectiva(sacador.jugador, 'saque', null, sacador.ctx, { conMovimiento: false });
  const pErrorSaque = sigmoide(-((habSaque - 50) / 20) + saque.riesgo * 1.5 - 4.4);
  registrarObservacion(sacador.ctx, 'saques', eleccionSaque.tipo, eleccionSaque.zona);
  if (azar.chance(pErrorSaque)) {
    golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, resultado: 'error' });
    return { ganador: 'restador', golpes, final: 'errorSaque' };
  }
  let calidad = limitar(saque.calidadBase + ((habSaque - 50) / 100) * 0.6 + azar.normal(0, 0.08) - costoDeZona(eleccionSaque.zona), 0.05, 1);
  golpes.push({ quien: 0, pegador: 0, fase: 'saque', golpe: eleccionSaque.tipo, zona: eleccionSaque.zona, calidad });

  // --- Recepción ---
  const eleccionRec = restador.decisor.elegirRecepcion({ ...situacionPara(situacion, restador, secuencia[2 % secuencia.length]), saque: eleccionSaque, golpesDelPunto: golpes });
  const rec = RECEPCIONES[eleccionRec.tipo];
  const efect = EFECTIVIDAD_RECEPCION[eleccionSaque.tipo][eleccionRec.tipo];
  registrarObservacion(restador.ctx, 'recepciones', eleccionRec.tipo, eleccionRec.zona);
  const habRec = habilidadEfectiva(restador.jugador, rec.atributo, eleccionSaque.zona, restador.ctx, { conMovimiento: false });
  if (azar.chance(probabilidadError(habRec, calidad, rec.riesgo, efect))) {
    golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, resultado: 'error' });
    return { ganador: 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
  }
  calidad = calidadGolpe(rec, habRec, calidad, azar, efect) - costoDeZona(eleccionRec.zona);
  let zona = eleccionRec.zona;
  let cortada = false;
  golpes.push({ quien: 1, pegador: 1, fase: 'recepcion', golpe: eleccionRec.tipo, zona, calidad });

  // --- Tercera bola y peloteo ---
  for (let n = 3; n <= C.maxGolpes; n++) {
    const pegador = (n - 1) % secuencia.length;
    const quien = (n - 1) % 2;
    const actual = secuencia[pegador];
    const rival = secuencia[n % secuencia.length]; // quien tiene que devolver esta pelota
    const sit = { ...situacionPara(situacion, actual, rival), dificultad: calidad, zonaQueLlega: zona, golpeNumero: n, pelotaCortada: cortada, golpesDelPunto: golpes };

    let eleccion;
    let golpe;
    if (n === 3) {
      eleccion = actual.decisor.elegirTercera(sit);
      golpe = TERCERAS_BOLAS[eleccion.tipo];
      registrarObservacion(actual.ctx, 'terceras', eleccion.tipo, eleccion.zona);
    } else {
      eleccion = actual.decisor.elegirPeloteo(sit);
      golpe = GOLPES_PELOTEO[eleccion.tipo];
      registrarObservacion(actual.ctx, 'peloteos', eleccion.tipo, eleccion.zona);
    }

    // Atacar una pelota cortada cuesta más (efecto abajo).
    let ajuste = 0;
    if (cortada && golpe.riesgo >= 0.7) ajuste -= 0.06;

    const hab = habilidadEfectiva(actual.jugador, golpe.atributo, zona, actual.ctx);
    if (azar.chance(probabilidadError(hab, calidad, golpe.riesgo, ajuste))) {
      golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, resultado: 'error' });
      return { ganador: quien === 0 ? 'restador' : 'sacador', golpes, final: calidad >= C.umbralGanador ? 'ganador' : 'error' };
    }
    calidad = calidadGolpe(golpe, hab, calidad, azar, ajuste) - costoDeZona(eleccion.zona);
    zona = eleccion.zona;
    cortada = eleccion.tipo === 'corte';
    golpes.push({ quien, pegador, fase: n === 3 ? 'tercera' : 'peloteo', golpe: eleccion.tipo, zona, calidad });
  }
  // Peloteo larguísimo: lo define el lado con más resistencia.
  const resistencia = (lado) => promedio(secuencia.filter((_, i) => i % 2 === lado).map((s) => s.jugador.atributos.resistencia));
  const ganaSacador = resistencia(0) + azar.normal(0, 10) >= resistencia(1);
  return { ganador: ganaSacador ? 'sacador' : 'restador', golpes, final: 'error' };
}

/** Las zonas a las que vale sacar en dobles: el saque va cruzado, a la mitad derecha de quien recibe. */
export const zonasDeSaqueCruzado = (receptor) => ZONAS_SAQUE_DOBLES[receptor.mano];

/** Dobles: si el saque elegido no va cruzado, sale a una de las zonas que valen. */
export function zonaDeSaqueCruzado(zona, receptor, azar) {
  const permitidas = zonasDeSaqueCruzado(receptor);
  return permitidas.includes(zona) ? zona : azar.elegir(permitidas);
}

export const promedio = (valores) => valores.reduce((a, b) => a + b, 0) / valores.length;

export function situacionPara(situacion, propio, rival) {
  return { ...situacion, propio: propio.jugador, rival: rival.jugador, ctxPropio: propio.ctx, ctxRival: rival.ctx };
}
