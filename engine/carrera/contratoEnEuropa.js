// El contrato de quien vive en Europa (textos en data/contratoEnEuropa.js): volver antes de que termine (v0.134.0) y renovarlo cuando el equipo se lo ofrece (v0.135.0). Las dos
// son decisiones de la semana y se pueden deshacer: quedan en `decisiones.inscripciones.europa.mercado` (`vuelve` o `acepta`) y las aplica
// engine/internacional/mercadoEuropa.js al empezar la semana.

import { CONTRATO_EN_EUROPA as T } from '../../data/contratoEnEuropa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { viveAfuera } from '../jugador.js';
import { pasajeDeVuelta, sueldoEuropeoSemanal } from '../economia/costos.js';
import { anotadosAfuera } from './torneosDeAfuera.js';

const mercadoDe = (decisiones) => decisiones.inscripciones?.europa?.mercado ?? {};

/** Lo que decide del contrato (`{}`: nada), sin tocar las otras inscripciones. */
function decidir(decisiones, mercado) {
  const { europa: { mercado: anterior, ...deEuropa } = {}, ...inscripciones } = decisiones.inscripciones ?? {};
  const europa = Object.keys(mercado).length ? { ...deEuropa, mercado } : deEuropa;
  decisiones.inscripciones = Object.keys(europa).length ? { ...inscripciones, europa } : inscripciones;
}

// ---------------------------------------------------------------------------------------------------
// Volver antes

export const pidioVolver = (decisiones) => Boolean(mercadoDe(decisiones).vuelve);

/** Por qué no puede volver esta semana (null si puede). */
export function motivoDeNoVolver(partida, decisiones = {}) {
  const { motivos } = T.volver;
  if (!viveAfuera(partida.usuario)) return motivos.noViveAfuera;
  if (anotadosAfuera(decisiones).length) return motivos.torneo;
  return partida.economia.saldo + (decisiones.prestamo?.monto ?? 0) < pasajeDeVuelta(partida) ? motivos.sinPlata : null;
}

/** Lo que pierde si se vuelve ahora: el pasaje que paga, las semanas de contrato que le quedan y lo que dejaría de cobrar en ellas (a precios de hoy). */
export function loQuePierdeSiVuelve(partida) {
  const { economia, mundo, usuario: { residencia: r } } = partida;
  const semanas = Math.max(0, (r.hasta.anio - mundo.anio) * SEMANAS_POR_ANIO + r.hasta.semana - mundo.semana);
  return { pasaje: pasajeDeVuelta(partida), semanas, sueldos: sueldoEuropeoSemanal(economia, r.sueldo) * semanas };
}

/** Lo pide (en vez de renovar, si lo había decidido) o se arrepiente (`volver: false`). @returns {{ ok: boolean, motivo?: string }} */
export function volverDeEuropa(partida, decisiones, volver) {
  const motivo = volver ? motivoDeNoVolver(partida, decisiones) : null;
  if (motivo) return { ok: false, motivo };
  if (volver || pidioVolver(decisiones)) decidir(decisiones, volver ? { vuelve: true } : {});
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------------
// Renovar

/** La oferta de su equipo para seguir una temporada más, o null si no la tiene. */
export function ofertaDeRenovar({ mundo, usuario }) {
  return viveAfuera(usuario) ? mundo.internacional.europa.ofertasUsuario.find((o) => o.renovacion) ?? null : null;
}

/** Si esta semana decidió renovar. */
export const pidioRenovar = (partida, decisiones) => { const oferta = ofertaDeRenovar(partida); return Boolean(oferta) && mercadoDe(decisiones).acepta === oferta.id; };

/** Renueva o se arrepiente (`renovar: false`). @returns {{ ok: boolean, motivo?: string }} */
export function renovarEnEuropa(partida, decisiones, renovar) {
  const { motivos } = T.renovar;
  const oferta = ofertaDeRenovar(partida);
  if (!oferta) return { ok: false, motivo: motivos.sinOferta };
  if (renovar && pidioVolver(decisiones)) return { ok: false, motivo: motivos.vuelve };
  if (renovar || pidioRenovar(partida, decisiones)) decidir(decisiones, renovar ? { acepta: oferta.id } : {});
  return { ok: true };
}
