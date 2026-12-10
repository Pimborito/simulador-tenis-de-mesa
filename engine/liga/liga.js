// Liga de Equipos de FeTeMBA (reglamento del 2° semestre 2026; decisiones del 10/12/2026 en el registro).
// Se juega por semestre, en las fechas del calendario (data/calendario.js, cada una con su etapa):
// - Zonas clasificación: zonas de 4 (resto de 3) por sorteo, con exclusión por club; en Honor y 1ra los dos
//   primeros lugares de cada zona van por serpiente según la fuerza del equipo. Pasan 2. Las series de la
//   zona se reparten entre las fechas de la etapa.
// - Zonas campeonato: igual, con los clasificados. Pasan 2.
// - Play-off: llave con los clasificados (1ro y 2do de una zona en mitades opuestas) y 3er puesto.
// Si una etapa tiene una sola zona, se pasa directo al play-off con 4 (o con 2 si hay 3 equipos o menos).
//
// Estado (mundo.liga): { semestre, categorias: { [categoria]: estado de la categoría }, campeones: [] }

import { CATEGORIAS_LIGA, FORMATO_LIGA } from '../../data/liga.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { EVENTOS_CALENDARIO, SEMANA_INICIO_TEMPORADA } from '../../data/calendario.js';
import { armarEquiposDelSemestre, cambiosEnLaLista } from './equipos.js';
import { jugarSerie } from './serie.js';
import { ordenarZona } from './tabla.js';
import { armarZonas, jugarLlave } from '../torneos.js';
import { ausenciasDeLaFecha } from '../wo.js';

const ORDEN_ETAPAS = ['clasificacion', 'campeonato', 'playoff', 'terminada'];
const CATEGORIAS_CON_SIEMBRA = ['honor', 'primera'];
const CAMPEONES_GUARDADOS = 60;

export function crearEstadoLiga() {
  return { semestre: null, categorias: {}, campeones: [] };
}

/** Semestre de una semana del año: 1 (abril a junio) o 2 (agosto a diciembre). */
function semestreDe(semana) {
  return semana < SEMANA_INICIO_TEMPORADA ? 1 : 2;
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
 * @returns {{ series: Array, jugaron: Set<string>, campeones: Array }}
 */
export function jugarFechaLiga({ mundo, evento, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono }) {
  const liga = mundo.liga;
  const clave = `${mundo.anio}-${semestreDe(mundo.semana)}`;
  if (evento.etapa === 'clasificacion' && liga.semestre !== clave) iniciarSemestre(liga, clave, mundo, azar, jugadorUsuario, inscripcionUsuario);
  const resumen = { series: [], jugaron: new Set(), campeones: [] };
  if (liga.semestre !== clave) return resumen; // el mundo arrancó con el semestre empezado

  const porId = new Map(mundo.jugadores.map((j) => [j.id, j]));
  if (jugadorUsuario) porId.set(jugadorUsuario.id, jugadorUsuario);
  const anotados = Object.values(liga.categorias).flatMap((c) => c.equipos.flatMap((e) => e.jugadorIds)).map((id) => porId.get(id)).filter(Boolean);
  const ausencias = ausenciasDeLaFecha(anotados, azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });
  const contexto = { azar, porId, ausencias, jugarPartidoDe, decidirAbandono, resumen, mundo, jugadorUsuario, nombreFecha: evento.detalle };

  for (const categoria of CATEGORIAS_LIGA) {
    const estado = liga.categorias[categoria];
    if (!estado || estado.etapa === 'terminada') continue;
    ponerAlDia(estado, evento.etapa, contexto);
    if (estado.etapa === evento.etapa && estado.etapa !== 'playoff') jugarRondasDeLaFecha(estado, fechasRestantes(evento), contexto);
    if (estado.etapa === 'playoff' && evento.etapa === 'playoff') jugarPlayoff(estado, contexto);
  }
  for (const c of resumen.campeones) liga.campeones.push({ semestre: clave, ...c });
  if (liga.campeones.length > CAMPEONES_GUARDADOS) liga.campeones.splice(0, liga.campeones.length - CAMPEONES_GUARDADOS);
  return resumen;
}

/** Lista de buena fe y zonas clasificación de cada categoría. */
function iniciarSemestre(liga, clave, mundo, azar, jugadorUsuario, inscripcionUsuario) {
  const equipos = armarEquiposDelSemestre({ jugadores: mundo.jugadores, clubes: mundo.clubes, azar, jugadorUsuario, inscripcionUsuario });
  liga.semestre = clave;
  liga.categorias = {};
  for (const categoria of CATEGORIAS_LIGA) {
    const lista = equipos[categoria];
    if (lista.length < 2) continue; // sin rivales no hay competencia
    liga.categorias[categoria] = { categoria, equipos: lista, etapa: 'clasificacion', zonas: armarZonasLiga(lista, categoria, azar), clasificados: null, resultado: null };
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
  return armarZonas(orden, cantidad).map((zona) => ({ equipoIds: zona.map((e) => e.id), rondas: rondasDeZona(zona.map((e) => e.id)), siguiente: 0, series: [] }));
}

/** Rondas todos contra todos por el método del círculo (con descanso si son impares). */
function rondasDeZona(ids) {
  const lugares = ids.length % 2 ? [...ids, null] : [...ids];
  const n = lugares.length;
  const rondas = [];
  for (let r = 0; r < n - 1; r++) {
    const cruces = [];
    for (let i = 0; i < n / 2; i++) {
      if (lugares[i] && lugares[n - 1 - i]) cruces.push([lugares[i], lugares[n - 1 - i]]);
    }
    rondas.push(cruces);
    lugares.splice(1, 0, lugares.pop());
  }
  return rondas;
}

/** Fechas de la etapa del evento que quedan en el semestre, contando esta. */
function fechasRestantes(evento) {
  const semestre = semestreDe(evento.semana);
  return EVENTOS_CALENDARIO.filter((e) => e.tipo === 'ligaEquipos' && e.etapa === evento.etapa && semestreDe(e.semana) === semestre && e.semana >= evento.semana).length;
}

/** Juega la parte de las rondas que le toca a esta fecha (las que faltan, repartidas entre las fechas que quedan). */
function jugarRondasDeLaFecha(estado, fechas, contexto) {
  for (const zona of estado.zonas) {
    const faltan = zona.rondas.length - zona.siguiente;
    const ahora = Math.ceil(faltan / Math.max(1, fechas));
    for (let k = 0; k < ahora; k++) jugarRonda(estado, zona, contexto);
  }
  if (estado.zonas.every((z) => z.siguiente >= z.rondas.length) && fechas <= 1) cerrarEtapa(estado, contexto);
}

function jugarRonda(estado, zona, contexto) {
  const ronda = zona.rondas[zona.siguiente];
  zona.siguiente += 1;
  for (const [a, b] of ronda) zona.series.push(serieEntre(estado, a, b, false, contexto));
}

/** Si quedó una etapa anterior sin terminar (por ejemplo, el mundo arrancó a mitad de camino), se completa. */
function ponerAlDia(estado, etapaDelEvento, contexto) {
  while (ORDEN_ETAPAS.indexOf(estado.etapa) < ORDEN_ETAPAS.indexOf(etapaDelEvento)) {
    for (const zona of estado.zonas) while (zona.siguiente < zona.rondas.length) jugarRonda(estado, zona, contexto);
    cerrarEtapa(estado, contexto);
  }
}

/**
 * Cierra la etapa de zonas: pasan 2 de cada zona a la etapa siguiente; con una sola zona, 4 (o 2) al
 * play-off. Entre etapas, cada equipo puede cambiar hasta 2 jugadores de la lista.
 */
function cerrarEtapa(estado, contexto) {
  const ordenadas = estado.zonas.map((z) => ordenarZona(z.equipoIds, z.series, contexto.azar));
  const equipoPorId = new Map(estado.equipos.map((e) => [e.id, e]));
  cambiosEnLaLista(estado.equipos, contexto.porId, contexto.mundo.jugadores);
  if (estado.etapa === 'clasificacion' && ordenadas.length > 1) {
    const clasificados = ordenadas.flatMap((z) => z.slice(0, FORMATO_LIGA.pasan)).map((id) => equipoPorId.get(id));
    estado.etapa = 'campeonato';
    estado.zonas = armarZonasLiga(clasificados, estado.categoria, contexto.azar);
    return;
  }
  const pasan = ordenadas.length > 1 ? FORMATO_LIGA.pasan : ordenadas[0].length >= FORMATO_LIGA.pasanConUnaZona ? FORMATO_LIGA.pasanConUnaZona : FORMATO_LIGA.pasan;
  estado.clasificados = ordenadas.map((z) => z.slice(0, pasan));
  estado.etapa = 'playoff';
}

// ---------------------------------------------------------------------------------------------------
// Play-off

function jugarPlayoff(estado, contexto) {
  const equipoPorId = new Map(estado.equipos.map((e) => [e.id, e]));
  const lugares = armarLlaveLiga(estado.clasificados).map((id) => (id ? equipoPorId.get(id) : null));
  const jugar = (a, b) => {
    const serie = serieEntre(estado, a.id, b.id, true, contexto);
    return serie.ganador === 1 ? b : a;
  };
  const llave = jugarLlave(lugares, jugar);
  const semifinalistas = llave.resultados.filter((r) => r.puesto === 'Semifinal').map((r) => equipoPorId.get(r.id));
  const subcampeon = llave.resultados.find((r) => r.puesto === 'Final');
  let tercero = null;
  if (semifinalistas.length === 2) tercero = jugar(semifinalistas[0], semifinalistas[1]);
  estado.resultado = { campeonId: llave.campeon.id, subcampeonId: subcampeon?.id ?? null, terceroId: tercero?.id ?? null };
  estado.etapa = 'terminada';
  contexto.resumen.campeones.push({ categoria: estado.categoria, campeon: llave.campeon.nombre, clubId: llave.campeon.clubId, subcampeon: subcampeon ? equipoPorId.get(subcampeon.id).nombre : null, tercero: tercero?.nombre ?? null });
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

function serieEntre(estado, idA, idB, playoff, { azar, porId, ausencias, jugarPartidoDe, decidirAbandono, resumen, nombreFecha }) {
  const equipos = [idA, idB].map((id) => estado.equipos.find((e) => e.id === id));
  const presentes = equipos.map((e) => e.jugadorIds.map((id) => porId.get(id)).filter((j) => j && !j.retirado && ausencias.get(j.id)?.partidos !== Infinity));
  const nombre = `Liga de Equipos ${NOMBRES_DIVISION[estado.categoria]}: ${equipos[0].nombre} - ${equipos[1].nombre}`;
  const serie = jugarSerie({ equipos, presentes, azar, playoff, nombre, jugarPartidoDe, decidirAbandono });
  for (const d of serie.detalle) for (const id of d.ids.flat()) resumen.jugaron.add(id);
  resumen.series.push({ categoria: estado.categoria, etapa: estado.etapa, fecha: nombreFecha, nombres: equipos.map((e) => e.nombre), ...serie });
  return serie;
}
