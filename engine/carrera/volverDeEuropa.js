// Volver de Europa antes de que termine el contrato (v0.134.0; textos en data/volverDeEuropa.js): si puede, qué pierde y la decisión, que vale para la semana y se puede deshacer.
// Queda en `decisiones.inscripciones.europa.mercado.vuelve` y la aplica engine/internacional/mercadoEuropa.js al empezar la semana.

import { VOLVER_DE_EUROPA as T } from '../../data/volverDeEuropa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { viveAfuera } from '../jugador.js';
import { pasajeDeVuelta, sueldoEuropeoSemanal } from '../economia/costos.js';
import { anotadosAfuera } from './torneosDeAfuera.js';

export const pidioVolver = (decisiones) => Boolean(decisiones.inscripciones?.europa?.mercado?.vuelve);

/** Por qué no puede volver esta semana (null si puede). */
export function motivoDeNoVolver(partida, decisiones = {}) {
  if (!viveAfuera(partida.usuario)) return T.motivos.noViveAfuera;
  if (anotadosAfuera(decisiones).length) return T.motivos.torneo;
  return partida.economia.saldo + (decisiones.prestamo?.monto ?? 0) < pasajeDeVuelta(partida) ? T.motivos.sinPlata : null;
}

/** Lo que pierde si se vuelve ahora: el pasaje que paga, las semanas de contrato que le quedan y lo que dejaría de cobrar en ellas (a precios de hoy). */
export function loQuePierdeSiVuelve(partida) {
  const { economia, mundo, usuario: { residencia: r } } = partida;
  const semanas = Math.max(0, (r.hasta.anio - mundo.anio) * SEMANAS_POR_ANIO + r.hasta.semana - mundo.semana);
  return { pasaje: pasajeDeVuelta(partida), semanas, sueldos: sueldoEuropeoSemanal(economia, r.sueldo) * semanas };
}

/** Lo pide o se arrepiente (`volver: false`), sin tocar las otras inscripciones. @returns {{ ok: boolean, motivo?: string }} */
export function volverDeEuropa(partida, decisiones, volver) {
  const motivo = volver ? motivoDeNoVolver(partida, decisiones) : null;
  if (motivo) return { ok: false, motivo };
  const { europa: { mercado, ...deEuropa } = {}, ...inscripciones } = decisiones.inscripciones ?? {};
  const europa = volver ? { ...deEuropa, mercado: { vuelve: true } } : deEuropa;
  decisiones.inscripciones = Object.keys(europa).length ? { ...inscripciones, europa } : inscripciones;
  return { ok: true };
}
