// El ranking del TMT (v0.149.0; antes, solo lo del jugador en `ranking`): los que tienen rating, por división. Es uno solo para caballeros y damas, que juegan juntos.
// Solo lee. Las reglas están en engine/tmt.js.

import { CORTES_TMT, DIVISIONES_TMT, NOMBRES_DIVISION_TMT } from '../../data/tmt.js';
import { divisionTmt } from '../../engine/tmt.js';
import { delClub } from './clubes.js';
import { tablaDePuestos } from './tablaDePuestos.js';

/** Los que jugaron algún TMT y siguen jugando, del mayor al menor rating. */
const conRating = ({ mundo, usuario }) => [...mundo.jugadores, usuario].filter((j) => !j.retirado && j.tmt?.rating != null && j.tmt.torneos > 0).sort((a, b) => b.tmt.rating - a.tmt.rating);

/** Entre qué ratings está una división, escrito. */
function cortesDe(division) {
  const desde = CORTES_TMT[division];
  const hasta = CORTES_TMT[DIVISIONES_TMT[DIVISIONES_TMT.indexOf(division) - 1]];
  return { desde, hasta: hasta ? hasta - 1 : null, texto: !hasta ? `${desde} o más` : desde ? `De ${desde} a ${hasta - 1}` : `Menos de ${hasta}` };
}

/**
 * @param {{ division?: string }} [parametros] cuál mostrar (una clave de `divisiones`); por defecto, la del jugador o, si no tiene rating, la 8va
 */
export function vistaDelRankingTmt(partida, { division } = {}) {
  const { usuario } = partida;
  const todos = conRating(partida);
  const puestoGeneral = new Map(todos.map((j, i) => [j.id, i + 1]));
  const de = (clave) => todos.filter((j) => divisionTmt(j.tmt.rating) === clave);
  const laSuya = puestoGeneral.has(usuario.id) ? divisionTmt(usuario.tmt.rating) : null;
  const elegida = DIVISIONES_TMT.includes(division) ? division : laSuya ?? DIVISIONES_TMT.at(-1);
  const datosDe = (j) => ({ id: j.id, nombre: j.nombre, ...delClub(partida, j.clubId), rating: Math.round(j.tmt.rating), torneos: j.tmt.torneos, puestoGeneral: puestoGeneral.get(j.id) });
  return {
    jugadores: todos.length,
    divisiones: DIVISIONES_TMT.map((clave) => ({ clave, texto: NOMBRES_DIVISION_TMT[clave], rating: cortesDe(clave), jugadores: de(clave).length, esLaTuya: clave === laSuya })),
    tabla: { clave: elegida, texto: NOMBRES_DIVISION_TMT[elegida], rating: cortesDe(elegida), ...tablaDePuestos(de(elegida), datosDe, (j) => j.id === usuario.id) },
  };
}
