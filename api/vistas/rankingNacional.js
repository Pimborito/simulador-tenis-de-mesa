// El Ranking Nacional de la FATM (v0.149.0 completo; antes, solo lo del jugador en `ranking`): las tablas que hay, por categoría y rama, y cualquiera de ellas con sus puestos.
// Solo lee. Las reglas están en engine/nacional/rankingNacional.js.

import { CATEGORIAS, RAMAS, categoriasDelGrupo, edadDeTemporada, puedeJugarCategoria } from '../../data/categorias.js';
import { AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { todosLosJugadores } from '../../engine/mundo.js';
import { puestoEnElRanking } from '../../engine/nacional/rankingNacional.js';
import { textoDeCategoriaNacional } from './categorias.js';
import { delClub } from './clubes.js';
import { tablaDePuestos } from './tablaDePuestos.js';

/** Las tablas en el orden en que se muestran, por grupo; el motor les suma la rama (`sub15-f`). */
const maxis = categoriasDelGrupo('maxi').reverse();
const GRUPOS = [
  { clave: 'mayores', texto: 'Mayores', bases: ['tc'] },
  { clave: 'menores', texto: 'Menores', bases: categoriasDelGrupo('menores') },
  { clave: 'maxi', texto: 'Maxi', bases: maxis },
  { clave: 'dobles', texto: 'Dobles Maxi', bases: maxis.map((c) => `parejas-${c}`) },
];
const TABLAS = GRUPOS.flatMap(({ clave: grupo, texto, bases }) => bases.flatMap((base) => Object.entries(RAMAS).map(([rama, nombre]) => ({
  clave: `${base}-${rama}`, texto: textoDeCategoriaNacional(`${base}-${rama}`), grupo: { clave: grupo, texto }, rama: { clave: rama, texto: nombre },
}))));
const idsDe = (participante) => participante.split('+'); // una pareja es un solo participante, con los dos ids

/** Lo del jugador, para la pantalla `ranking`: las tablas individuales en las que figura (la de Todo Competidor y las que le sumaron resultados), con su puesto. */
export function rankingNacionalDelJugador({ mundo, usuario }) {
  const estado = mundo.rankingNacional;
  const claves = new Set([`tc-${usuario.sexo}`, ...estado.resultados.filter((r) => r.participante === usuario.id).map((r) => r.categoria)]);
  const op = { edadDe: (id) => (id === usuario.id ? usuario.edad : undefined), semana: mundo.semana };
  return [...claves].map((categoria) => {
    const lugar = puestoEnElRanking(estado, categoria, usuario.id, op);
    return lugar ? { categoria, texto: textoDeCategoriaNacional(categoria), puesto: lugar.puesto, total: lugar.total, deCuantos: (estado.tablas[categoria] ?? []).length } : null;
  }).filter(Boolean).sort((a, b) => a.puesto - b.puesto);
}

/** Si ya no tiene la edad: sus puntos quedan en la tabla de Menores hasta fin de año. */
function yaNoLaJuega({ mundo }, clave, jugador) {
  const base = clave.slice(0, clave.lastIndexOf('-'));
  return CATEGORIAS[base]?.grupo === 'menores' && Boolean(jugador) && !puedeJugarCategoria(base, edadDeTemporada(jugador.edad, mundo.semana));
}

function tablaCompleta(partida, clave) {
  const { mundo, usuario } = partida;
  const jugadores = new Map(todosLosJugadores(mundo, usuario).map((j) => [j.id, j]));
  const datosDe = ({ participante, total }) => {
    const suyos = idsDe(participante).map((id) => jugadores.get(id));
    return {
      id: participante, nombre: suyos.map((j) => j?.nombre ?? '—').join(' y '), ...delClub(partida, suyos.length === 1 ? suyos[0]?.clubId : null),
      afiliada: [...new Set(suyos.filter(Boolean).map((j) => AFILIADAS[j.afiliada ?? AFILIADA_DEL_MUNDO].sigla))].join(' y ') || null,
      puntos: Math.trunc(total), yaNoLaJuega: yaNoLaJuega(partida, clave, suyos[0]),
    };
  };
  const { texto, grupo, rama } = TABLAS.find((t) => t.clave === clave);
  return { clave, texto, grupo, rama, ...tablaDePuestos(mundo.rankingNacional.tablas[clave] ?? [], datosDe, (f) => idsDe(f.participante).includes(usuario.id)) };
}

/**
 * @param {{ tabla?: string }} [parametros] cuál mostrar (una clave de `tablas`); por defecto, la mejor del jugador o, si no está en ninguna, la de Todo Competidor de su rama
 */
export function vistaDelRankingNacional(partida, { tabla } = {}) {
  const { mundo, usuario } = partida;
  const suyas = new Map(rankingNacionalDelJugador(partida).map((t) => [t.categoria, t.puesto]));
  const tablas = TABLAS.map((t) => ({ ...t, participantes: mundo.rankingNacional.tablas[t.clave]?.length ?? 0, tuPuesto: suyas.get(t.clave) ?? null }));
  const elegida = tablas.some((t) => t.clave === tabla) ? tabla : [...suyas.keys()][0] ?? `tc-${usuario.sexo}`;
  return { tablas, tabla: tablaCompleta(partida, elegida) };
}
