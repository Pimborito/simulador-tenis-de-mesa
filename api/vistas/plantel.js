// El plantel (v0.46): los alumnos del entrenador, primero los que necesitan algo.

import { delClub } from './clubes.js';
import { alumnosOrdenados, cupo, opcionesDePlan } from './comun.js';

export function vistaDelPlantel(partida, decisiones = {}) {
  const alumnos = alumnosOrdenados(partida, decisiones);
  const conPedido = alumnos.filter((a) => a.avisos.some((x) => x.tipo === 'pedido') || decisiones.aceptarPedidos?.includes(a.id));
  return {
    ...delClub(partida, partida.entrenador.clubId, '—'),
    cantidad: alumnos.length, cupo: cupo(partida),
    conAviso: alumnos.filter((a) => a.avisos.length).length,
    // "Aceptar todos los pedidos": hay pedidos y todos están aceptados (volver a tocarlo los deja sin aceptar).
    hayPedidos: conPedido.length > 0, todosAceptados: conPedido.length > 0 && conPedido.every((a) => decisiones.aceptarPedidos?.includes(a.id)),
    // El plan del time-out para todos: lo elegido esta semana, y sin elegir no se cambia nada ("a criterio" solo marca la opción).
    planGeneral: { inicialClave: decisiones.planGeneral?.inicial ?? null, siPierdeClave: decisiones.planGeneral?.siPierde ?? null, pendiente: Boolean(decisiones.planGeneral), opciones: opcionesDePlan() },
    alumnos,
  };
}
