// Mundo exterior: las selecciones de América, el resto del mundo, el circuito internacional resumido (WTT, Copa del
// Mundo, Finals, Mundial, Juegos Olímpicos, continentales de los otros continentes y juveniles) y el ranking mundial.
// De Argentina sale la Selección del año (engine/internacional/seleccion.js); el jugador del usuario juega el circuito
// partido por partido desde la v0.22 (mientras tanto no sale). Los continentales de América se juegan partido por
// partido (engine/internacional/continental.js).
// Al crear el mundo se simula el año anterior (calentamiento), así el ranking arranca lleno.

import { SELECCIONES_AMERICA, PAISES_RESTO, ARGENTINA, CONTINENTES } from '../../data/internacional/paises.js';
import {
  TIPOS_TORNEO_MAYORES, TIPOS_TORNEO_JUVENILES, CALENDARIO_MAYORES, CALENDARIO_JUVENILES, VIAJE, AUSENCIA_EN_TORNEOS_GRANDES,
} from '../../data/internacional/circuito.js';
import { PUNTOS_POR_TORNEO, CATEGORIAS_JUVENILES } from '../../data/internacional/rankingMundial.js';
import { PESO_CATEGORIA_NACIONAL, PESO_RANKING_JUVENIL } from '../../data/reputacion.js';
import { crearSelecciones, jugadoresDeSelecciones, cerrarAnioSelecciones } from './selecciones.js';
import { crearEstadoSeleccion, integrantesDeLaSeleccion } from './seleccion.js';
import { crearRestoDelMundo, cerrarAnioRestoDelMundo } from './restoDelMundo.js';
import { jugarLlaveResumida } from './torneoResumido.js';
import {
  crearEstadoRankingMundial, registrarResultadoMundial, recalcularRankingMundial, puestoMundial, LISTAS_RANKING,
} from './rankingMundial.js';
import { registrarResultadoInternacional, registrarTriunfo, reputacionPorPuesto } from '../reputacion.js';
import { nivelGeneral } from '../jugador.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';

// Torneos guardados en el historial (los más recientes).
const TORNEOS_GUARDADOS = 300;
// Edad mínima para jugar el circuito de mayores.
const EDAD_MINIMA_MAYORES = 15;
// Rango de edades de cada categoría juvenil: la propia y hasta 3 años menos (cada chico juega su categoría y la de arriba).
const ANIOS_POR_CATEGORIA = 3;
// Puesto con el que se anotan quienes todavía no están en el ranking.
const SIN_PUESTO = 9999;

export function crearEstadoInternacional(azar) {
  return {
    selecciones: crearSelecciones(azar),
    resto: crearRestoDelMundo(azar),
    ranking: crearEstadoRankingMundial(),
    torneos: [], // los últimos torneos resumidos (ver resumenDelTorneo)
    seleccion: crearEstadoSeleccion(), // la Selección Argentina (engine/internacional/seleccion.js)
    continentales: [], // los últimos torneos continentales de América (engine/internacional/continental.js)
    clasificadosMundialJuvenil: { anio: null, ids: [] }, // los de América, del Panamericano Juvenil del año
  };
}

/** Simula el año anterior al de la partida, para que el ranking mundial arranque con resultados. */
export function calentarMundoExterior(mundo, azar) {
  const anio = mundo.anio - 1;
  for (let semana = 1; semana <= SEMANAS_POR_ANIO; semana++) jugarSemanaInternacional(mundo, azar, { anio, semana, calentamiento: true });
}

/** Semana absoluta: para comparar fechas de distintos años. */
export function semanaAbsoluta(anio, semana) {
  return anio * SEMANAS_POR_ANIO + semana;
}

/** Torneos de afuera de una semana: [{ tipo, sede, juvenil }]. */
export function torneosInternacionalesDeLaSemana(anio, semana) {
  const toca = (e) => e.semana === semana && (!e.cadaAnios || (anio >= e.desde && (anio - e.desde) % e.cadaAnios === 0));
  return [
    ...CALENDARIO_MAYORES.filter(toca).map((e) => ({ ...e, juvenil: false })),
    ...CALENDARIO_JUVENILES.filter(toca).map((e) => ({ ...e, juvenil: true })),
  ];
}

/**
 * Juega los torneos de afuera de la semana y actualiza el ranking mundial.
 * @returns {Array} el resumen de cada cuadro jugado (ver resumenDelTorneo)
 */
export function jugarSemanaInternacional(mundo, azar, { anio = mundo.anio, semana = mundo.semana, calentamiento = false, jugadorUsuario = null } = {}) {
  const estado = mundo.internacional;
  const torneos = torneosInternacionalesDeLaSemana(anio, semana);
  const ahora = semanaAbsoluta(anio, semana);
  const jugados = [];
  if (torneos.length) {
    const vista = participantesDelCircuito(mundo, anio);
    for (const torneo of torneos) {
      const tipo = (torneo.juvenil ? TIPOS_TORNEO_JUVENILES : TIPOS_TORNEO_MAYORES)[torneo.tipo];
      const listas = torneo.juvenil ? tipo.categorias ?? Object.keys(CATEGORIAS_JUVENILES) : ['mayores'];
      // Los continentales de América se juegan aparte, partido por partido (salvo en el año de calentamiento).
      const aparte = calentamiento ? [] : tipo.aparte ?? [];
      const continentes = torneo.sede === 'todos' ? Object.keys(CONTINENTES).filter((c) => !aparte.includes(c)) : [null];
      const entra = puedeEntrarAlTorneo(mundo, tipo, anio);
      for (const lista of listas) {
        for (const sexo of ['m', 'f']) {
          for (const continente of continentes) {
            const pool = vista.filter((p) => p.sexo === sexo && entraEnLista(p, lista) && (!continente || p.continente === continente) && entra(p));
            const puestoDe = calentamiento ? puestosProvisionales(pool) : (p) => puestoMundial(estado.ranking, lista, p.id) ?? SIN_PUESTO;
            const inscriptos = inscribir(tipo, torneo, pool, puestoDe, azar);
            if (inscriptos.length < 2) continue;
            const resumen = jugarCuadro({ estado, tipo, torneo, lista, sexo, continente, inscriptos, puestoDe, azar, semana: ahora });
            resumen.anio = anio;
            resumen.semana = semana;
            jugados.push(resumen);
          }
        }
      }
    }
    estado.torneos.push(...jugados);
    if (estado.torneos.length > TORNEOS_GUARDADOS) estado.torneos.splice(0, estado.torneos.length - TORNEOS_GUARDADOS);
  }
  recalcularRankingMundial(estado.ranking, ahora, datosParaElRanking(mundo, jugadorUsuario));
  return jugados;
}

/** Recalcula el ranking mundial sin jugar nada (por ejemplo, después de los retiros de fin de año). */
export function actualizarRankingMundial(mundo, jugadorUsuario = null) {
  recalcularRankingMundial(mundo.internacional.ranking, semanaAbsoluta(mundo.anio, mundo.semana), datosParaElRanking(mundo, jugadorUsuario));
}

/** Fin de año de afuera: las selecciones y el resto del mundo progresan, se retiran y se renuevan. */
export function cerrarAnioInternacional(mundo, azar) {
  cerrarAnioSelecciones(mundo.internacional.selecciones, azar);
  cerrarAnioRestoDelMundo(mundo.internacional.resto, azar);
}

/** Todos los jugadores de afuera (selecciones de América y resto del mundo). */
export function jugadoresDeAfuera(mundo) {
  return [...jugadoresDeSelecciones(mundo.internacional.selecciones), ...mundo.internacional.resto.jugadores];
}

/**
 * En los torneos donde un continente manda a los clasificados en su continental (el Mundial Juvenil), de ese
 * continente entran solo ellos, si ya se jugó el continental del año.
 */
function puedeEntrarAlTorneo(mundo, tipo, anio) {
  const clasificados = mundo.internacional.clasificadosMundialJuvenil;
  if (!tipo.clasificanEnElContinental || clasificados.anio !== anio) return () => true;
  const ids = new Set(clasificados.ids);
  return (p) => !tipo.clasificanEnElContinental.includes(p.continente) || ids.has(p.id);
}

/**
 * Quienes juegan el circuito, como los ve el circuito: { jugador, id, sexo, edad, nivel, pais, continente, actividad }.
 * Los argentinos son los de la Selección del año.
 */
export function participantesDelCircuito(mundo, anio = mundo.anio) {
  const vista = [];
  for (const j of mundo.internacional.resto.jugadores) {
    const pais = PAISES_RESTO[j.pais];
    vista.push({ jugador: j, id: j.id, sexo: j.sexo, edad: j.edad, nivel: j.nivel, pais: j.pais, continente: pais.continente, actividad: pais.actividad });
  }
  for (const j of jugadoresDeSelecciones(mundo.internacional.selecciones)) {
    vista.push({ jugador: j, id: j.id, sexo: j.sexo, edad: j.edad, nivel: nivelGeneral(j), pais: j.pais, continente: 'america', actividad: SELECCIONES_AMERICA[j.pais].actividad });
  }
  for (const j of integrantesDeLaSeleccion(mundo, anio)) {
    vista.push({ jugador: j, id: j.id, sexo: j.sexo, edad: j.edad, nivel: nivelGeneral(j), pais: 'argentina', continente: 'america', actividad: ARGENTINA.actividad });
  }
  return vista;
}

function entraEnLista(p, lista) {
  if (lista === 'mayores') return p.edad >= EDAD_MINIMA_MAYORES;
  const { edadMaxima } = CATEGORIAS_JUVENILES[lista];
  return p.edad <= edadMaxima && p.edad >= edadMaxima - ANIOS_POR_CATEGORIA;
}

/** En el calentamiento todavía no hay ranking: el puesto sale del nivel. */
function puestosProvisionales(pool) {
  const orden = new Map([...pool].sort((a, b) => b.nivel - a.nivel).map((p, i) => [p.id, i + 1]));
  return (p) => orden.get(p.id);
}

/** Quiénes se anotan en un cuadro. Por selección: los mejores de cada país; si no, cada uno según su interés. */
function inscribir(tipo, torneo, pool, puestoDe, azar) {
  const porPuesto = (a, b) => puestoDe(a) - puestoDe(b) || b.nivel - a.nivel;
  if (tipo.porSeleccion) return inscribirPorSeleccion(tipo, [...pool].sort(porPuesto), azar);
  const anotados = pool.filter((p) => azar.chance(chanceDeAnotarse(tipo, torneo, p, puestoDe(p))));
  return anotados.sort(porPuesto).slice(0, tipo.cuadro);
}

function chanceDeAnotarse(tipo, torneo, p, puesto) {
  const [desde, hasta, interes] = tipo.interes;
  let chance = (puesto >= desde && puesto <= hasta ? interes : tipo.fuera) * p.actividad;
  if (torneo.sede === p.continente) chance *= VIAJE.mismoContinente;
  else if (!VIAJE.sinRecorte.includes(torneo.tipo)) {
    const { desdeAmerica, haciaAmerica, otros } = VIAJE.afuera;
    chance *= p.continente === 'america' ? desdeAmerica : torneo.sede === 'america' ? haciaAmerica : otros;
  }
  return Math.min(VIAJE.chanceMaxima, chance);
}

/** Por selección: cupos de cada continente primero (si los hay) y después los mejores, con tope por país. */
function inscribirPorSeleccion(tipo, ordenados, azar) {
  const presentes = ordenados.filter(() => !azar.chance(AUSENCIA_EN_TORNEOS_GRANDES));
  const porPais = new Map();
  const elegidos = new Set();
  const elegir = (p) => {
    if (elegidos.size >= tipo.cuadro || elegidos.has(p) || (porPais.get(p.pais) ?? 0) >= tipo.maximoPorPais) return;
    elegidos.add(p);
    porPais.set(p.pais, (porPais.get(p.pais) ?? 0) + 1);
  };
  for (const [continente, cupos] of Object.entries(tipo.cuposContinentales ?? {})) {
    const antes = elegidos.size;
    for (const p of presentes) {
      if (elegidos.size - antes >= cupos) break;
      if (p.continente === continente) elegir(p);
    }
  }
  for (const p of presentes) elegir(p);
  return presentes.filter((p) => elegidos.has(p));
}

/** Juega un cuadro: puntos del ranking mundial, fama por los resultados y por los triunfos sobre famosos. */
function jugarCuadro({ estado, tipo, torneo, lista, sexo, continente, inscriptos, puestoDe, azar, semana }) {
  const ordenados = [...inscriptos].sort((a, b) => puestoDe(a) - puestoDe(b) || b.nivel - a.nivel);
  const { rondas, partidos, campeonId } = jugarLlaveResumida(ordenados.map((p) => ({ id: p.id, nivel: p.nivel })), azar);
  const tabla = PUNTOS_POR_TORNEO[tipo.puntos];
  const porId = new Map(inscriptos.map((p) => [p.id, p]));
  const nombre = nombreDelTorneo(tipo, torneo, continente);
  for (const p of inscriptos) {
    const ronda = rondas.get(p.id);
    const puntos = tabla[ronda - 1] ?? 0;
    registrarResultadoMundial(estado.ranking, lista, p.id, { puntos, semana, continental: Boolean(tipo.continental), evento: nombre });
    registrarResultadoInternacional(p.jugador, { puntos, tipoPuntos: tipo.puntos, puesto: ronda });
  }
  for (const { ganadorId, perdedorId } of partidos) registrarTriunfo(porId.get(ganadorId).jugador, porId.get(perdedorId).jugador, 'internacional');
  return resumenDelTorneo({ nombre, tipo: torneo.tipo, lista, sexo, inscriptos, rondas, campeon: porId.get(campeonId) });
}

function nombreDelTorneo(tipo, torneo, continente) {
  const lugar = CONTINENTES[continente ?? torneo.sede]?.nombre;
  return lugar ? `${tipo.nombre} (${lugar})` : tipo.nombre;
}

/** Lo que queda de cada cuadro: campeón y cómo les fue a los argentinos. */
function resumenDelTorneo({ nombre, tipo, lista, sexo, inscriptos, rondas, campeon }) {
  return {
    nombre, tipo, lista, sexo, inscriptos: inscriptos.length,
    campeon: { id: campeon.id, nombre: campeon.jugador.nombre, pais: campeon.pais },
    argentinos: inscriptos.filter((p) => p.pais === 'argentina').map((p) => ({ id: p.id, nombre: p.jugador.nombre, ronda: rondas.get(p.id) })),
  };
}

/**
 * Sexo y edad de cada jugador que puede figurar en el ranking mundial (los retirados ya no): los de afuera, los
 * argentinos (aunque hayan dejado la federación: sus puntos siguen hasta vencer) y el jugador del usuario.
 */
function datosParaElRanking(mundo, jugadorUsuario) {
  const datos = new Map();
  const argentinos = [
    ...mundo.jugadores.filter((j) => !j.retirado),
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores.filter((j) => !j.retirado)),
    ...(jugadorUsuario && !jugadorUsuario.retirado ? [jugadorUsuario] : []),
  ];
  for (const j of [...argentinos, ...jugadoresDeAfuera(mundo)]) datos.set(j.id, { sexo: j.sexo, edad: j.edad });
  return (id) => datos.get(id) ?? null;
}

/**
 * Lo que da hoy el ranking de cada ámbito a cada jugador, para la reputación (engine/reputacion.js): FeTeMBA (local),
 * Ranking Nacional (nacional, la categoría que más le da) y ranking mundial (internacional: mayores, o lo mejor de
 * las juveniles con su peso).
 * @returns {function(jugador): { local, nacional, internacional }}
 */
export function componentesDeRanking(mundo) {
  const nacional = new Map();
  for (const [categoria, tabla] of Object.entries(mundo.rankingNacional.tablas)) {
    const peso = PESO_CATEGORIA_NACIONAL.find(([prefijo]) => categoria.startsWith(prefijo))?.[1];
    if (!peso) continue;
    tabla.forEach((fila, i) => {
      const valor = peso * reputacionPorPuesto('nacional', i + 1);
      if (valor > (nacional.get(fila.participante) ?? 0)) nacional.set(fila.participante, valor);
    });
  }
  const ranking = mundo.internacional.ranking;
  const juveniles = LISTAS_RANKING.filter((l) => l !== 'mayores');
  return (j) => {
    const mayor = reputacionPorPuesto('internacional', puestoMundial(ranking, 'mayores', j.id));
    const juvenil = Math.max(0, ...juveniles.map((l) => reputacionPorPuesto('internacional', puestoMundial(ranking, l, j.id)))) * PESO_RANKING_JUVENIL;
    return {
      local: reputacionPorPuesto('local', j.federacion?.posicion),
      nacional: nacional.get(j.id) ?? 0,
      internacional: Math.max(mayor, juvenil),
    };
  };
}
