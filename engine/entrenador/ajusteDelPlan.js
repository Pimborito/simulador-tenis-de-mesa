// A quién le va cada plan táctico (v0.114.0): Agresivo le sirve al alumno que ataca mejor de lo que defiende, más todavía contra alguien que
// defiende poco, y Seguro al revés; los planes de lado, contra el lado flojo del rival. Son funciones puras de los dos jugadores: el partido
// usa `empujeDelPlan`, el plan automático `planQueConviene` y las pantallas `explicarPlan`. Solo vale para los planes del entrenador (un jugador
// del mundo sin entrenador juega Equilibrado y no pasa por acá). Números y textos en data/planesDelEntrenador.js.

import { AJUSTE_DEL_PLAN, TEXTOS_DEL_AJUSTE } from '../../data/planesDelEntrenador.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { limitar } from '../util.js';
import { llenar } from '../textos.js';

const PLANES_DE_ZONA = { reves: 'atacarReves', derecha: 'atacarDerecha' };

/** Cuánto más ataca que defiende, respecto de un jugador común y en partes de la escala (positivo: ataca). */
function perfil({ atributos: a }) {
  const { centro, escala } = AJUSTE_DEL_PLAN.perfil;
  return ((a.derecha + a.reves) / 2 - Math.max(a.bloqueo, a.defensa) - centro) / escala;
}

/** De -1 (le va Seguro) a 1 (le va Agresivo). Sin rival, solo por cómo juega él. */
export function ajusteAlAtaque(alumno, rival = null) {
  return limitar(perfil(alumno) + (rival ? perfil(rival) * AJUSTE_DEL_PLAN.perfil.pesoDelRival : 0), -1, 1);
}

/** Lo que suma o resta a su habilidad jugar este partido con un plan. */
export function empujeDelPlan(planId, alumno, rival) {
  const e = AJUSTE_DEL_PLAN.empuje[planId];
  return e ? e.base + e.porAjuste * ajusteAlAtaque(alumno, rival) : 0;
}

/** El lado más débil del rival (el mismo criterio que usa la IA, ver engine/partido/ia.js) y por cuánto. */
function ladoFlojo({ atributos: { derecha, reves } }) {
  return { lado: derecha < reves ? 'derecha' : 'reves', diferencia: Math.abs(derecha - reves) };
}

/** El plan que mejor le va contra este rival: el lado flojo, o Agresivo o Seguro si su juego lo pide más. */
export function planQueConviene(alumno, rival) {
  const { base, porDiferenciaDeLado } = AJUSTE_DEL_PLAN.prefiereElEstilo;
  const { lado, diferencia } = ladoFlojo(rival);
  const ajuste = ajusteAlAtaque(alumno, rival);
  if (Math.abs(ajuste) > base + porDiferenciaDeLado * diferencia) return ajuste > 0 ? 'agresivo' : 'seguro';
  return PLANES_DE_ZONA[lado];
}

/**
 * Si le va un plan y por qué, para mostrarlo. Sin rival (al elegir el plan de la semana) habla solo de su juego.
 * @returns {{ leVa: 'bien'|'igual'|'mal'|'depende', texto: string }}
 */
export function explicarPlan(planId, alumno, rival = null) {
  const T = TEXTOS_DEL_AJUSTE;
  const { seNota } = AJUSTE_DEL_PLAN;
  const zona = PLANES_TACTICOS[planId].zonaObjetivo;
  if (zona) {
    const vars = { lado: T.lados[zona] };
    if (!rival) return { leVa: 'depende', texto: llenar(T.lado.sinRival, vars) };
    const { lado, diferencia } = ladoFlojo(rival);
    const leVa = diferencia < seNota.diferenciaDeLado ? 'igual' : lado === zona ? 'bien' : 'mal';
    return { leVa, texto: llenar(T.lado[leVa], vars) };
  }
  if (!AJUSTE_DEL_PLAN.empuje[planId]) return { leVa: 'igual', texto: T.equilibrado };
  const ajuste = ajusteAlAtaque(alumno, rival);
  const haciaElPlan = ajuste * Math.sign(AJUSTE_DEL_PLAN.empuje[planId].porAjuste);
  const leVa = haciaElPlan >= seNota.ajuste ? 'bien' : haciaElPlan <= -seNota.ajuste ? 'mal' : 'igual';
  return { leVa, texto: llenar(T.estilo[leVa], { razones: leVa === 'igual' ? T.sinDiferencia : razonesDelAjuste(ajuste, alumno, rival) }) };
}

/** Lo que inclina el ajuste, y lo que tira para el otro lado, si lo hay. */
function razonesDelAjuste(ajuste, alumno, rival) {
  const T = TEXTOS_DEL_AJUSTE;
  const como = (p) => (Math.abs(p) < AJUSTE_DEL_PLAN.seNota.razon ? null : p > 0 ? 'ataca' : 'defiende');
  const razones = [[T.propio, como(perfil(alumno))], [T.rival, rival && como(perfil(rival))]].filter(([, clave]) => clave);
  const [aFavor, enContra] = [true, false].map((si) => razones.filter(([, clave]) => (clave === (ajuste > 0 ? 'ataca' : 'defiende')) === si).map(([textos, clave]) => textos[clave]).join(' y '));
  return enContra ? `${aFavor}, aunque ${enContra}` : aFavor;
}
