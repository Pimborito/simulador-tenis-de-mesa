// Interescuelas (v0.25): torneos para chicos que todavía no compiten en la federación (los que están arrancando, en el
// TMT o en la escuelita del club) y para quien se anote. No suman a ningún ranking; dan algo de reputación local y los
// profes miran: un podio del usuario puede traerle una oferta de club. Valores en data/carrera.js.

import { INTERESCUELAS } from '../../data/carrera.js';
import { jugarTorneo } from '../torneos.js';
import { juegaFederacion } from '../tmt.js';
import { puedeAnotarse } from '../wo.js';

const RAMAS = { m: 'Varones', f: 'Mujeres' };

/** Categoría del Interescuelas de un chico (null si no tiene edad). */
export function categoriaInterescuelas(edad) {
  return Object.entries(INTERESCUELAS.categorias).find(([, [desde, hasta]]) => edad >= desde && edad <= hasta)?.[0] ?? null;
}

/**
 * Juega una fecha del Interescuelas: un cuadro por categoría y rama (si una rama no llega al mínimo, juega con la
 * otra). Se siembra por ELO (no tienen ranking).
 * @param {boolean} [op.anotaUsuario]
 * @returns {{ torneos: Array<{ nombre, categoria, posiciones, campeonId }> }}
 */
export function jugarInterescuelas({ mundo, azar, nombreFecha, jugadorUsuario = null, anotaUsuario = false, jugarPartidoDe, decidirAbandono, lesionadosRecientes = new Set() }) {
  const i = INTERESCUELAS;
  const porCuadro = new Map();
  const anotar = (j) => {
    const categoria = categoriaInterescuelas(j.edad);
    if (!categoria) return;
    const clave = `${categoria}-${j.sexo}`;
    porCuadro.set(clave, [...(porCuadro.get(clave) ?? []), j]);
  };
  for (const j of mundo.jugadores) {
    if (!j.esNpc || j.retirado || juegaFederacion(j) || !puedeAnotarse(j, lesionadosRecientes, 'tmt')) continue;
    if (j.edad < i.edadMinima || j.edad > i.edadMaxima || !azar.chance(i.chanceVaUnChico)) continue;
    anotar(j);
  }
  const usuarioAnotado = jugadorUsuario && anotaUsuario && !jugadorUsuario.estado.lesion && categoriaInterescuelas(jugadorUsuario.edad);
  if (usuarioAnotado) anotar(jugadorUsuario);

  const torneos = [];
  for (const categoria of Object.keys(i.categorias)) {
    const varones = porCuadro.get(`${categoria}-m`) ?? [];
    const mujeres = porCuadro.get(`${categoria}-f`) ?? [];
    const cuadros = mujeres.length >= i.minimoPorCuadro ? [['m', varones], ['f', mujeres]] : [['m', [...varones, ...mujeres]]];
    for (const [rama, lista] of cuadros) {
      if (lista.length < i.minimoPorCuadro) continue;
      const conUsuario = usuarioAnotado && lista.includes(jugadorUsuario);
      const participantes = recortar(lista, i.maximoPorCuadro, conUsuario ? jugadorUsuario : null, azar);
      const nombre = `Interescuelas ${categoria === 'primaria' ? 'Primaria' : 'Secundaria'} ${RAMAS[rama]} ${nombreFecha}`;
      const t = jugarTorneo({ participantes, azar, nombre, valorSiembra: (j) => j.elo, jugarPartidoDe, decidirAbandono });
      torneos.push({ ...t, nombre, categoria });
    }
  }
  return { torneos };
}

/** Hasta `maximo` participantes al azar, siempre con el usuario si se anotó. */
function recortar(lista, maximo, usuario, azar) {
  if (lista.length <= maximo) return lista;
  const otros = azar.mezclar(lista.filter((j) => j !== usuario)).slice(0, usuario ? maximo - 1 : maximo);
  return usuario ? [usuario, ...otros] : otros;
}
