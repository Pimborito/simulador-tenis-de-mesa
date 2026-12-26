// El plan táctico del usuario para los partidos que no decide en vivo (v0.90.0): uno fijo de PLANES_TACTICOS o el que elija su profe para cada rival, con la
// misma mirada (y los mismos errores) que en los partidos en vivo. Se guarda en `usuario.planTactico` (opcional): vale hasta que lo cambie, también cuando
// simula un partido en vivo desde el principio. Sin plan elegido, los partidos se juegan como siempre.

import { PLANES_TACTICOS } from '../../data/golpes.js';
import { PLAN_DEL_PROFE } from '../../data/planTactico.js';
import { consejoDePartido, consejoDeDobles, profeDelConsejo } from './consejos.js';

/** Elige el plan de base: una clave de PLANES_TACTICOS, 'profe', o null para volver a jugar sin plan. */
export function elegirPlanTactico({ usuario }, plan) {
  if (plan === null) { delete usuario.planTactico; return { ok: true }; }
  if (plan !== PLAN_DEL_PROFE.clave && !Object.hasOwn(PLANES_TACTICOS, plan)) return { ok: false, motivo: `El plan tiene que ser uno de: ${[...Object.keys(PLANES_TACTICOS), PLAN_DEL_PROFE.clave].join(', ')}` };
  usuario.planTactico = plan;
  return { ok: true };
}

/** Con qué plan sale a un partido el que eligió uno (clave de PLANES_TACTICOS). `lados`: los jugadores de cada lado; `lado`: el del usuario. No gasta azar. Lo usa partidosDelUsuario.js. */
export function planParaElPartido(partida, lados, lado) {
  const { usuario } = partida;
  if (usuario.planTactico !== PLAN_DEL_PROFE.clave) return usuario.planTactico;
  const rivales = lados[1 - lado];
  const companero = lados[lado].find((j) => j !== usuario);
  const consejo = companero ? consejoDeDobles(partida, usuario, companero, rivales) : consejoDePartido(partida, usuario, rivales[0]);
  return consejo?.plan ?? 'equilibrado';
}

/** Si hay un profe que pueda elegir el plan. */
export const hayProfeParaElPlan = (partida) => Boolean(profeDelConsejo(partida));

/** Cómo le fue con cada plan en los partidos que tiene guardados: { clave: { ganados, perdidos } }. Los que no dicen con qué plan se jugaron no cuentan. */
export function balancePorPlan({ carrera }) {
  const balance = Object.fromEntries(Object.keys(PLANES_TACTICOS).map((clave) => [clave, { ganados: 0, perdidos: 0 }]));
  for (const { partidos } of carrera.torneos) {
    for (const p of partidos ?? []) if (balance[p.plan] && !p.wo) balance[p.plan][p.gano ? 'ganados' : 'perdidos'] += 1;
  }
  return balance;
}
