// Copa de Clubes del juego (decisiones del 10/12/2026): organización de la Copa de Clubes 2026 de FeTeMBA
// con el sistema de juego de la Superliga. Un equipo por club, con todos sus federados; se juega cada año:
// - Inscripción: los clubes habituales casi siempre se anotan; los ocasionales, a veces (INSCRIPCION_COPA).
// - Etapa 1: zonas geográficas (Norte, Sur, Oeste), todos contra todos, de martes a la noche.
// - Etapa 2: zona A con los 1ros y 2dos de cada zona, B con los 3ros y 4tos, C con los 5tos y 6tos. Cada
//   equipo arrastra la serie contra el rival de su misma zona geográfica y juega contra los demás.
// - Reclasificación: 3ro y 4to de una zona contra 2do y 1ro de la de abajo; el ganador entra al play-off de
//   arriba como 3ro o 4to y el perdedor al de abajo como 1ro o 2do. El 5to y el 6to quedan afuera.
// - Play-off de cada llave (A, B y C): semifinales 1ro-4to y 2do-3ro, final y 3er puesto.
//
// Estado (mundo.copa): { anio, etapa, equipos, zonas1, zonas2, llaves, resultados, campeones }

import { ZONAS_COPA, LLAVES_COPA, FORMATO_COPA, INSCRIPCION_COPA, CONVOCATORIA_COPA } from '../../data/copa.js';
import { jugarSerie, integrantesDeLasSeries } from '../equipos/serie.js';
import { ordenarZona } from '../equipos/tabla.js';
import { anotarParaLaSerie } from '../equipos/capitan.js';
import { rondasTodosContraTodos, fechasRestantes, rondasDeEstaFecha } from '../equipos/fixture.js';
import { ausenciasDeLaFecha } from '../wo.js';
import { juegaFederacion } from '../tmt.js';
import { estaEnElPais } from '../jugador.js';

const SISTEMA = 'superliga';
const ORDEN_ETAPAS = ['etapa1', 'etapa2', 'reclasificacion', 'playoff', 'terminada'];
const CAMPEONES_GUARDADOS = 30;

export function crearEstadoCopa() {
  return { anio: null, etapa: null, equipos: [], zonas1: {}, zonas2: {}, llaves: {}, resultados: {}, campeones: [] };
}

/**
 * Juega la fecha de la Copa de Clubes de esta semana.
 * @param {object} op
 * @param {object} op.mundo
 * @param {object} op.evento del calendario (con etapa)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { ausencia: { motivo, certificado } } para faltar a esta fecha; { lesionado: true } si eligió jugar así
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @param {{ jugador, respuestas }} [op.pedidoDeDobles] ver jugarSerie
 * @returns {{ series: Array, jugaron: Set<string>, campeones: Array, fogueos: number }}
 */
export function jugarFechaCopa({ mundo, evento, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null }) {
  const copa = mundo.copa;
  if (evento.etapa === 'etapa1' && copa.anio !== mundo.anio) iniciarCopa(copa, mundo, azar);
  const resumen = { series: [], jugaron: new Set(), campeones: [], fogueos: 0 };
  if (copa.anio !== mundo.anio || copa.etapa === 'terminada') return resumen; // el mundo arrancó con la Copa empezada

  const contexto = { mundo, azar, jugadorUsuario, inscripcionUsuario, jugarPartidoDe, decidirAbandono, pedidoDeDobles, resumen, nombreFecha: evento.detalle };
  contexto.disponibles = disponiblesDeLaFecha(copa, contexto);

  ponerAlDia(copa, evento.etapa, contexto);
  if (copa.etapa === 'etapa1' || copa.etapa === 'etapa2') jugarRondas(copa, fechasRestantes(evento), contexto);
  else if (copa.etapa === 'reclasificacion') jugarReclasificacion(copa, contexto);
  else if (copa.etapa === 'playoff') jugarPlayoff(copa, contexto);

  for (const c of resumen.campeones) copa.campeones.push({ anio: mundo.anio, ...c });
  if (copa.campeones.length > CAMPEONES_GUARDADOS) copa.campeones.splice(0, copa.campeones.length - CAMPEONES_GUARDADOS);
  return resumen;
}

// ---------------------------------------------------------------------------------------------------
// Inscripción y fixture

/** Inscripción del año y zonas geográficas de la Etapa 1. */
function iniciarCopa(copa, mundo, azar) {
  copa.anio = mundo.anio;
  copa.etapa = 'etapa1';
  copa.equipos = mundo.clubes
    .filter((club) => azar.chance(INSCRIPCION_COPA[club.copa]))
    .map((club) => ({ id: club.id, clubId: club.id, nombre: club.nombre, zonaCopa: club.zonaCopa, perfilFormador: club.perfilFormador }));
  copa.zonas1 = {};
  for (const zona of Object.keys(ZONAS_COPA)) {
    const ids = copa.equipos.filter((e) => e.zonaCopa === zona).map((e) => e.id);
    if (ids.length >= 2) copa.zonas1[zona] = crearZona(azar.mezclar(ids));
  }
  copa.zonas2 = {};
  copa.llaves = {};
  copa.resultados = {};
}

/** Zona de todos contra todos; las series ya jugadas (arrastradas) se cargan aparte y no se vuelven a jugar. */
function crearZona(ids, arrastradas = []) {
  const yaJugaron = new Set(arrastradas.map((s) => clavePar(s.ids)));
  const rondas = rondasTodosContraTodos(ids)
    .map((ronda) => ronda.filter((par) => !yaJugaron.has(clavePar(par))))
    .filter((ronda) => ronda.length);
  return { equipoIds: ids, rondas, siguiente: 0, series: [...arrastradas] };
}

const clavePar = (ids) => [...ids].sort().join('|');

/** Juega las rondas que le tocan a esta fecha; en la última fecha de la etapa, la cierra. */
function jugarRondas(copa, fechas, contexto) {
  const zonas = Object.values(copa.etapa === 'etapa1' ? copa.zonas1 : copa.zonas2);
  for (const zona of zonas) {
    const ahora = rondasDeEstaFecha(zona.rondas.length - zona.siguiente, fechas);
    for (let k = 0; k < ahora; k++) jugarRonda(copa, zona, contexto);
  }
  if (fechas <= 1) cerrarEtapa(copa, contexto);
}

function jugarRonda(copa, zona, contexto) {
  const ronda = zona.rondas[zona.siguiente];
  zona.siguiente += 1;
  for (const [local, visitante] of ronda) zona.series.push(serieEntre(copa, local, visitante, false, contexto));
}

/** Si quedó una etapa anterior sin terminar (por ejemplo, el mundo arrancó a mitad de año), se completa. */
function ponerAlDia(copa, etapaDelEvento, contexto) {
  while (ORDEN_ETAPAS.indexOf(copa.etapa) < ORDEN_ETAPAS.indexOf(etapaDelEvento)) {
    if (copa.etapa === 'etapa1' || copa.etapa === 'etapa2') {
      const zonas = Object.values(copa.etapa === 'etapa1' ? copa.zonas1 : copa.zonas2);
      for (const zona of zonas) while (zona.siguiente < zona.rondas.length) jugarRonda(copa, zona, contexto);
      cerrarEtapa(copa, contexto);
    } else if (copa.etapa === 'reclasificacion') {
      jugarReclasificacion(copa, contexto);
    } else {
      jugarPlayoff(copa, contexto);
    }
  }
}

function cerrarEtapa(copa, contexto) {
  if (copa.etapa === 'etapa1') armarEtapa2(copa, contexto);
  else if (copa.etapa === 'etapa2') {
    copa.resultados.etapa2 = Object.fromEntries(Object.entries(copa.zonas2).map(([llave, z]) => [llave, ordenarZona(z.equipoIds, z.series, contexto.azar)]));
    copa.etapa = 'reclasificacion';
  }
}

/**
 * Etapa 2: de cada zona geográfica, 1ro y 2do a la A, 3ro y 4to a la B, 5to y 6to a la C. Se arrastran
 * las series de la Etapa 1 entre equipos que vienen de la misma zona.
 */
function armarEtapa2(copa, { azar }) {
  const posiciones = Object.values(copa.zonas1).map((z) => ({ orden: ordenarZona(z.equipoIds, z.series, azar), series: z.series }));
  copa.resultados.etapa1 = Object.fromEntries(Object.entries(copa.zonas1).map(([zona], k) => [zona, posiciones[k].orden]));
  copa.zonas2 = {};
  const n = FORMATO_COPA.porLlaveDesdeCadaZona;
  LLAVES_COPA.forEach((llave, k) => {
    const ids = posiciones.flatMap((p) => p.orden.slice(k * n, (k + 1) * n));
    if (!ids.length) return;
    const enLaZona = new Set(ids);
    const arrastradas = posiciones.flatMap((p) => p.series).filter((s) => s.ids.every((id) => enLaZona.has(id)));
    copa.zonas2[llave] = crearZona(azar.mezclar(ids), arrastradas);
  });
  copa.etapa = 'etapa2';
}

// ---------------------------------------------------------------------------------------------------
// Reclasificación y play-off

/**
 * Cruces entre zonas contiguas (3ro-2do y 4to-1ro, de local el de arriba). Si a un cruce le falta un
 * equipo (zonas chicas), el que está queda arriba. Arma los 4 lugares del play-off de cada llave.
 */
function jugarReclasificacion(copa, contexto) {
  const tablas = copa.resultados.etapa2;
  // Solo la llave de arriba tiene lugares directos: el 1ro y el 2do de las demás cruzan con la de arriba.
  const llaves = Object.fromEntries(LLAVES_COPA.map((l, k) => [l, k === 0 ? (tablas[l] ?? []).slice(0, FORMATO_COPA.directoASemis) : []]));
  const bajan = Object.fromEntries(LLAVES_COPA.map((l) => [l, []]));
  const cruces = [];
  for (let k = 0; k < LLAVES_COPA.length - 1; k++) {
    const [arriba, abajo] = [LLAVES_COPA[k], LLAVES_COPA[k + 1]];
    for (const [puestoArriba, puestoAbajo] of FORMATO_COPA.cruces) {
      const local = tablas[arriba]?.[puestoArriba - 1];
      const visitante = tablas[abajo]?.[puestoAbajo - 1];
      if (!local || !visitante) {
        if (local ?? visitante) llaves[arriba].push(local ?? visitante);
        continue;
      }
      const serie = serieEntre(copa, local, visitante, true, contexto);
      const ganador = serie.ganador === 0 ? local : visitante;
      const perdedor = ganador === local ? visitante : local;
      cruces.push({ arriba, abajo, ids: [local, visitante], ganador });
      llaves[arriba].push(ganador);
      bajan[abajo].push({ id: perdedor, puestoAbajo });
    }
  }
  // Abajo, los que bajaron entran 1ro y 2do (el que cruzó con el 1ro de esa zona, primero).
  for (const llave of LLAVES_COPA.slice(1)) {
    const desdeArriba = bajan[llave].sort((a, b) => a.puestoAbajo - b.puestoAbajo).map((b) => b.id);
    llaves[llave] = [...desdeArriba, ...llaves[llave]];
  }
  // La última llave suma su 3ro y su 4to, que no reclasifican.
  const ultima = LLAVES_COPA[LLAVES_COPA.length - 1];
  llaves[ultima].push(...(tablas[ultima] ?? []).slice(2, 4));
  for (const llave of LLAVES_COPA) llaves[llave] = llaves[llave].slice(0, FORMATO_COPA.playoff);
  copa.llaves = llaves;
  copa.resultados.reclasificacion = cruces;
  copa.etapa = 'playoff';
}

/** Play-off de cada llave: semifinales 1ro-4to y 2do-3ro, final y 3er puesto (con 2 o 3 equipos, se achica). */
function jugarPlayoff(copa, contexto) {
  const nombre = (id) => copa.equipos.find((e) => e.id === id)?.nombre;
  for (const llave of LLAVES_COPA) {
    const lugares = copa.llaves[llave] ?? [];
    if (lugares.length < 2) continue;
    const ganadorDe = (a, b) => (serieEntre(copa, a, b, true, contexto).ganador === 0 ? a : b);
    let finalistas;
    let terceros = [];
    if (lugares.length >= 4) {
      const semi1 = ganadorDe(lugares[0], lugares[3]);
      const semi2 = ganadorDe(lugares[1], lugares[2]);
      finalistas = [semi1, semi2];
      terceros = [semi1 === lugares[0] ? lugares[3] : lugares[0], semi2 === lugares[1] ? lugares[2] : lugares[1]];
    } else if (lugares.length === 3) {
      const semi = ganadorDe(lugares[1], lugares[2]);
      finalistas = [lugares[0], semi];
      terceros = [semi === lugares[1] ? lugares[2] : lugares[1]];
    } else {
      finalistas = lugares;
    }
    const campeon = ganadorDe(finalistas[0], finalistas[1]);
    const subcampeon = campeon === finalistas[0] ? finalistas[1] : finalistas[0];
    const tercero = terceros.length === 2 ? ganadorDe(terceros[0], terceros[1]) : terceros[0] ?? null;
    copa.resultados[`llave${llave}`] = { campeon, subcampeon, tercero };
    // Quienes jugaron el play-off por cada equipo del podio (para la reputación por el título).
    const delPlayoff = contexto.resumen.series.filter((s) => s.etapa === 'playoff');
    const podio = [campeon, subcampeon, tercero].map((id) => (id ? integrantesDeLasSeries(delPlayoff, id) : []));
    contexto.resumen.campeones.push({ llave, campeon: nombre(campeon), subcampeon: nombre(subcampeon), tercero: tercero ? nombre(tercero) : null, clubId: campeon, podio });
  }
  copa.etapa = 'terminada';
}

// ---------------------------------------------------------------------------------------------------
// Series

/**
 * Jugadores de cada club que pueden ir a la fecha: federados del club, sin lesión ni ausencia. Las ausencias
 * se sortean una vez por fecha para todos (también para el jugador del usuario, que puede avisar que falta).
 */
function disponiblesDeLaFecha(copa, { mundo, azar, jugadorUsuario, inscripcionUsuario }) {
  const clubes = new Set(copa.equipos.map((e) => e.clubId));
  const delClub = [...mundo.jugadores, ...(jugadorUsuario ? [jugadorUsuario] : [])]
    .filter((j) => clubes.has(j.clubId) && !j.retirado && juegaFederacion(j) && estaEnElPais(j) && (!j.estado.lesion || (j === jugadorUsuario && inscripcionUsuario?.lesionado)));
  const ausencias = ausenciasDeLaFecha(delClub, azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });
  const porClub = new Map();
  for (const j of delClub) {
    if (ausencias.get(j.id)?.partidos === Infinity) continue;
    if (!porClub.has(j.clubId)) porClub.set(j.clubId, []);
    porClub.get(j.clubId).push(j);
  }
  return porClub;
}

function serieEntre(copa, idLocal, idVisitante, playoff, { azar, disponibles, jugarPartidoDe, decidirAbandono, pedidoDeDobles, resumen, nombreFecha }) {
  const equipos = [idLocal, idVisitante].map((id) => copa.equipos.find((e) => e.id === id));
  // Cada jugador juega una sola serie por fecha (en el play-off, todas las del fin de semana).
  const presentes = equipos.map((e) => anotarParaLaSerie((disponibles.get(e.clubId) ?? []).filter((j) => playoff || !resumen.jugaron.has(j.id)), CONVOCATORIA_COPA.anotados, e.perfilFormador, azar));
  const nombre = `Copa de Clubes: ${equipos[0].nombre} - ${equipos[1].nombre}`;
  const serie = jugarSerie({ equipos, presentes, sistema: SISTEMA, azar, playoff, perfilFormador: equipos.map((e) => e.perfilFormador), nombre, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
  for (const d of serie.detalle) for (const id of d.ids.flat()) resumen.jugaron.add(id);
  resumen.fogueos += serie.fogueos.length;
  resumen.series.push({ etapa: copa.etapa, fecha: nombreFecha, nombres: equipos.map((e) => e.nombre), ...serie });
  return serie;
}
