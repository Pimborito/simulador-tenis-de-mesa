// Liga de Equipos de FeTeMBA (reglamento del 2° semestre 2026; decisiones del 10/12/2026 en el registro).
// Se juega por semestre, en las fechas del calendario (data/calendario.js, cada una con su etapa):
// - Zonas clasificación: zonas de 4 (resto de 3) por sorteo, con exclusión por club; en Honor y 1ra los dos
//   primeros lugares de cada zona van por serpiente según la fuerza del equipo. Pasan 2. Las series de la
//   zona se reparten entre las fechas de la etapa.
// - Zonas campeonato: igual, con los clasificados. Pasan 2.
// - Play-off: llave con los clasificados (1ro y 2do de una zona en mitades opuestas) y 3er puesto.
// Si una etapa tiene una sola zona, se pasa directo al play-off con 4 (o con 2 si hay 3 equipos o menos).
//
// Estado (mundo.liga): { semestre, categorias: { [categoria]: estado de la categoría }, anterior, campeones: [] }
// - De cada categoría: { categoria, equipos, etapa, zonas: las que se están jugando, cerradas: [{ etapa, zonas }] las de cada etapa que terminó, ya ordenadas,
//   clasificados: los que pasaron al play-off, playoff: sus series, con `ronda`, resultado: el podio }.
// - anterior: { semestre, categorias } de la última edición terminada, o null. Cómo va cada una se arma en comoVa.js.

import { CATEGORIAS_LIGA, FORMATO_LIGA, SISTEMA_DE_CATEGORIA } from '../../data/liga.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { armarEquiposDelSemestre, cambiosEnLaLista } from './equipos.js';
import { jugarSerie, integrantesDeLasSeries, serieParaGuardar } from '../equipos/serie.js';
import { ordenarZona } from '../equipos/tabla.js';
import { rondasTodosContraTodos, fechasQueQuedan, rondasDeEstaFecha, semestreDe } from '../equipos/fixture.js';
import { armarZonas, jugarLlave } from '../torneos.js';
import { ausenciasDeLaFecha } from '../wo.js';
import { CHANCES_WO } from '../../data/wo.js';

const ORDEN_ETAPAS = ['clasificacion', 'campeonato', 'playoff', 'terminada'];
const CATEGORIAS_CON_SIEMBRA = ['honor', 'primera'];
const CAMPEONES_GUARDADOS = 60;
const TERCER_PUESTO = 'Tercer puesto';

export function crearEstadoLiga() {
  return { semestre: null, categorias: {}, anterior: null, campeones: [] };
}

/**
 * Juega la fecha de la Liga de esta semana.
 * @param {object} op
 * @param {object} op.mundo
 * @param {object} op.evento del calendario (con etapa)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { juega: false } para no anotarse en el semestre;
 *   { ausencia: { motivo, certificado } } para faltar a esta fecha
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @param {{ jugador, respuestas }} [op.pedidoDeDobles] ver jugarSerie
 * @returns {{ series: Array, jugaron: Set<string>, campeones: Array }}
 */
export function jugarFechaLiga({ mundo, evento, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null }) {
  const liga = mundo.liga;
  const clave = `${mundo.anio}-${semestreDe(mundo.semana)}`;
  if (evento.etapa === 'clasificacion' && liga.semestre !== clave) iniciarSemestre(liga, clave, mundo, azar, jugadorUsuario, inscripcionUsuario);
  const resumen = { series: [], jugaron: new Set(), campeones: [] };
  if (liga.semestre !== clave) return resumen; // el mundo arrancó con el semestre empezado

  const porId = new Map(mundo.jugadores.map((j) => [j.id, j]));
  if (jugadorUsuario) porId.set(jugadorUsuario.id, jugadorUsuario);
  const anotados = Object.values(liga.categorias).flatMap((c) => c.equipos.flatMap((e) => e.jugadorIds)).map((id) => porId.get(id)).filter(Boolean);
  const ausencias = ausenciasDeLaFecha(anotados, azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });
  const contexto = { azar, porId, ausencias, jugarPartidoDe, decidirAbandono, pedidoDeDobles, resumen, mundo, jugadorUsuario, nombreFecha: evento.detalle };

  for (const categoria of CATEGORIAS_LIGA) {
    const estado = liga.categorias[categoria];
    if (!estado || estado.etapa === 'terminada') continue;
    ponerAlDia(estado, evento.etapa, contexto);
    if (estado.etapa === evento.etapa && estado.etapa !== 'playoff') jugarRondasDeLaFecha(estado, fechasQueQuedan(evento, true).length, contexto);
    if (estado.etapa === 'playoff' && evento.etapa === 'playoff') jugarPlayoff(estado, contexto);
  }
  for (const c of resumen.campeones) liga.campeones.push({ semestre: clave, ...c });
  if (liga.campeones.length > CAMPEONES_GUARDADOS) liga.campeones.splice(0, liga.campeones.length - CAMPEONES_GUARDADOS);
  return resumen;
}

/** Lista de buena fe y zonas clasificación de cada categoría. */
function iniciarSemestre(liga, clave, mundo, azar, jugadorUsuario, inscripcionUsuario) {
  const equipos = armarEquiposDelSemestre({ jugadores: mundo.jugadores, clubes: mundo.clubes, azar, jugadorUsuario, inscripcionUsuario });
  const jugadas = Object.values(liga.categorias);
  if (jugadas.length && jugadas.every((c) => c.etapa === 'terminada')) liga.anterior = { semestre: liga.semestre, categorias: liga.categorias };
  liga.semestre = clave;
  liga.categorias = {};
  for (const categoria of CATEGORIAS_LIGA) {
    const lista = equipos[categoria];
    if (lista.length < 2) continue; // sin rivales no hay competencia
    liga.categorias[categoria] = { categoria, equipos: lista, etapa: 'clasificacion', zonas: armarZonasLiga(lista, categoria, azar), cerradas: [], clasificados: null, playoff: [], resultado: null };
  }
}

// ---------------------------------------------------------------------------------------------------
// Zonas

function cantidadDeZonas(n) {
  if (n <= 5) return 1;
  let zonas = Math.ceil(n / FORMATO_LIGA.tamanioZona);
  while (n / zonas < 3) zonas--;
  return zonas;
}

/** Zonas por sorteo con exclusión por club; en Honor y 1ra, los dos primeros lugares por serpiente. */
function armarZonasLiga(equipos, categoria, azar) {
  const cantidad = cantidadDeZonas(equipos.length);
  let orden;
  if (CATEGORIAS_CON_SIEMBRA.includes(categoria)) {
    const porFuerza = [...equipos].sort((a, b) => b.fuerza - a.fuerza);
    orden = [...porFuerza.slice(0, cantidad * 2), ...azar.mezclar(porFuerza.slice(cantidad * 2))];
  } else {
    orden = azar.mezclar(equipos);
  }
  return armarZonas(orden, cantidad).map((zona) => ({ equipoIds: zona.map((e) => e.id), rondas: rondasTodosContraTodos(zona.map((e) => e.id)), siguiente: 0, series: [] }));
}

/** Juega la parte de las rondas que le toca a esta fecha (las que faltan, repartidas entre las fechas que quedan). */
function jugarRondasDeLaFecha(estado, fechas, contexto) {
  for (const zona of estado.zonas) {
    const faltan = zona.rondas.length - zona.siguiente;
    const ahora = rondasDeEstaFecha(faltan, fechas);
    for (let k = 0; k < ahora; k++) jugarRonda(estado, zona, contexto);
  }
  if (estado.zonas.every((z) => z.siguiente >= z.rondas.length) && fechas <= 1) cerrarEtapa(estado, contexto);
}

function jugarRonda(estado, zona, contexto) {
  const ronda = zona.rondas[zona.siguiente];
  const ultima = zona.siguiente === zona.rondas.length - 1;
  zona.siguiente += 1;
  // En la última ronda, un equipo que ya no puede pasar a veces no se presenta.
  const noVienen = ultima ? equiposQueNoVienen(estado, zona, contexto) : new Set();
  for (const [a, b] of ronda) zona.series.push(serieParaGuardar(serieEntre(estado, a, b, false, contexto, noVienen), contexto.mundo.semana));
}

/**
 * Equipos sin chances de pasar la zona que dan W.O. en su última serie (CHANCES_WO.equipoSinChances). Sin chances:
 * aunque gane la última serie, no llega a las series ganadas del último que pasa hoy.
 */
function equiposQueNoVienen(estado, zona, { azar, jugadorUsuario }) {
  const ganadas = new Map(zona.equipoIds.map((id) => [id, 0]));
  for (const s of zona.series) if (s.ganador != null) ganadas.set(s.ids[s.ganador], ganadas.get(s.ids[s.ganador]) + 1);
  const pasan = Math.min(FORMATO_LIGA.pasan, zona.equipoIds.length - 1);
  const corte = [...ganadas.values()].sort((a, b) => b - a)[pasan - 1];
  const delUsuario = (id) => jugadorUsuario && estado.equipos.find((e) => e.id === id)?.jugadorIds.includes(jugadorUsuario.id);
  return new Set(zona.equipoIds.filter((id) => ganadas.get(id) + 1 < corte && !delUsuario(id) && azar.chance(CHANCES_WO.equipoSinChances)));
}

/** Si quedó una etapa anterior sin terminar (por ejemplo, el mundo arrancó a mitad de camino), se completa. */
function ponerAlDia(estado, etapaDelEvento, contexto) {
  while (ORDEN_ETAPAS.indexOf(estado.etapa) < ORDEN_ETAPAS.indexOf(etapaDelEvento)) {
    for (const zona of estado.zonas) while (zona.siguiente < zona.rondas.length) jugarRonda(estado, zona, contexto);
    cerrarEtapa(estado, contexto);
  }
}

/** Cuántos pasan de cada zona: 2 y, si la etapa tiene una sola, 4 al play-off (o 2 si no llegan a 4). */
export function cuantosPasan(zonas) {
  return zonas.length === 1 && zonas[0].equipoIds.length >= FORMATO_LIGA.pasanConUnaZona ? FORMATO_LIGA.pasanConUnaZona : FORMATO_LIGA.pasan;
}

/**
 * Cierra la etapa de zonas: pasan 2 de cada zona a la etapa siguiente; con una sola zona, 4 (o 2) al
 * play-off. Entre etapas, cada equipo puede cambiar hasta 2 jugadores de la lista.
 */
function cerrarEtapa(estado, contexto) {
  const ordenadas = estado.zonas.map((z) => ordenarZona(z.equipoIds, z.series, contexto.azar));
  const pasan = cuantosPasan(estado.zonas);
  const equipoPorId = new Map(estado.equipos.map((e) => [e.id, e]));
  estado.cerradas.push({ etapa: estado.etapa, zonas: estado.zonas.map((z, i) => ({ equipoIds: ordenadas[i], series: z.series })) });
  cambiosEnLaLista(estado.equipos, contexto.porId, contexto.mundo.jugadores);
  if (estado.etapa === 'clasificacion' && ordenadas.length > 1) {
    const clasificados = ordenadas.flatMap((z) => z.slice(0, pasan)).map((id) => equipoPorId.get(id));
    estado.etapa = 'campeonato';
    estado.zonas = armarZonasLiga(clasificados, estado.categoria, contexto.azar);
    return;
  }
  estado.clasificados = ordenadas.map((z) => z.slice(0, pasan));
  estado.zonas = [];
  estado.etapa = 'playoff';
}

// ---------------------------------------------------------------------------------------------------
// Play-off

function jugarPlayoff(estado, contexto) {
  const equipoPorId = new Map(estado.equipos.map((e) => [e.id, e]));
  const lugares = armarLlaveLiga(estado.clasificados).map((id) => (id ? equipoPorId.get(id) : null));
  const jugar = (a, b, ronda) => {
    const serie = serieEntre(estado, a.id, b.id, true, contexto);
    estado.playoff.push({ ronda, ...serieParaGuardar(serie, contexto.mundo.semana) });
    return serie.ganador === 1 ? b : a;
  };
  const llave = jugarLlave(lugares, jugar);
  const semifinalistas = llave.resultados.filter((r) => r.puesto === 'Semifinal').map((r) => equipoPorId.get(r.id));
  const subcampeon = llave.resultados.find((r) => r.puesto === 'Final');
  let tercero = null;
  if (semifinalistas.length === 2) tercero = jugar(semifinalistas[0], semifinalistas[1], TERCER_PUESTO);
  estado.resultado = { campeonId: llave.campeon.id, subcampeonId: subcampeon?.id ?? null, terceroId: tercero?.id ?? null };
  // Quienes jugaron el play-off por cada equipo del podio (para la reputación por el título).
  const delPlayoff = contexto.resumen.series.filter((s) => s.categoria === estado.categoria && s.etapa === 'playoff');
  const podio = [llave.campeon.id, subcampeon?.id, tercero?.id].map((id) => (id ? integrantesDeLasSeries(delPlayoff, id) : []));
  estado.etapa = 'terminada';
  contexto.resumen.campeones.push({ categoria: estado.categoria, campeon: llave.campeon.nombre, clubId: llave.campeon.clubId, subcampeon: subcampeon ? equipoPorId.get(subcampeon.id).nombre : null, tercero: tercero?.nombre ?? null, podio });
}

/**
 * Llave del play-off: los primeros de cada zona como cabezas de serie y los segundos (y terceros y cuartos
 * si pasaron 4) detrás. El 1ro y el 2do de una misma zona quedan en mitades opuestas.
 * @param {Array<Array<string>>} clasificados por zona, en orden
 * @returns {Array<string|null>} lugares de la primera ronda (null = bye)
 */
export function armarLlaveLiga(clasificados) {
  const pasan = clasificados[0].length;
  const lista = [];
  const zonaDe = new Map();
  for (let puesto = 0; puesto < pasan; puesto++) {
    clasificados.forEach((zona, z) => {
      if (!zona[puesto]) return;
      lista.push(zona[puesto]);
      zonaDe.set(zona[puesto], z);
    });
  }
  const cantidad = 2 ** Math.ceil(Math.log2(Math.max(2, lista.length)));
  let orden = [1];
  while (orden.length < cantidad) orden = orden.flatMap((s) => [s, orden.length * 2 + 1 - s]);
  const llave = orden.map((semilla) => lista[semilla - 1] ?? null);

  // 1ro y 2do de la misma zona en mitades opuestas (cuando hay más de una zona).
  if (clasificados.length > 1) {
    const mitad = (i) => (i < cantidad / 2 ? 0 : 1);
    const primeros = new Map(clasificados.map((z, k) => [k, llave.indexOf(z[0])]));
    for (let i = 0; i < cantidad; i++) {
      const id = llave[i];
      if (!id || clasificados[zonaDe.get(id)][0] === id) continue;
      if (mitad(i) !== mitad(primeros.get(zonaDe.get(id)))) continue;
      const k = llave.findIndex((otro, j) => otro && mitad(j) !== mitad(i) && clasificados[zonaDe.get(otro)][0] !== otro
        && mitad(primeros.get(zonaDe.get(otro))) !== mitad(i));
      const destino = k >= 0 ? k : llave.findIndex((otro, j) => otro && mitad(j) !== mitad(i) && clasificados[zonaDe.get(otro)][0] !== otro);
      if (destino >= 0) [llave[i], llave[destino]] = [llave[destino], llave[i]];
    }
  }
  return llave;
}

// ---------------------------------------------------------------------------------------------------
// Serie

/** @param {Set<string>} [noVienen] equipos que no se presentan (sin chances en la última ronda): W.O. */
function serieEntre(estado, idA, idB, playoff, { azar, porId, ausencias, jugarPartidoDe, decidirAbandono, pedidoDeDobles, resumen, nombreFecha }, noVienen = null) {
  const equipos = [idA, idB].map((id) => estado.equipos.find((e) => e.id === id));
  const presentes = equipos.map((e) => (noVienen?.has(e.id) ? [] : e.jugadorIds.map((id) => porId.get(id)).filter((j) => j && !j.retirado && ausencias.get(j.id)?.partidos !== Infinity)));
  const nombre = `Liga de Equipos ${NOMBRES_DIVISION[estado.categoria]}: ${equipos[0].nombre} - ${equipos[1].nombre}`;
  const serie = jugarSerie({ equipos, presentes, sistema: SISTEMA_DE_CATEGORIA[estado.categoria], azar, playoff, nombre, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
  for (const d of serie.detalle) for (const id of d.ids.flat()) resumen.jugaron.add(id);
  resumen.series.push({ categoria: estado.categoria, etapa: estado.etapa, fecha: nombreFecha, nombres: equipos.map((e) => e.nombre), ...serie });
  return serie;
}
