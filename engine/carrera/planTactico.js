// El plan táctico del usuario para los partidos que no decide en vivo (v0.90.0): uno fijo de PLANES_TACTICOS o el que elija su profe para cada rival, con la
// misma mirada (y los mismos errores) que en los partidos en vivo. Se guarda en `usuario.planTactico` (opcional): vale hasta que lo cambie, también cuando
// simula un partido en vivo desde el principio. Sin plan elegido, los partidos se juegan como siempre.

import { PLANES_TACTICOS } from '../../data/golpes.js';
import { PLAN_DEL_PROFE } from '../../data/planTactico.js';
import { jugarPartido, jugarPartidoDobles } from '../partido/partido.js';
import { consejoDePartido, consejoDeDobles, profeDelConsejo } from './consejos.js';

/** Elige el plan de base: una clave de PLANES_TACTICOS, 'profe', o null para volver a jugar sin plan. */
export function elegirPlanTactico({ usuario }, plan) {
  if (plan === null) { delete usuario.planTactico; return { ok: true }; }
  if (plan !== PLAN_DEL_PROFE.clave && !Object.hasOwn(PLANES_TACTICOS, plan)) return { ok: false, motivo: `El plan tiene que ser uno de: ${[...Object.keys(PLANES_TACTICOS), PLAN_DEL_PROFE.clave].join(', ')}` };
  usuario.planTactico = plan;
  return { ok: true };
}

/** Con qué plan sale a un partido (clave de PLANES_TACTICOS). `lados`: los jugadores de cada lado; `lado`: el del usuario. No gasta azar. */
function planParaElPartido(partida, lados, lado) {
  const { usuario } = partida;
  if (usuario.planTactico !== PLAN_DEL_PROFE.clave) return usuario.planTactico;
  const rivales = lados[1 - lado];
  const companero = lados[lado].find((j) => j !== usuario);
  const consejo = companero ? consejoDeDobles(partida, usuario, companero, rivales) : consejoDePartido(partida, usuario, rivales[0]);
  return consejo?.plan ?? 'equilibrado';
}

/** Si hay un profe que pueda elegir el plan. */
export const hayProfeParaElPlan = (partida) => Boolean(profeDelConsejo(partida));

/**
 * El gancho `jugarPartidoDe` (ver crearFuncionJugar) de la semana del usuario con su plan: se lo pasa en `info.plan` a quien juega sus partidos y, si nadie los
 * juega, los juega el motor con ese plan. El resultado lleva `planDelUsuario`, para su historial. Sin plan elegido devuelve el gancho como vino.
 * @param {function} [jugarPartidoDe] el de la semana (los partidos en vivo de la API)
 */
export function jugarConSuPlan(partida, jugarPartidoDe) {
  const { usuario, azar } = partida;
  if (!usuario.planTactico) return jugarPartidoDe;
  return (a, b, info) => {
    const lados = [a, b].map((l) => [l].flat());
    const lado = lados.findIndex((l) => l.includes(usuario));
    if (lado < 0) return jugarPartidoDe?.(a, b, info) ?? null;
    const plan = planParaElPartido(partida, lados, lado);
    const opciones = { azar, mejorDe: info.mejorDe, ajusteNervios: info.ajusteNervios, decidirAbandono: info.decidirAbandono, [lado === 0 ? 'planA' : 'planB']: plan };
    const resultado = jugarPartidoDe?.(a, b, { ...info, plan })
      ?? (lados[0].length === 2 ? jugarPartidoDobles({ ...opciones, parejaA: a, parejaB: b }) : jugarPartido({ ...opciones, jugadorA: a, jugadorB: b }));
    return { planDelUsuario: plan, ...resultado };
  };
}

/** Cómo le fue con cada plan en los partidos que tiene guardados: { clave: { ganados, perdidos } }. Los que no dicen con qué plan se jugaron no cuentan. */
export function balancePorPlan({ carrera }) {
  const balance = Object.fromEntries(Object.keys(PLANES_TACTICOS).map((clave) => [clave, { ganados: 0, perdidos: 0 }]));
  for (const { partidos } of carrera.torneos) {
    for (const p of partidos ?? []) if (balance[p.plan] && !p.wo) balance[p.plan][p.gano ? 'ganados' : 'perdidos'] += 1;
  }
  return balance;
}
