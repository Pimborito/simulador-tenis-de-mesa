// El plantel (v0.46): los alumnos del entrenador, primero los que necesitan algo.

import { alumnosOrdenados, cupo } from './comun.js';

export function vistaDelPlantel(partida, decisiones = {}) {
  const alumnos = alumnosOrdenados(partida, decisiones);
  const conPedido = alumnos.filter((a) => a.avisos.some((x) => x.tipo === 'pedido') || decisiones.aceptarPedidos?.includes(a.id));
  return {
    club: partida.mundo.clubes.find((c) => c.id === partida.entrenador.clubId)?.nombre ?? '—',
    cantidad: alumnos.length, cupo: cupo(partida),
    conAviso: alumnos.filter((a) => a.avisos.length).length,
    // "Aceptar todos los pedidos": hay pedidos y todos están aceptados (volver a tocarlo los deja sin aceptar).
    hayPedidos: conPedido.length > 0, todosAceptados: conPedido.length > 0 && conPedido.every((a) => decisiones.aceptarPedidos?.includes(a.id)),
    alumnos,
  };
}
