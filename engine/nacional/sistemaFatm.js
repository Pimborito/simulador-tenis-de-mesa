// Sistema de competencia de la FATM (Reglamento de Competencias 2026, puntos 10 y 11), común al Campeonato
// Argentino y al Abierto de la República (los torneos continentales lo usan también, con el país en lugar de la
// afiliada):
// - Hasta 5 inscriptos, grupo único todos contra todos (10.3).
// - Desde 6, grupos de 3 con resto de 4, sembrados por rating en serpiente con exclusión por afiliada (11.1 y
//   11.3). El 1º y el 2º van a la llave A; el 3º y el 4º, a la llave B si la categoría la tiene (10.4).
// - Preclasificados: los de mejor rating entran directo a la llave A (10.5, Menores del Abierto).
// - Todo Competidor por etapas según inscriptos (10.6): Zona Clasificación, Zona Campeonato y Zona Top. Los que
//   vienen de una etapa anterior se siembran detrás de los que esperaban, en el orden de sus grupos (11.3.5).
// - Orden de los partidos de cada grupo (11.6 a 11.9).
// - Llave A (11.4): los preclasificados y los primeros de grupo son cabezas de serie (el 1º arriba de todo, el 2º
//   abajo de todo, los dos siguientes sorteados en el medio, y así por cuartos, octavos…); los byes van contra
//   ellos, en orden; los segundos se sortean, los del mismo grupo en la mitad opuesta a su primero, y se evita
//   que dos de la misma afiliada se crucen de entrada. La llave B se sortea sin mirar los grupos (11.5).
// Las posiciones usan los niveles de engine/torneos.js: 1 campeón, 2 final, 3 semifinal, 4 cuartos…; los
// eliminados en grupos siguen después de la última ronda de la llave A. Cada posición trae además su fase para el
// Ranking Nacional (Sistema de Puntaje 4.10, deducido de la planilla real): en la llave A, la ronda; quien queda
// afuera en un grupo, un escalón debajo de la primera ronda de la llave A; el campeón de la llave B, un escalón
// debajo del último puesto fuera de ella, y el finalista y los semifinalistas de la B, uno y dos más abajo (el
// resto de la llave B no puntúa: fase null). En el grupo único, la fase es el puesto.

import { SISTEMA_FATM as S, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { armarZonas, jugarZona, jugarLlave, crearFuncionJugar } from '../torneos.js';
import { jugarSerie } from '../equipos/serie.js';
import { jugarPartidoDobles } from '../partido/partido.js';
import { aplicarEfectosPartidoDobles } from '../partido/efectos.js';
import { registrarPartidoDeDobles } from '../dobles.js';
import { ratingParaSembrar } from './ratingFatm.js';
import { puestoMundial } from '../internacional/rankingMundial.js';

/** Afiliada de un jugador, pareja o equipo (los jugadores del mundo son de FeTeMBA; una pareja mixta, de ninguna). */
export function afiliadaDe(participante) {
  if (participante.jugadores) return participante.afiliada;
  return participante.afiliada ?? AFILIADA_DEL_MUNDO;
}

/** Pareja o equipo. Siembra: la suma del Rating FATM de sus 2 mejores (reglamento 11.2.2). */
export function crearEntidad(id, afiliada, jugadores) {
  const ratings = jugadores.map(ratingParaSembrar).sort((a, b) => b - a);
  return { id, afiliada, jugadores, siembra: ratings[0] + (ratings[1] ?? 0) };
}

/** Valor de siembra de cada participante (11.1 y 11.2): el Rating FATM del jugador o la suma de la pareja o equipo. */
export function valorDeSiembra(participante) {
  return participante.jugadores ? participante.siembra : ratingParaSembrar(participante);
}

/** Puesto de un jugador en el ranking mundial de mayores (para los preclasificados del Todo Competidor). */
export function puestoMundialDe(mundo) {
  return (p) => (p.jugadores ? null : puestoMundial(mundo.internacional.ranking, 'mayores', p.id));
}

/** Preclasificados de una categoría de Menores según la cantidad de inscriptos (10.5). */
export function preclasificadosMenores(inscriptos) {
  return S.preclasificadosMenores.find(([desde]) => inscriptos >= desde)?.[1] ?? 0;
}

/**
 * Juega una competencia (una categoría de una modalidad) con el sistema FATM.
 * @param {object} op
 * @param {Array} op.participantes jugadores, parejas o equipos (con id)
 * @param {function} op.jugar (a, b, ronda, { mejorDe, sinChances }) => ganador (ver crearJugarDeModalidad)
 * @param {function} [op.valor] (participante) => rating para sembrar (por defecto, el Rating FATM)
 * @param {object} op.azar
 * @param {boolean} [op.llaveB] el 3º y el 4º de grupo juegan la llave B
 * @param {number} [op.preclasificados] cuántos entran directo a la llave A
 * @param {function} [op.puestoMundialDe] (participante) => su puesto en el ranking mundial (null si no tiene): los del
 *   top mundial (topMundial) entran directo a la llave A, por puesto (Todo Competidor, 6.3.4 y 11.4.1)
 * @param {number} [op.topMundial]
 * @param {boolean} [op.porEtapas] Todo Competidor por etapas (10.6)
 * @param {number} [op.mejorDeLlaveA] sets de los partidos de la llave A
 * @param {function} [op.grupoDe] (participante) => de quién es, para no cruzarse de entrada (por defecto, la afiliada;
 *   en los torneos continentales, el país)
 * @returns {{ campeonId, podio: Array<{ puesto, ids, afiliada }>, posiciones: Array<{ id, nivel, llave, fase, ids, afiliada }> }}
 *   llave: 'A', 'B' o null (eliminado en grupos); en el grupo único, el nivel es el puesto; fase: la del Ranking
 *   Nacional (null si no puntúa); ids: los jugadores (uno, o los de la pareja o el equipo); afiliada: lo que da grupoDe
 */
export function jugarCompetenciaFatm({
  participantes, jugar, valor = valorDeSiembra, azar, llaveB = false, preclasificados = 0, puestoMundialDe = null, topMundial = 0,
  porEtapas = false, mejorDeLlaveA = 5, grupoDe = afiliadaDe,
}) {
  const puesto = (p) => puestoMundialDe?.(p) ?? Infinity;
  const delTopMundial = participantes.filter((p) => puesto(p) <= topMundial).sort((a, b) => puesto(a) - puesto(b));
  const resto = participantes.filter((p) => !delTopMundial.includes(p)).sort((a, b) => valor(b) - valor(a));
  const sembrados = [...delTopMundial, ...resto];
  const porId = new Map(participantes.map((p) => [p.id, p]));
  const op = { jugar, valor, azar, mejorDeLlaveA, grupoDe };
  const directos = Math.max(preclasificados, delTopMundial.length);
  let posiciones;
  if (sembrados.length <= S.grupoUnicoHasta) {
    const orden = jugarZona(sembrados, jugar, 'Grupo único', valor, { pasan: sembrados.length });
    posiciones = orden.map((p, i) => ({ id: p.id, nivel: i + 1, llave: 'A', fase: i + 1 }));
  } else if (porEtapas) {
    posiciones = jugarPorEtapas(sembrados, { ...op, directos: delTopMundial.length });
  } else {
    posiciones = jugarGruposYLlaves(sembrados, { ...op, llaveB, preclasificados: directos });
  }
  posiciones.sort((a, b) => a.nivel - b.nivel);
  const llaveA = posiciones.filter((p) => p.llave === 'A');
  const podio = llaveA.filter((p) => p.nivel <= 3).map((p) => {
    const participante = porId.get(p.id);
    return { puesto: p.nivel === 1 ? 'Campeón' : p.nivel === 2 ? 'Subcampeón' : 'Tercero', ids: idsDe(participante), afiliada: grupoDe(participante) };
  });
  return {
    campeonId: llaveA[0]?.id ?? null,
    podio,
    posiciones: posiciones.map((p) => ({ ...p, ids: idsDe(porId.get(p.id)), afiliada: grupoDe(porId.get(p.id)) })),
  };
}

function idsDe(participante) {
  return participante.jugadores ? participante.jugadores.map((j) => j.id) : [participante.id];
}

/** Menores, Senior, dobles y equipos: preclasificados, grupos, llave A y, si la hay, llave B. */
function jugarGruposYLlaves(sembrados, { jugar, valor, azar, mejorDeLlaveA, llaveB, preclasificados, grupoDe }) {
  const directos = sembrados.slice(0, preclasificados);
  const grupos = jugarGrupos(sembrados.slice(preclasificados), { jugar, valor, pasan: 2, nombre: 'Grupo', grupoDe });
  const cabezas = [...directos.map((p) => ({ p, grupo: null })), ...grupos.map((g, i) => ({ p: g[0], grupo: i }))];
  const segundos = grupos.map((g, i) => ({ p: g[1], grupo: i }));
  const a = jugarLlave(armarLlaveA(cabezas, segundos, azar, grupoDe), jugar, { mejorDeSegun: () => mejorDeLlaveA });
  const posiciones = a.resultados.map((r) => ({ id: r.id, nivel: r.nivel, llave: 'A', fase: r.nivel }));
  const terceros = grupos.map((g) => g[2]).filter(Boolean);
  const cuartos = grupos.map((g) => g[3]).filter(Boolean);
  if (llaveB && terceros.length + cuartos.length >= 2) {
    posiciones.push(...jugarLlaveB([...terceros, ...cuartos], jugar, azar, a.rondas + 1));
  } else {
    posiciones.push(...terceros.map((p) => ({ id: p.id, nivel: a.rondas + 2, llave: null, fase: a.rondas + 2 })));
    posiciones.push(...cuartos.map((p) => ({ id: p.id, nivel: a.rondas + 3, llave: null, fase: a.rondas + 2 })));
  }
  return posiciones;
}

/**
 * Todo Competidor por etapas (10.6):
 * - 6 a 24 inscriptos: solo Zona Top; 1º y 2º a la llave A, 3º y 4º a la llave B.
 * - 25 a 56: los 8 mejores esperan en la Zona Top; el resto juega la Zona Campeonato (el 1º sube, los demás van
 *   a la llave B). En la Zona Top, 1º y 2º a la llave A y el resto queda eliminado.
 * - 57 o más: además, los 9º a 16º esperan en la Zona Campeonato y el resto juega la Zona Clasificación (el 1º
 *   sube, los demás van a la llave B); en la Zona Campeonato, los que no ganan su grupo quedan eliminados.
 * Los preclasificados por el ranking mundial (los primeros directos) esperan en la llave A, como cabezas de serie.
 */
function jugarPorEtapas(todos, { jugar, valor, azar, mejorDeLlaveA, grupoDe, directos = 0 }) {
  const E = S.etapasTodoCompetidor;
  const preclasificados = todos.slice(0, directos);
  const sembrados = todos.slice(directos);
  const n = sembrados.length;
  let entranTop = sembrados;
  let haciaB = [];
  const eliminados = []; // { p, profundidad }: 2 en la Zona Top, 3 en la Zona Campeonato
  if (n >= E.campeonatoDesde) {
    const esperanTop = sembrados.slice(0, E.esperanTop);
    let campeonato = sembrados.slice(E.esperanTop);
    if (n >= E.clasificacionDesde) {
      const esperanCampeonato = campeonato.slice(0, E.esperanCampeonato);
      const clasificacion = jugarGrupos(campeonato.slice(E.esperanCampeonato), { jugar, valor, pasan: 1, nombre: 'Zona Clasificación, grupo', grupoDe });
      haciaB = clasificacion.flatMap((g) => g.slice(1));
      campeonato = [...esperanCampeonato, ...clasificacion.map((g) => g[0])];
    }
    const gruposCampeonato = jugarGrupos(campeonato, { jugar, valor, pasan: 1, nombre: 'Zona Campeonato, grupo', grupoDe });
    const noSuben = gruposCampeonato.flatMap((g) => g.slice(1));
    if (n >= E.clasificacionDesde) eliminados.push(...noSuben.map((p) => ({ p, profundidad: 3 })));
    else haciaB = noSuben;
    entranTop = [...esperanTop, ...gruposCampeonato.map((g) => g[0])];
  }
  const top = jugarGrupos(entranTop, { jugar, valor, pasan: 2, nombre: 'Zona Top, grupo', grupoDe });
  const cabezas = [...preclasificados.map((p) => ({ p, grupo: null })), ...top.map((g, i) => ({ p: g[0], grupo: i }))];
  const segundos = top.map((g, i) => ({ p: g[1], grupo: i }));
  const a = jugarLlave(armarLlaveA(cabezas, segundos, azar, grupoDe), jugar, { mejorDeSegun: () => mejorDeLlaveA });
  const restoTop = top.flatMap((g) => g.slice(2));
  if (n >= E.campeonatoDesde) eliminados.push(...restoTop.map((p) => ({ p, profundidad: 2 })));
  else haciaB = restoTop;

  const posiciones = a.resultados.map((r) => ({ id: r.id, nivel: r.nivel, llave: 'A', fase: r.nivel }));
  if (haciaB.length < 2) eliminados.push(...haciaB.map((p) => ({ p, profundidad: 3 })));
  posiciones.push(...eliminados.map(({ p, profundidad }) => ({ id: p.id, nivel: a.rondas + profundidad, llave: null, fase: a.rondas + profundidad })));
  if (haciaB.length >= 2) {
    const ultimaFase = Math.max(a.rondas + 1, ...eliminados.map(({ profundidad }) => a.rondas + profundidad));
    posiciones.push(...jugarLlaveB(haciaB, jugar, azar, ultimaFase));
  }
  return posiciones;
}

/** Una etapa de grupos de 3 con resto de 4 (serpiente y exclusión por afiliada o país). Devuelve cada grupo ordenado. */
function jugarGrupos(lista, { jugar, valor, pasan, nombre, grupoDe }) {
  const cantidad = Math.max(1, Math.floor(lista.length / S.tamanioGrupo));
  const grupos = armarZonas(lista, cantidad, { grupoDe });
  return grupos.map((g, i) => jugarZona(g, jugar, `${nombre} ${i + 1}`, valor, { pasan, fechas: fechasDelGrupo(g, pasan) }));
}

/** Fechas de un grupo en el orden del reglamento (11.6 a 11.9); otro tamaño, por el método del círculo. */
function fechasDelGrupo(grupo, pasan) {
  const orden = S.ordenDePartidos[`${grupo.length}-${Math.min(pasan, 2)}`];
  return orden ? orden.map((fecha) => fecha.map(([x, y]) => [grupo[x - 1], grupo[y - 1]])) : undefined;
}

/**
 * Ubica a los que entran a la llave A (11.4).
 * @param {Array<{ p, grupo }>} cabezas en orden: preclasificados por rating y después los primeros por grupo
 * @param {Array<{ p, grupo }>} segundos
 * @param {function} grupoDe afiliada (o país) de cada uno, para que no se crucen de entrada
 * @returns {Array} lugares de la llave en orden de cruce (null = bye)
 */
function armarLlaveA(cabezas, segundos, azar, grupoDe) {
  const tamanio = tamanioDeLlave(cabezas.length + segundos.length);
  const lugares = Array(tamanio).fill(null);
  const lugaresCabezas = lugaresDeCabezasDeSerie(tamanio, cabezas.length, azar);
  cabezas.forEach((c, i) => { lugares[lugaresCabezas[i]] = c.p; });

  // Byes: primero contra las cabezas, en orden; si sobran, contra segundos (un lugar de cada cruce vacío).
  const libres = new Set(lugares.map((p, i) => (p ? null : i)).filter((i) => i !== null));
  let byes = tamanio - cabezas.length - segundos.length;
  for (const lugar of lugaresCabezas) {
    if (byes === 0) break;
    if (libres.delete(lugar ^ 1)) byes--;
  }
  const crucesLibres = azar.mezclar([...libres].filter((i) => i % 2 === 0 && libres.has(i + 1)));
  for (const lugar of crucesLibres.slice(0, byes)) libres.delete(lugar + 1);

  const mitad = (i) => (i < tamanio / 2 ? 0 : 1);
  const lugarDelPrimero = new Map(cabezas.map((c, i) => [c.grupo, lugaresCabezas[i]]).filter(([g]) => g !== null));
  for (const { p, grupo } of azar.mezclar(segundos)) {
    const todos = [...libres];
    const primero = lugarDelPrimero.get(grupo);
    const opuestos = primero === undefined ? todos : todos.filter((i) => mitad(i) !== mitad(primero));
    const afiliada = grupoDe(p);
    const sinCruceDeAfiliada = (lista) => lista.filter((i) => !lugares[i ^ 1] || !afiliada || grupoDe(lugares[i ^ 1]) !== afiliada);
    const opciones = [sinCruceDeAfiliada(opuestos), opuestos, sinCruceDeAfiliada(todos), todos].find((l) => l.length);
    const lugar = azar.elegir(opciones);
    lugares[lugar] = p;
    libres.delete(lugar);
  }
  return lugares;
}

/**
 * Lugares de las cabezas de serie en una llave (0 es arriba de todo): la 1ª arriba, la 2ª abajo, y cada tanda
 * siguiente (3-4, 5-8, 9-16…) se sortea entre la casilla de abajo de los tramos impares y la de arriba de los pares.
 */
function lugaresDeCabezasDeSerie(tamanio, cantidad, azar) {
  const lugares = [0, tamanio - 1].slice(0, cantidad);
  const usados = new Set(lugares);
  for (let tramos = 2; lugares.length < cantidad && tramos <= tamanio; tramos *= 2) {
    const largo = tamanio / tramos;
    const tanda = Array.from({ length: tramos }, (_, t) => (t % 2 === 0 ? (t + 1) * largo - 1 : t * largo)).filter((i) => !usados.has(i));
    for (const lugar of azar.mezclar(tanda).slice(0, cantidad - lugares.length)) {
      lugares.push(lugar);
      usados.add(lugar);
    }
  }
  return lugares;
}

/**
 * Llave B: sorteada sin mirar de qué grupo viene cada uno (11.5); los byes, repartidos en cruces distintos.
 * faseAnterior: la última fase que puntúa fuera de la llave B; el campeón de la B queda un escalón debajo.
 */
function jugarLlaveB(lista, jugar, azar, faseAnterior) {
  const tamanio = tamanioDeLlave(lista.length);
  const byes = tamanio - lista.length;
  const mezclados = azar.mezclar(lista);
  const cruces = Array.from({ length: tamanio / 2 }, (_, i) => (i < byes ? [mezclados.pop(), null] : [mezclados.pop(), mezclados.pop()]));
  const b = jugarLlave(azar.mezclar(cruces).flat(), jugar, { sufijo: ' (llave B)' });
  return b.resultados.map((r) => ({ id: r.id, nivel: r.nivel, llave: 'B', fase: r.nivel <= 3 ? faseAnterior + r.nivel : null }));
}

function tamanioDeLlave(cantidad) {
  return 2 ** Math.ceil(Math.log2(Math.max(2, cantidad)));
}

/** Dónde van los partidos y las series de un contexto de `crearJugarDeModalidad` (para después sacar los de una competencia con `partidosDeUnJugador`). */
export const marcaDePartidos = (contexto) => ({ singles: contexto.singles.length, deEquipos: contexto.singlesDeEquipos?.length ?? 0, parejas: contexto.partidosDeParejas?.length ?? 0, series: contexto.series?.length ?? 0 });

/**
 * Los partidos que jugó `id` desde la `marca`: los singles (individuales y de las series por equipos), con la forma de los de
 * `crearFuncionJugar`, y los de pareja (dobles y mixto, y los dobles de las series), con la de `partidoDeParejas`.
 */
export function partidosDeUnJugador(contexto, marca, id) {
  const singles = [...contexto.singles.slice(marca.singles), ...(contexto.singlesDeEquipos?.slice(marca.deEquipos) ?? [])].filter((x) => x.aId === id || x.bId === id);
  const parejas = (contexto.partidosDeParejas?.slice(marca.parejas) ?? []).filter((x) => x.aIds.includes(id) || x.bIds.includes(id));
  return [...singles, ...parejas];
}

/**
 * El equipo en que estuvo `id` en una competencia por equipos y sus series desde la `marca`, haya jugado o no, para el historial: null si no estuvo en ninguno.
 * @returns {{ companeros: Array<string>, series: Array<{ ronda, rival, partidos: [suyos, del rival], gano, jugo }> }|null}
 */
export function equipoDeUnJugador(contexto, marca, id) {
  const ladoDe = ({ equipos }) => equipos.findIndex((e) => e.jugadores.some((j) => j.id === id));
  const suyas = contexto.series.slice(marca.series).filter((s) => ladoDe(s) >= 0);
  if (!suyas.length) return null;
  const equipo = suyas[0].equipos[ladoDe(suyas[0])];
  return {
    companeros: equipo.jugadores.map((j) => j.id).filter((x) => x !== id),
    series: suyas.map((s) => {
      const lado = ladoDe(s);
      return { ronda: s.ronda, rival: s.equipos[1 - lado].nombre, partidos: [s.partidos[lado], s.partidos[1 - lado]], gano: s.ganador === lado, jugo: s.jugaron.includes(id) };
    }),
  };
}

/**
 * Los partidos de una serie por equipos (el `detalle` de `jugarSerie`) con la forma de los de singles (`crearFuncionJugar`) y de pareja
 * (`partidoDeParejas`). Un partido con otra cantidad de jugadores por lado no se anota.
 * @returns {{ singles: Array, parejas: Array }}
 */
export function partidosDeLaSerie(detalle, ronda) {
  const singles = [], parejas = [];
  for (const d of detalle) {
    if (d.ids.every((lado) => lado.length === 1)) singles.push({ ronda, aId: d.ids[0][0], bId: d.ids[1][0], ganadorId: d.ids[d.ganador][0], sets: d.sets, wo: d.wo, abandono: null, ...conSuPlan(d) });
    else if (d.ids.every((lado) => lado.length === 2)) parejas.push(partidoDeParejas('dobles', ronda, d.ids[0], d.ids[1], d.ganador, d.sets, d));
  }
  return { singles, parejas };
}

/** El plan táctico con que lo jugó el usuario, si tenía uno (ver engine/carrera/planTactico.js). */
const conSuPlan = ({ planDelUsuario }) => (planDelUsuario ? { planDelUsuario } : {});

/** Un partido de pareja (dobles o mixto) con la forma que se anota en `contexto.partidosDeParejas`: los ids de cada lado, el lado que ganó y los sets. */
function partidoDeParejas(modalidad, ronda, aIds, bIds, ganador, sets, extra = {}) {
  return { ronda, modalidad, aIds, bIds, ganador, sets, wo: extra.wo ?? null, abandono: extra.abandono ?? null, ...conSuPlan(extra) };
}

/**
 * Función de partido de cada modalidad: singles, parejas (dobles y mixto) o series de equipos. Quien abandona
 * lesionado da W.O. en lo que le queda del evento (las ausencias se comparten entre modalidades).
 * @param {string} modalidad 'individual', 'dobles', 'mixto' o 'equipos'
 * @param {string} nombre nombre completo de la competencia
 * @param {object} contexto { azar, ausencias: Map, jugarPartidoDe, decidirAbandono, partidos: número de partidos
 *   de dobles y de equipos (se suma), singles: Array (los singles jugados), ambito?: de la reputación ('nacional' por
 *   defecto), sistemaEquipos?: de las series (el del Campeonato Argentino por defecto), singlesDeEquipos?: Array (si está, recibe los singles
 *   de las series con la forma de los de `crearFuncionJugar`, para quien quiera anotar los partidos de un jugador), partidosDeParejas?: Array
 *   (si está, recibe los dobles y el mixto, y los dobles de las series, con la forma de `partidoDeParejas`), series?: Array (si está, recibe cada serie de equipos, para `equipoDeUnJugador`), pedidoDeDobles?: ver jugarSerie }
 */
export function crearJugarDeModalidad(modalidad, nombre, contexto) {
  const { azar, ausencias, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null, ambito = 'nacional', sistemaEquipos = 'argentino' } = contexto;
  const afuera = (j) => (ausencias.get(j.id)?.partidos ?? 0) > 0;
  const retirar = (id) => ausencias.set(id, { motivo: 'lesion', certificado: true, partidos: 99, porAbandono: true });

  if (modalidad === 'individual') {
    return crearFuncionJugar({ azar, nombre, partidos: contexto.singles, importante: true, jugarPartidoDe, ausencias, decidirAbandono, ambito });
  }
  if (modalidad === 'equipos') {
    return (a, b, ronda) => {
      const presentes = [a, b].map((e) => e.jugadores.filter((j) => !afuera(j)));
      const serie = jugarSerie({
        equipos: [a, b], presentes, sistema: sistemaEquipos, azar, playoff: !ronda.startsWith('Grupo'), cortaAlDefinir: true, ordenFijo: [Boolean(a.ordenDelTecnico), Boolean(b.ordenDelTecnico)],
        sumaAlRanking: false, nombre, jugarPartidoDe, decidirAbandono, pedidoDeDobles, ambito,
      });
      contexto.partidos += serie.detalle.length;
      const { singles, parejas } = partidosDeLaSerie(serie.detalle, ronda);
      contexto.singlesDeEquipos?.push(...singles);
      contexto.partidosDeParejas?.push(...parejas);
      contexto.series?.push({ ronda, equipos: [a, b], partidos: serie.partidos, ganador: serie.ganador, jugaron: serie.detalle.flatMap((d) => d.ids.flat()) });
      serie.abandonos.forEach(retirar);
      return serie.ganador === 1 ? b : a;
    };
  }
  // Dobles y mixto: una pareja con alguien afuera pierde por W.O.
  return (a, b, ronda, { mejorDe = 5 } = {}) => {
    const ids = [a, b].map((p) => p.jugadores.map((j) => j.id));
    const fuera = [a, b].map((p) => p.jugadores.some(afuera));
    if (fuera[0] || fuera[1]) {
      const ganador = fuera[0] && !fuera[1] ? 1 : 0;
      const set = ganador === 0 ? [11, 0] : [0, 11];
      contexto.partidosDeParejas?.push(partidoDeParejas(modalidad, ronda, ids[0], ids[1], ganador, Array.from({ length: Math.ceil(mejorDe / 2) }, () => [...set]), { wo: { motivo: 'lesion', certificado: true } }));
      return ganador === 0 ? a : b;
    }
    const r = jugarPartidoDe?.(a.jugadores, b.jugadores, { modalidad, ronda, nombre, mejorDe, decidirAbandono })
      ?? jugarPartidoDobles({ parejaA: a.jugadores, parejaB: b.jugadores, azar, mejorDe, decidirAbandono });
    contexto.partidosDeParejas?.push(partidoDeParejas(modalidad, ronda, ids[0], ids[1], r.ganador, r.sets, r));
    aplicarEfectosPartidoDobles(r, a.jugadores, b.jugadores, { importante: true });
    for (const p of [a, b]) registrarPartidoDeDobles(p.jugadores);
    contexto.partidos += 1;
    if (r.abandono) retirar(r.abandono.jugadorId);
    return r.ganador === 0 ? a : b;
  };
}
