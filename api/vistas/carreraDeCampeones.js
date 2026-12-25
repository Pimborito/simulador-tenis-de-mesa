// La Carrera de Campeones de FeTeMBA (v0.126.0 completa; antes, solo lo del jugador en `ranking`): las tablas que hay, cualquiera de ellas con sus puestos y cuántos clasifican al
// Campeonato Argentino. Solo lee. Las reglas están en engine/carreraCampeones.js y engine/nacional/delegaciones.js.

import { RAMAS } from '../../data/categorias.js';
import { AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { tablaOrdenada } from '../../engine/carreraCampeones.js';
import { lugaresExtra } from '../../engine/nacional/campeonato.js';
import { categoriasDelNacional, lugaresPorLaCarrera } from '../../engine/nacional/delegaciones.js';
import { textoDeCategoriaNacional } from './categorias.js';
import { delClub } from './clubes.js';

const FILAS = 100;
const HONOR = 'honor';
const textoDeLaTabla = (clave) => (clave === HONOR ? 'División de Honor' : textoDeCategoriaNacional(clave));
const puestoEn = (ids, usuario) => ids.indexOf(usuario.id) + 1 || null;

/** Los jugadores por id, con el del usuario. */
const jugadoresPorId = ({ mundo, usuario }) => new Map([...mundo.jugadores, usuario].map((j) => [j.id, j]));

/** Su puesto final en cada tabla de la temporada que cerró, o null si todavía no cerró ninguna. */
function temporadaAnterior({ mundo, usuario }) {
  const anterior = mundo.carrerasCerradas.at(-1);
  if (!anterior) return null;
  const puestos = Object.entries(anterior.categorias).map(([clave, ids]) => ({ clave, texto: textoDeLaTabla(clave), puesto: puestoEn(ids, usuario) })).filter((x) => x.puesto);
  return { temporada: anterior.temporada, puestos };
}

/** Lo del jugador, para la pantalla `ranking`: las tablas en las que ya sumó puntos, con su puesto y los primeros, y cómo terminó la temporada anterior. */
export function carreraDeCampeonesDelJugador(partida) {
  const { usuario, mundo } = partida;
  const jugadores = jugadoresPorId(partida);
  const tablas = Object.entries(mundo.carreraCampeones.tablas).map(([clave, { torneos }]) => {
    const orden = tablaOrdenada(mundo.carreraCampeones, clave);
    const puesto = puestoEn(orden.map((f) => f.id), usuario);
    if (!puesto) return null;
    const fila = (f, i) => ({ puesto: i + 1, nombre: jugadores.get(f.id)?.nombre ?? '—', puntos: f.puntos, esVos: f.id === usuario.id });
    return { clave, texto: textoDeLaTabla(clave), torneos, puesto, deCuantos: orden.length, puntos: orden[puesto - 1].puntos, primeros: orden.slice(0, 5).map(fila) };
  }).filter(Boolean).sort((a, b) => a.puesto - b.puesto);
  return { temporada: mundo.carreraCampeones.temporada, tablas, anterior: temporadaAnterior(partida) };
}

/** Cuántos de la tabla clasifican al próximo Campeonato Argentino: el doble si le toca ser sede, que se sortea al empezar. */
function quienesClasifican({ mundo }, clave) {
  const extra = lugaresExtra(mundo.nacional, AFILIADA_DEL_MUNDO, clave);
  const lugares = lugaresPorLaCarrera({ esSede: false, extra });
  const siEsSede = lugaresPorLaCarrera({ esSede: true, extra });
  return { lugares, siEsSede, texto: `Clasifican ${lugares} al Campeonato Argentino (${siEsSede} si ${AFILIADAS[AFILIADA_DEL_MUNDO].sigla} es sede). Si alguno no puede ir, entra el que sigue.` };
}

/** Una tabla entera, hasta 100 puestos, y el puesto del jugador aunque quede más abajo. */
function tablaCompleta(partida, clave) {
  const { usuario, mundo } = partida;
  const orden = tablaOrdenada(mundo.carreraCampeones, clave);
  const clasifican = quienesClasifican(partida, clave);
  const jugadores = jugadoresPorId(partida);
  const fila = (f, i) => {
    const j = jugadores.get(f.id);
    return { puesto: i + 1, id: f.id, nombre: j?.nombre ?? '—', ...delClub(partida, j?.clubId), puntos: f.puntos, clasifica: f.puntos > 0 && i < clasifican.lugares, esVos: f.id === usuario.id };
  };
  const suyo = orden.findIndex((f) => f.id === usuario.id);
  return { clave, texto: textoDeLaTabla(clave), torneos: mundo.carreraCampeones.tablas[clave]?.torneos ?? 0, deCuantos: orden.length, clasifican, filas: orden.slice(0, FILAS).map(fila), vos: suyo < 0 ? null : fila(orden[suyo], suyo) };
}

/**
 * @param {{ tabla?: string }} [parametros] cuál mostrar (una clave de `tablas`); por defecto, la mejor del jugador o, si no está en ninguna, la de Honor de su rama
 */
export function vistaDeLaCarreraDeCampeones(partida, { tabla } = {}) {
  const { usuario, mundo } = partida;
  const suyas = new Map(carreraDeCampeonesDelJugador(partida).tablas.map((t) => [t.clave, t.puesto]));
  const tablas = categoriasDelNacional().map(({ clave, sexo }) => ({
    clave, texto: textoDeLaTabla(clave), rama: { clave: sexo, texto: RAMAS[sexo] }, jugadores: Object.keys(mundo.carreraCampeones.tablas[clave]?.jugadores ?? {}).length, tuPuesto: suyas.get(clave) ?? null,
  }));
  const elegida = tablas.some((t) => t.clave === tabla) ? tabla : [...suyas.keys()][0] ?? (usuario.sexo === 'f' ? 'mayores-f' : HONOR);
  return { temporada: mundo.carreraCampeones.temporada, tablas, tabla: tablaCompleta(partida, elegida), anterior: temporadaAnterior(partida) };
}
