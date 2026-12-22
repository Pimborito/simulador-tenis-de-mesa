// El plan táctico del jugador para los partidos que no decide en vivo (v0.90.0). Las reglas están en engine/carrera/planTactico.js.

import { PLANES_TACTICOS } from '../../data/golpes.js';
import { TEXTOS_DE_PLANES, PLAN_DEL_PROFE } from '../../data/planTactico.js';
import { balancePorPlan, hayProfeParaElPlan } from '../../engine/carrera/planTactico.js';

/** Un plan como lo ve la interfaz (`{ clave, nombre }`), o null. */
export const planVisto = (clave) => (PLANES_TACTICOS[clave] ? { clave, nombre: PLANES_TACTICOS[clave].nombre } : null);

export function vistaDelPlanTactico(partida) {
  const elegido = partida.usuario.planTactico ?? null;
  const balance = balancePorPlan(partida);
  const hayProfe = hayProfeParaElPlan(partida);
  return {
    elegido,
    planes: Object.entries(PLANES_TACTICOS).map(([clave, { nombre }]) => ({ clave, nombre, texto: TEXTOS_DE_PLANES[clave], elegido: clave === elegido, ...balance[clave] })),
    delProfe: { ...PLAN_DEL_PROFE, elegido: elegido === PLAN_DEL_PROFE.clave, disponible: hayProfe, motivo: hayProfe ? null : 'Tu club no tiene profe: mientras tanto se juega equilibrado' },
  };
}
