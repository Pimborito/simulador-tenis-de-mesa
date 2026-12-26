// Ligas de Europa (v0.23; registro del proyecto: Decisiones, 11/12/2026): las divisiones de Portugal y Francia de
// data/internacional/europa.js, con sus clubes y planteles. Los jugadores de los planteles son de la misma lista liviana
// del resto del mundo (mundo.internacional.resto.jugadores, con `liga` = el equipo en que están; v0.40: así juegan el
// circuito y suman al ranking mundial) más los argentinos con contrato (engine/internacional/mercadoEuropa.js).
// Temporada de septiembre a mayo: fase regular de ida y vuelta, play-off (semifinales y final al mejor de varios
// encuentros) o título por tabla, y en junio ascensos y descensos. Las series en las que juega un argentino van
// partido por partido con el motor; las demás, resumidas (cada partido al azar según la diferencia de nivel).

import { LIGAS_EUROPA, PLANTELES_EUROPA, TEMPORADA_EUROPA, VIAJES_EUROPA } from '../../data/internacional/europa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { SISTEMAS, LISTA_BUENA_FE, MEJOR_DE_SERIE } from '../../data/series.js';
import { nivelGeneral } from '../jugador.js';
import { jugarSerie } from '../equipos/serie.js';
import { tieneDobles } from '../equipos/sistemas.js';
import { ordenarZona, puntosDeSerie } from '../equipos/tabla.js';
import { rendimientoEsperado } from '../equipos/capitan.js';
import { rondasTodosContraTodos } from '../equipos/fixture.js';
import { probabilidadDeGanar } from './torneoResumido.js';
import { crearLivianoConNivel, paisAlAzar } from './restoDelMundo.js';
import { completarLiviano, devolverAlOriginal } from './completar.js';
import { jugadoresArgentinos } from './seleccion.js';
import { sumarCansancio } from '../carga.js';
import { registrarPodioDeEquipos } from '../reputacion.js';

// Temporadas cerradas que se guardan (tabla final y campeón de cada división).
const TEMPORADAS_GUARDADAS = 5;

/** Estado inicial: divisiones con sus equipos y planteles, y la temporada en curso (si ya empezó). */
export function crearEstadoEuropa(azar, { anio, semana = 1, resto }) {
  const europa = { divisiones: [], ofertasUsuario: [], concentracion: null, historial: [] };
  for (const [pais, liga] of Object.entries(LIGAS_EUROPA)) {
    for (const sexo of ['m', 'f']) {
      liga[sexo].forEach((def, indice) => {
        const division = {
          id: `${pais}-${sexo}-${def.clave}`, pais, sexo, indice, clave: def.clave, nombre: `${def.nombre} (${liga.nombre})`,
          equipos: def.equipos.map((e) => ({ id: azar.nuevoId('eu'), nombre: e.nombre, real: e.real !== false, filial: Boolean(e.filial), plantel: [] })),
          temporada: null,
        };
        division.equipos.forEach((equipo, puesto) => {
          for (let i = 0; i < PLANTELES_EUROPA.jugadores; i++) equipo.plantel.push(ficharEnLiga(resto, division, puesto, i, azar).id);
        });
        europa.divisiones.push(division);
      });
    }
  }
  // Si la partida arranca con la temporada empezada, se arma la de ese año (lo jugado antes no se simula).
  const inicioTemporada = semana >= TEMPORADA_EUROPA.semanaInicio ? anio : anio - 1;
  for (const division of europa.divisiones) iniciarTemporada(division, inicioTemporada);
  return europa;
}

/** Datos de una división (de data/internacional/europa.js). */
export function datosDeDivision(division) {
  return LIGAS_EUROPA[division.pais][division.sexo][division.indice];
}

/**
 * Nivel mínimo de un extranjero para la división: el del segundo jugador del equipo más flojo (un club no trae a
 * alguien de afuera para ser suplente).
 */
export function nivelMinimoDeDivision(division) {
  const def = datosDeDivision(division);
  return def.nivel[0] - def.caida;
}

/** Nivel esperado del jugador i (0 el mejor) del equipo que está en ese puesto de la división. */
function nivelDelLugar(division, puesto, i) {
  const def = datosDeDivision(division);
  const n = division.equipos.length;
  const mejor = def.nivel[1] - (def.nivel[1] - def.nivel[0]) * (n > 1 ? puesto / (n - 1) : 0);
  return mejor - def.caida * i;
}

/**
 * Un jugador para el plantel (v0.40): un jugador libre del resto del mundo del país y del nivel del lugar (local o
 * extranjero) y, si no hay, uno nuevo que entra a esa misma lista. Queda con `liga` = el equipo.
 */
function ficharEnLiga(resto, division, puesto, i, azar) {
  const equipo = division.equipos[puesto];
  const local = azar.chance(PLANTELES_EUROPA.parteLocales);
  const nivel = nivelDelLugar(division, puesto, i) + azar.normal(0, 1);
  const libre = elegirLibre(resto, division, local, nivel, azar);
  if (libre) { libre.liga = equipo.id; return libre; }
  const pais = local ? division.pais : paisAlAzar(azar, division.sexo, true);
  const edad = Number(azar.elegirPonderado(PLANTELES_EUROPA.edades));
  const j = crearLivianoConNivel(azar, { sexo: division.sexo, edad, nivel, pais });
  j.liga = equipo.id;
  resto.jugadores.push(j);
  return j;
}

/** Entre los libres con ese nivel (de la rama, mayores de edad de plantel, del país o de otro), uno de los 3 más cercanos. */
function elegirLibre(resto, division, local, nivel, azar) {
  const [edadMinima, edadMaxima] = edadesDePlantel();
  const candidatos = resto.jugadores.filter((j) => !j.liga && !j.retirado && j.sexo === division.sexo
    && j.edad >= edadMinima && j.edad <= edadMaxima && (j.pais === division.pais) === local
    && Math.abs(j.nivel - nivel) <= PLANTELES_EUROPA.toleranciaDeNivel);
  if (!candidatos.length) return null;
  candidatos.sort((a, b) => Math.abs(a.nivel - nivel) - Math.abs(b.nivel - nivel));
  return azar.elegir(candidatos.slice(0, 3));
}

const edadesDePlantel = () => {
  const edades = Object.keys(PLANTELES_EUROPA.edades).map(Number);
  return [Math.min(...edades), Math.max(...edades)];
};

/** Los jugadores livianos que están en un plantel de alguna liga (de la lista del resto del mundo). */
export function jugadoresDeLiga(mundo) {
  return mundo.internacional.resto.jugadores.filter((j) => j.liga);
}

/** Todos los jugadores que pueden estar en un plantel, por id: los livianos con liga y los argentinos. */
export function jugadoresDeEuropaPorId(mundo, jugadorUsuario = null) {
  return new Map([...jugadoresDeLiga(mundo), ...jugadoresArgentinos(mundo, jugadorUsuario)].map((j) => [j.id, j]));
}

/** Equipo y división por id de equipo. */
export function buscarEquipo(europa, equipoId) {
  for (const division of europa.divisiones) {
    const equipo = division.equipos.find((e) => e.id === equipoId);
    if (equipo) return { division, equipo };
  }
  return null;
}

/** Nombre de una temporada europea ('2027/28'). */
export function nombreTemporadaEuropa(anioInicio) {
  return `${anioInicio}/${String(anioInicio + 1).slice(-2)}`;
}

/**
 * Arma la temporada de una división: fixture de ida y vuelta repartido entre las semanas de las jornadas (una liga con
 * menos fechas las reparte entre ellas).
 */
function iniciarTemporada(division, anioInicio) {
  const ids = division.equipos.map((e) => e.id);
  const ida = rondasTodosContraTodos(ids);
  const rondas = [...ida, ...ida.map((r) => r.map(([a, b]) => [b, a]))];
  const semanas = TEMPORADA_EUROPA.jornadas;
  const anioDe = (semana) => (semana >= TEMPORADA_EUROPA.semanaInicio ? anioInicio : anioInicio + 1);
  const jornadas = rondas.map((cruces, r) => {
    const semana = semanas[Math.floor(r * semanas.length / rondas.length)];
    return { anio: anioDe(semana), semana, cruces };
  });
  division.temporada = { anioInicio, nombre: nombreTemporadaEuropa(anioInicio), jornadas, series: [], tabla: null, playoff: null, campeonId: null };
}

/**
 * La semana de las ligas de Europa: al empezar la temporada se arma el fixture; después, las jornadas, el play-off y, en
 * junio, el cierre (campeones, ascensos y descensos, y los planteles de la temporada que viene).
 * @param {object} op { jugadorUsuario, inscripcionUsuario: { ausencia } (no va a la jornada), jugarPartidoDe, decidirAbandono, pedidoDeDobles (ver jugarSerie) }
 * @returns {Array<{ division, nombre, fase, series: Array }>} lo jugado en cada división esta semana; en cada serie,
 *   argentinos: ids de los argentinos que jugaron
 */
export function jugarSemanaLigasEuropa(mundo, azar, { jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null } = {}) {
  const europa = mundo.internacional.europa;
  const { anio, semana } = mundo;
  if (semana === TEMPORADA_EUROPA.semanaInicio) for (const division of europa.divisiones) iniciarTemporada(division, anio);
  const porId = jugadoresDeEuropaPorId(mundo, jugadorUsuario);
  const contexto = { azar, porId, jugadorUsuario, inscripcionUsuario, jugarPartidoDe, decidirAbandono, pedidoDeDobles, completos: new Map() };
  const resultados = [];
  for (const division of europa.divisiones) {
    const t = division.temporada;
    if (!t) continue;
    const def = datosDeDivision(division);
    const jornada = t.jornadas.find((j) => j.anio === anio && j.semana === semana);
    if (jornada) {
      const series = jornada.cruces.map((cruce) => jugarCruce(division, cruce, { sistema: def.sistema, playoff: false, nombre: `${division.nombre}, fase regular` }, contexto));
      t.series.push(...series.map(resumenParaTabla));
      resultados.push({ division: division.id, nombre: division.nombre, fase: 'regular', series });
    }
    const delPlayoff = jugarSemanaDelPlayoff(division, def, contexto, { anio, semana });
    if (delPlayoff) resultados.push(delPlayoff);
  }
  devolverAlOriginal(contexto.completos);
  if (semana === TEMPORADA_EUROPA.cierre) cerrarTemporadaEuropa(mundo, azar);
  return resultados;
}

/** Lo que guarda la tabla de cada serie (para ordenarZona). */
function resumenParaTabla(s) {
  return { ids: s.ids, ganador: s.ganador, wo: s.wo, partidos: s.partidos, sets: s.sets, tantos: s.tantos };
}

/**
 * Play-off: al llegar la primera semana de semifinales se cierra la tabla; sin play-off, el primero es el campeón. Cada
 * cruce es al mejor de varios encuentros, uno por semana (el mejor de la tabla es local en el primero y en el tercero).
 */
function jugarSemanaDelPlayoff(division, def, contexto, { anio, semana }) {
  const t = division.temporada;
  const { semanasSemifinal, semanasFinal } = TEMPORADA_EUROPA;
  const anioFinal = t.anioInicio + 1;
  if (anio !== anioFinal) return null;
  if (semana === semanasSemifinal[0] && !t.tabla) {
    t.tabla = ordenarZona(division.equipos.map((e) => e.id), t.series, contexto.azar);
    if (!def.playoff) t.campeonId = t.tabla[0];
    else {
      const [a, b, c, d] = t.tabla;
      t.playoff = { semifinales: [crearCruce([a, d], def.playoff.semifinal), crearCruce([b, c], def.playoff.semifinal)], final: null };
    }
  }
  const p = t.playoff;
  if (!p) return null;
  const fase = semanasSemifinal.indexOf(semana) >= 0 ? 'semifinal' : semanasFinal.indexOf(semana) >= 0 ? 'final' : null;
  if (!fase) return null;
  if (fase === 'final' && !p.final) p.final = crearCruce(p.semifinales.map((c) => c.ganadorId), def.playoff.final);
  const cruces = fase === 'semifinal' ? p.semifinales : [p.final];
  const series = [];
  for (const cruce of cruces) {
    if (cruce.ganadorId) continue;
    const local = cruce.encuentros.length % 2 ? cruce.ids[1] : cruce.ids[0];
    const visitante = local === cruce.ids[0] ? cruce.ids[1] : cruce.ids[0];
    const nombre = `${division.nombre}, ${fase === 'semifinal' ? 'semifinal' : 'final'}`;
    const s = jugarCruce(division, [local, visitante], { sistema: def.sistemaPlayoff ?? def.sistema, playoff: true, nombre }, contexto);
    const ganadorId = s.ganador === null ? null : s.ids[s.ganador];
    cruce.encuentros.push({ ganadorId, partidos: s.ids[0] === cruce.ids[0] ? s.partidos : [...s.partidos].reverse() });
    const victorias = cruce.ids.map((id) => cruce.encuentros.filter((e) => e.ganadorId === id).length);
    const aGanar = Math.ceil(cruce.mejorDe / 2);
    if (Math.max(...victorias) >= aGanar) cruce.ganadorId = cruce.ids[victorias[0] >= aGanar ? 0 : 1];
    series.push(s);
  }
  if (p.final?.ganadorId) t.campeonId = p.final.ganadorId;
  return series.length ? { division: division.id, nombre: division.nombre, fase, series } : null;
}

/** Lo próximo del play-off de un equipo: `{ nombre, semanas }` hasta su semifinal o su final, o null si no le queda nada esta temporada. */
export function playoffDeSuEquipo(mundo, equipoId) {
  const { division } = buscarEquipo(mundo.internacional.europa, equipoId) ?? {};
  const p = division?.temporada?.playoff;
  if (!p || mundo.anio !== division.temporada.anioInicio + 1) return null;
  const { semanasSemifinal, semanasFinal } = TEMPORADA_EUROPA;
  const semifinal = p.semifinales.find((c) => c.ids.includes(equipoId));
  const enFinal = semifinal?.ganadorId === equipoId && !p.final?.ganadorId;
  const semanas = !semifinal ? [] : !semifinal.ganadorId ? semanasSemifinal : enFinal ? semanasFinal : [];
  const proxima = semanas.find((s) => s >= mundo.semana);
  return proxima === undefined ? null : { nombre: enFinal ? 'partido final de la liga' : 'play-off de la liga', semanas: proxima - mundo.semana };
}

/**
 * La próxima fecha de un equipo esta temporada, contando esta semana: la de la fase regular o la del play-off.
 * @returns {{ semanas: number, fase: string, rival: string|null, deLocal: boolean|null }|null} semanas: las que faltan (0 es esta); en el play-off, la sede todavía no se sabe
 */
export function proximaFechaDeSuEquipo(mundo, equipoId) {
  const { division } = buscarEquipo(mundo.internacional.europa, equipoId) ?? {};
  if (!division?.temporada) return null;
  const nombreDe = (id) => division.equipos.find((e) => e.id === id)?.nombre ?? null;
  const faltan = ({ anio, semana }) => (anio - mundo.anio) * SEMANAS_POR_ANIO + semana - mundo.semana;
  const [jornada] = division.temporada.jornadas.filter((j) => faltan(j) >= 0 && j.cruces.some((c) => c.includes(equipoId))).sort((a, b) => faltan(a) - faltan(b));
  if (jornada) {
    const [local, visitante] = jornada.cruces.find((c) => c.includes(equipoId));
    return { semanas: faltan(jornada), fase: 'Fase regular', rival: nombreDe(local === equipoId ? visitante : local), deLocal: local === equipoId };
  }
  const playoff = playoffDeSuEquipo(mundo, equipoId);
  if (!playoff) return null;
  const { semifinales, final } = division.temporada.playoff;
  const cruce = [final, ...semifinales].find((c) => c && !c.ganadorId && c.ids.includes(equipoId));
  return { semanas: playoff.semanas, fase: cruce && cruce === final ? 'Final' : 'Semifinal', rival: cruce ? nombreDe(cruce.ids.find((id) => id !== equipoId)) : null, deLocal: null };
}

/**
 * La tabla de la temporada de una división como va hoy (la fase regular; cerrada, la que quedó).
 * @returns {{ temporada: string, jugadas: number, fechas: number, cerrada: boolean, alPlayoff: number, bajan: number, filas: Array<{ equipoId, equipo, puesto, jugados,
 *   ganados, perdidos, puntos }> }|null} alPlayoff: cuántos pasan a las semifinales (0 si el primero es el campeón); null entre una temporada y la otra
 */
export function tablaDeLaDivision(division) {
  const t = division.temporada;
  if (!t) return null;
  const { playoff, bajan } = datosDeDivision(division);
  // Los que siguen iguales después de todos los desempates quedan como están: el sorteo es al cerrar la tabla.
  const orden = t.tabla ?? ordenarZona(division.equipos.map((e) => e.id), t.series, { mezclar: (iguales) => iguales });
  const fechasDe = (id) => t.series.filter((s) => s.ids.includes(id)).length;
  return {
    temporada: t.nombre, jugadas: Math.max(...orden.map(fechasDe)), fechas: t.jornadas.length, cerrada: Boolean(t.tabla), alPlayoff: playoff?.equipos ?? 0, bajan,
    filas: orden.map((id, i) => {
      const suyas = t.series.filter((s) => s.ids.includes(id));
      const ganados = suyas.filter((s) => s.ganador !== null && s.ids[s.ganador] === id).length;
      return {
        equipoId: id, equipo: division.equipos.find((e) => e.id === id).nombre, puesto: i + 1, jugados: suyas.length, ganados, perdidos: suyas.length - ganados,
        puntos: suyas.reduce((total, s) => total + puntosDeSerie(s, id), 0),
      };
    }),
  };
}

/** La serie que juega un equipo esta semana: `{ sistema, nombre }` (la de la jornada o la del play-off), o null si no juega. */
export function serieDeSuEquipo(mundo, equipoId) {
  const { division } = buscarEquipo(mundo.internacional.europa, equipoId) ?? {};
  if (!division?.temporada) return null;
  const def = datosDeDivision(division);
  const jornada = division.temporada.jornadas.find((j) => j.anio === mundo.anio && j.semana === mundo.semana);
  if (jornada?.cruces.some((cruce) => cruce.includes(equipoId))) return { sistema: def.sistema, nombre: division.nombre };
  return playoffDeSuEquipo(mundo, equipoId)?.semanas === 0 ? { sistema: def.sistemaPlayoff ?? def.sistema, nombre: division.nombre } : null;
}

function crearCruce(ids, mejorDe) {
  return { ids, mejorDe, encuentros: [], ganadorId: null };
}

/**
 * Una serie entre dos equipos: cada uno anota a los que vinieron (los mejores, con algo de rotación); si juega un
 * argentino, se juega con el motor; si no, resumida.
 */
function jugarCruce(division, [localId, visitanteId], { sistema, playoff, nombre }, contexto) {
  const equipos = [localId, visitanteId].map((id) => division.equipos.find((e) => e.id === id));
  const presentes = equipos.map((e) => anotados(e, sistema, contexto));
  const argentinos = presentes.flat().filter((j) => !j.liviano);
  let serie;
  if (argentinos.length) {
    const completos = presentes.map((lado) => lado.map((j) => (j.liviano ? completarLiviano(j, contexto) : j)));
    serie = jugarSerie({
      equipos, presentes: completos, sistema, azar: contexto.azar, playoff, cortaAlDefinir: true, sumaAlRanking: false, nombre,
      jugarPartidoDe: contexto.jugarPartidoDe, decidirAbandono: contexto.decidirAbandono, pedidoDeDobles: contexto.pedidoDeDobles, ambito: 'internacional',
    });
    // Los argentinos de visitante viajan (desde Mirandela).
    const jugaron = new Set(serie.detalle.flatMap((d) => d.ids.flat()));
    for (const j of presentes[1]) {
      if (!j.liviano && jugaron.has(j.id)) sumarCansancio(j, VIAJES_EUROPA.cansancioVisitante[division.pais]);
    }
    serie.argentinos = argentinos.filter((j) => jugaron.has(j.id)).map((j) => j.id);
    for (const id of serie.argentinos) {
      const j = contexto.porId.get(id);
      j.historial.seriesEnEuropa = (j.historial.seriesEnEuropa ?? 0) + 1;
    }
  } else {
    serie = jugarSerieResumida(equipos, presentes, sistema, contexto.azar);
    serie.argentinos = [];
  }
  serie.nombres = equipos.map((e) => e.nombre);
  return serie;
}

/**
 * Los que van a la serie: los disponibles del plantel (los livianos faltan a veces; los argentinos, si están de viaje
 * con la Selección, lesionados de más de una semana o si el usuario dijo que no va), los mejores con algo de rotación,
 * hasta el máximo del sistema.
 */
function anotados(equipo, sistema, { azar, porId, jugadorUsuario, inscripcionUsuario }) {
  const disponibles = equipo.plantel.map((id) => porId.get(id)).filter((j) => {
    if (!j || j.retirado) return false;
    if (j.liviano) return !azar.chance(PLANTELES_EUROPA.ausencia);
    if (j === jugadorUsuario && inscripcionUsuario?.ausencia) return false;
    return !j.estado.deViaje && !(j.estado.lesion?.semanasRestantes > 1);
  });
  const valor = (j) => (j.liviano ? j.nivel : rendimientoEsperado(j)) + azar.normal(0, 2);
  const conValor = disponibles.map((j) => ({ j, v: valor(j) })).sort((a, b) => b.v - a.v);
  return conValor.slice(0, SISTEMAS[sistema].singlistas.length + (tieneDobles(sistema) ? 1 : 0)).map((x) => x.j);
}

/** Nivel para la serie resumida. */
const nivelDe = (j) => (j.liviano ? j.nivel : nivelGeneral(j));

/**
 * Serie resumida: los lugares por nivel, cada partido al azar según la diferencia (el dobles, con el promedio de la
 * mejor pareja), hasta que uno gana más de la mitad.
 */
function jugarSerieResumida(equipos, presentes, sistema, azar) {
  const def = SISTEMAS[sistema];
  const serie = { ids: equipos.map((e) => e.id), ganador: null, wo: null, partidos: [0, 0], sets: [0, 0], tantos: [0, 0], detalle: [] };
  const faltan = presentes.map((p) => p.length < LISTA_BUENA_FE[sistema].minimo);
  if (faltan[0] && faltan[1]) {
    serie.wo = 'ambos';
    return serie;
  }
  const aGanar = Math.ceil(def.partidos.length / 2);
  const setsAGanar = Math.ceil(MEJOR_DE_SERIE / 2);
  if (faltan[0] || faltan[1]) {
    const ganador = faltan[0] ? 1 : 0;
    Object.assign(serie, { wo: 1 - ganador, ganador });
    serie.partidos[ganador] = aGanar;
    serie.sets[ganador] = aGanar * setsAGanar;
    serie.tantos[ganador] = serie.sets[ganador] * 11;
    return serie;
  }
  const formaciones = presentes.map((p) => {
    const orden = [...p].sort((a, b) => nivelDe(b) - nivelDe(a));
    const lugares = Object.fromEntries(def.singlistas.map((l, i) => [l, nivelDe(orden[i])]));
    return { lugares, dobles: (nivelDe(orden[0]) + nivelDe(orden[1])) / 2 };
  });
  for (const partido of def.partidos) {
    if (Math.max(...serie.partidos) >= aGanar) break;
    const niveles = partido.tipo === 'dobles'
      ? formaciones.map((f) => f.dobles)
      : partido.lugares.map((lugar, lado) => formaciones[lado].lugares[lugar]);
    const p = probabilidadDeGanar(niveles[0], niveles[1]);
    const ganador = azar.chance(p) ? 0 : 1;
    serie.partidos[ganador] += 1;
    const perdidos = azar.entero(0, setsAGanar - 1);
    serie.sets[ganador] += setsAGanar;
    serie.sets[1 - ganador] += perdidos;
    serie.tantos[ganador] += setsAGanar * 11 + perdidos * 8;
    serie.tantos[1 - ganador] += perdidos * 11 + setsAGanar * 7;
  }
  serie.ganador = serie.partidos[0] > serie.partidos[1] ? 0 : 1;
  return serie;
}

/**
 * Cierre de la temporada (junio): se guarda la tabla y el campeón, los argentinos campeones lo anotan, bajan y suben
 * equipos, y los planteles se renuevan para la temporada que viene (sale el más flojo con cierta chance, y los que ya
 * no tienen nivel para la división).
 */
function cerrarTemporadaEuropa(mundo, azar) {
  const europa = mundo.internacional.europa;
  const porId = jugadoresDeEuropaPorId(mundo);
  const cerrada = { temporada: null, divisiones: [] };
  for (const division of europa.divisiones) {
    const t = division.temporada;
    if (!t) continue;
    t.tabla ??= ordenarZona(division.equipos.map((e) => e.id), t.series, azar);
    t.campeonId ??= t.tabla[0];
    cerrada.temporada = t.nombre;
    const nombreDe = (id) => division.equipos.find((e) => e.id === id)?.nombre;
    const campeon = division.equipos.find((e) => e.id === t.campeonId);
    const argentinosCampeones = campeon.plantel.map((id) => porId.get(id)).filter((j) => j && !j.liviano);
    for (const j of argentinosCampeones) j.historial.titulosEuropa = (j.historial.titulosEuropa ?? 0) + 1;
    // El título de liga suma afuera, según la fuerza de la división (el medio de sus niveles).
    const [desde, hasta] = datosDeDivision(division).nivel;
    registrarPodioDeEquipos([argentinosCampeones], 'internacional', (desde + hasta) / 2, 'ligaEuropa');
    cerrada.divisiones.push({
      division: division.id, nombre: division.nombre, campeon: campeon.nombre, tabla: t.tabla.map(nombreDe),
      argentinosCampeones: argentinosCampeones.map((j) => j.id),
    });
  }
  europa.historial.push(cerrada);
  if (europa.historial.length > TEMPORADAS_GUARDADAS) europa.historial.shift();
  ascensosYDescensos(europa);
  renovarPlanteles(mundo, azar);
  for (const division of europa.divisiones) division.temporada = null;
}

/** Por país y rama: los últimos de cada división bajan y los primeros de la de abajo (sin filiales) suben. */
function ascensosYDescensos(europa) {
  const grupos = new Map();
  for (const d of europa.divisiones) {
    const clave = `${d.pais}-${d.sexo}`;
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave).push(d);
  }
  for (const divisiones of grupos.values()) {
    divisiones.sort((a, b) => a.indice - b.indice);
    for (let i = 0; i < divisiones.length - 1; i++) {
      const [arriba, abajo] = [divisiones[i], divisiones[i + 1]];
      const bajan = datosDeDivision(arriba).bajan;
      if (!bajan || !arriba.temporada || !abajo.temporada) continue;
      const porIdArriba = new Map(arriba.equipos.map((e) => [e.id, e]));
      const porIdAbajo = new Map(abajo.equipos.map((e) => [e.id, e]));
      const descienden = arriba.temporada.tabla.slice(-bajan).map((id) => porIdArriba.get(id));
      const ascienden = abajo.temporada.tabla.map((id) => porIdAbajo.get(id)).filter((e) => !e.filial).slice(0, bajan);
      arriba.equipos = [...arriba.equipos.filter((e) => !descienden.includes(e)), ...ascienden];
      abajo.equipos = [...descienden, ...abajo.equipos.filter((e) => !ascienden.includes(e))];
    }
  }
}

/**
 * Planteles de la temporada que viene: cada equipo se ordena según cómo terminó (para los niveles esperados), y entre
 * sus livianos se va el más flojo con cierta chance, y los que quedaron muy lejos del nivel de la división (por arriba
 * se los lleva otro club; por abajo, no siguen). Los nuevos llegan con el nivel del lugar que dejan.
 */
function renovarPlanteles(mundo, azar) {
  const { europa, resto } = mundo.internacional;
  const porId = new Map(jugadoresDeLiga(mundo).map((j) => [j.id, j]));
  for (const division of europa.divisiones) {
    const def = datosDeDivision(division);
    division.equipos.forEach((equipo, puesto) => {
      const livianos = equipo.plantel.map((id) => porId.get(id)).filter(Boolean).sort((a, b) => b.nivel - a.nivel);
      const salen = new Set();
      livianos.forEach((j, i) => {
        const esperado = nivelDelLugar(division, puesto, i);
        if (Math.abs(j.nivel - esperado) > def.caida * 2 + 3) salen.add(j);
      });
      if (livianos.length && azar.chance(PLANTELES_EUROPA.renovacion)) salen.add(livianos[livianos.length - 1]);
      for (const j of salen) {
        const i = livianos.indexOf(j);
        const nuevo = ficharEnLiga(resto, division, puesto, i, azar);
        equipo.plantel[equipo.plantel.indexOf(j.id)] = nuevo.id;
        j.liga = null; // deja el club y queda libre en la lista del mundo
      }
    });
  }
}

/**
 * Fin de año: el que se retiró (lo decide el cierre del resto del mundo, que es quien hace cumplir años a todos) deja
 * su lugar a uno con el nivel de ese lugar.
 * @param {Set<string>} retirados ids de los que se retiraron este año
 */
export function cerrarAnioEuropa(mundo, azar, retirados) {
  const { europa, resto } = mundo.internacional;
  for (const division of europa.divisiones) {
    division.equipos.forEach((equipo, puesto) => {
      equipo.plantel.forEach((id, i) => {
        if (retirados.has(id)) equipo.plantel[i] = ficharEnLiga(resto, division, puesto, i, azar).id;
      });
    });
  }
}

/** Saca a un jugador de su plantel; si el plantel queda corto, el club ficha un liviano en su lugar. */
export function sacarDelPlantel(mundo, equipoId, jugadorId, azar) {
  const { europa, resto } = mundo.internacional;
  const encontrado = buscarEquipo(europa, equipoId);
  if (!encontrado) return;
  const { division, equipo } = encontrado;
  equipo.plantel = equipo.plantel.filter((id) => id !== jugadorId);
  const puesto = division.equipos.indexOf(equipo);
  while (equipo.plantel.length < PLANTELES_EUROPA.jugadores) {
    equipo.plantel.push(ficharEnLiga(resto, division, puesto, equipo.plantel.length, azar).id);
  }
}

/**
 * Suma a un argentino al plantel: si el plantel ya está completo, se va el liviano más flojo (salvo que sea un chico
 * de medio año, que entra como uno más, hasta el máximo con chicos).
 */
export function sumarAlPlantel(mundo, equipoId, jugadorId, { medioAnio = false } = {}) {
  const { europa } = mundo.internacional;
  const encontrado = buscarEquipo(europa, equipoId);
  if (!encontrado) return;
  const { equipo } = encontrado;
  equipo.plantel.push(jugadorId);
  const tope = medioAnio ? PLANTELES_EUROPA.maximoConChicos : PLANTELES_EUROPA.jugadores;
  const porId = new Map(jugadoresDeLiga(mundo).map((j) => [j.id, j]));
  while (equipo.plantel.length > tope) {
    const livianos = equipo.plantel.map((id) => porId.get(id)).filter(Boolean).sort((a, b) => a.nivel - b.nivel);
    if (!livianos.length) break;
    livianos[0].liga = null; // el club lo deja ir: queda libre en la lista del mundo
    equipo.plantel = equipo.plantel.filter((id) => id !== livianos[0].id);
  }
}

/**
 * Saca de los planteles a los argentinos que ya no están (se retiraron); el club ficha un liviano en su lugar.
 */
export function limpiarPlanteles(mundo, jugadorUsuario, azar) {
  const europa = mundo.internacional.europa;
  const livianos = new Set(jugadoresDeLiga(mundo).map((j) => j.id));
  const residentes = new Map(jugadoresArgentinos(mundo, jugadorUsuario).filter((j) => j.residencia).map((j) => [j.id, j.residencia.equipoId]));
  for (const division of europa.divisiones) {
    for (const equipo of division.equipos) {
      for (const id of [...equipo.plantel]) {
        if (!livianos.has(id) && residentes.get(id) !== equipo.id) sacarDelPlantel(mundo, equipo.id, id, azar);
      }
    }
  }
}

/** Tabla de una división (la cerrada o la de las series jugadas hasta ahora), para la interfaz y las pruebas. */
export function tablaDeDivision(division, azar) {
  const t = division.temporada;
  if (!t) return [];
  const orden = t.tabla ?? ordenarZona(division.equipos.map((e) => e.id), t.series, azar);
  return orden.map((id) => {
    const equipo = division.equipos.find((e) => e.id === id);
    const series = t.series.filter((s) => s.ids.includes(id));
    const ganadas = series.filter((s) => s.ids[s.ganador] === id).length;
    return { id, nombre: equipo.nombre, jugadas: series.length, ganadas, perdidas: series.length - ganadas };
  });
}
