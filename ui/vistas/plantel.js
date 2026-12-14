// El plantel (v0.46): los alumnos del entrenador, primero los que necesitan algo.

import { alumnosOrdenados, cupo } from './comun.js';

export function vistaDelPlantel(partida, decisiones = {}) {
  const alumnos = alumnosOrdenados(partida, decisiones);
  return {
    club: partida.mundo.clubes.find((c) => c.id === partida.entrenador.clubId)?.nombre ?? '—',
    cantidad: alumnos.length, cupo: cupo(partida),
    conAviso: alumnos.filter((a) => a.avisos.length).length,
    alumnos,
  };
}
