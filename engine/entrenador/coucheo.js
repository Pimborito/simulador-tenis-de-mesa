// Coucheo del entrenador entre sets (v0.42): una cosa por pausa, desde el banco, con el partido seguido en vivo (ver
// jugarPartidoPorPasos en engine/partido/partido.js). Este archivo calcula qué efecto tiene; el partido lo aplica a su contexto.
//
//   indicacion: cambia el plan del alumno para el set que viene (si lo cumple, la misma chance del plan previo).
//   motivar:    sube la habilidad en todos los golpes (`empuje`); sirve más al desanimado y, con estrés alto, suma presión (nervios).
//   calmar:     baja los nervios en los puntos clave; sirve más cuanto más estrés trae.
// Todo escala con lo que el alumno cumple al entrenador (planDelEntrenador.cumple); sin entrenador no hay coucheo.

import { COUCHEO } from '../../data/entrenador.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { limitar } from '../util.js';

/** Cuánto sirve una cosa según un valor que va de `desde` (nada) a `hasta` (todo). */
function proporcion(valor, desde, hasta) {
  return limitar((valor - desde) / (hasta - desde), 0, 1);
}

/**
 * @param {object} alumno con estado y planDelEntrenador
 * @param {{ tipo: string, plan?: string }} pedido lo que hace el entrenador
 * @returns {{ tipo: string, plan?: string, cumplido?: boolean, ajusteNervios: number, empuje: number }|null} null si no se puede
 *   (sin entrenador, tipo que no existe o plan que no existe); ajusteNervios y empuje son lo que se SUMA al contexto del alumno
 */
export function coucheoEnVivo(alumno, pedido, azar) {
  const datos = alumno.planDelEntrenador;
  if (!datos || datos.ausente || !COUCHEO.tipos.includes(pedido?.tipo)) return null;
  const cumple = datos.cumpleEnElBanco ?? datos.cumple; // lo que pesa su Banco (v0.163)
  const efecto = { tipo: pedido.tipo, ajusteNervios: 0, empuje: 0 };
  const e = alumno.estado;
  if (pedido.tipo === 'indicacion') {
    if (!PLANES_TACTICOS[pedido.plan]) return null;
    efecto.plan = pedido.plan;
    efecto.cumplido = azar.chance(cumple);
  } else if (pedido.tipo === 'calmar') {
    const c = COUCHEO.calmar;
    efecto.ajusteNervios = -c.nervios * cumple * proporcion(e.estres, c.estresMinimo, c.estresPleno);
  } else {
    const m = COUCHEO.motivar;
    efecto.empuje = m.empuje * cumple * (1 - proporcion(e.animo, m.animoPleno, m.animoNulo));
    efecto.ajusteNervios = m.presion * proporcion(e.estres, m.estresDePresion, 100);
  }
  return efecto;
}
