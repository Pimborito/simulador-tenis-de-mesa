// Torneos del circuito internacional jugados partido por partido con el motor real (v0.22; data/internacional/circuito.js).
// Se juegan así los cuadros donde está el jugador del usuario (se anota en el WTT que quiera; a los Mundiales, Juegos
// Olímpicos y Mundiales Juveniles va si la Selección lo lleva) y todos los cuadros de los WTT juveniles en Argentina,
// con los chicos argentinos que no están en la Selección. El resto del circuito sigue resumido
// (engine/internacional/mundoExterior.js).
// - Mayores: clasificación previa en llavecitas (una por lugar) y cuadro principal sembrado por ranking mundial.
// - Juveniles: grupos y llave (sistema de la FATM, sin cruces del mismo país de entrada), de Sub-11 a Sub-19, y el
//   mixto en Sub-15 y Sub-19.
// - Los del resto del mundo (lista liviana, sin atributos) se completan como jugadores enteros para el torneo, con su
//   nivel; los resultados y la fama quedan en el original.
// - Los argentinos se anotan como la FATM (supuesto, ver CUPO_ARGENTINO): la Selección primero y después por orden de
//   fuerza, con cupo. Viajar los saca de lo de acá esa semana (salirDeViaje) y, si es afuera, cansa; el costo del
//   torneo queda en el historial del jugador del usuario.

import {
  CATEGORIAS_WTT_JUVENILES, RANKING_NACIONAL_MAYORES, PRUEBAS_JUVENILES_COMPLETAS, CUPO_ARGENTINO, ANOTADOS_FUERA_DE_LA_SELECCION,
  COSTO_DEL_TORNEO, CUADRO_JUVENIL_COMPLETO,
} from '../../data/internacional/circuito.js';
import { PUNTOS_POR_TORNEO } from '../../data/internacional/rankingMundial.js';
import { CANSANCIO_VIAJE } from '../../data/internacional/continentales.js';
import { ARGENTINA as DATOS_ARGENTINA } from '../../data/internacional/paises.js';
import { ESCALA } from '../../data/atributos.js';
import { crearJugador, nivelGeneral, llevarANivel, salirDeViaje } from '../jugador.js';
import { crearPerfilTactico } from '../partido/ia.js';
import { crearFuncionJugar, jugarLlave } from '../torneos.js';
import { jugarCompetenciaFatm, crearJugarDeModalidad } from '../nacional/sistemaFatm.js';
import { puestoEnElRanking } from '../nacional/rankingNacional.js';
import { descansarPadrones } from '../nacional/padrones.js';
import { registrarResultadoInternacional } from '../reputacion.js';
import { registrarResultadoMundial } from './rankingMundial.js';
import { ordenDeSiembra } from './torneoResumido.js';

const ARGENTINA = 'argentina';
const NOMBRE_RAMA = { m: 'Caballeros', f: 'Damas' };
// Puesto de quien no figura en un ranking.
const SIN_PUESTO = 9999;
// Ronda de quien quedó en la clasificación previa (no suma puntos).
const RONDA_CLASIFICACION = 99;

/** Identificador de un torneo del calendario, el mismo cada año (para anotarse). */
export function idDelTorneo(torneo) {
  return `${torneo.tipo}-${torneo.semana}`;
}

/** Si el torneo se juega entero partido por partido aunque el usuario no esté: los WTT juveniles en Argentina. */
export function seJuegaCompleto(torneo, tipo) {
  return torneo.juvenil && torneo.pais === ARGENTINA && !tipo.porSeleccion;
}

/** Cuántos entran como mucho a un cuadro jugado partido por partido. */
export function capacidadDelCuadroCompleto(tipo, juvenil) {
  if (juvenil) return CUADRO_JUVENIL_COMPLETO;
  return tipo.qualy ? tipo.cuadro - tipo.qualy.lugares + tipo.qualy.inscriptos : tipo.cuadro;
}

/**
 * Los chicos argentinos que no están en la Selección y pueden anotarse en un WTT juvenil en Argentina, como los ve el
 * circuito: los primeros del Ranking Nacional de alguna categoría juvenil (el jugador del usuario va aparte).
 */
export function argentinosFueraDeLaSeleccion(mundo, { argentinos, idsSeleccion, jugadorUsuario }) {
  const { hastaPuesto } = ANOTADOS_FUERA_DE_LA_SELECCION;
  const edadMaxima = Math.max(...Object.values(CATEGORIAS_WTT_JUVENILES).map((c) => c.edadMaxima));
  return argentinos
    .filter((j) => j !== jugadorUsuario && !idsSeleccion.has(j.id) && j.edad <= edadMaxima)
    .filter((j) => Object.values(CATEGORIAS_WTT_JUVENILES).some((c) => (puestoNacional(mundo, c.rankingNacional, j) ?? SIN_PUESTO) <= hastaPuesto))
    .map((j) => ({ ...vistaArgentina(j), fueraDeLaSeleccion: true }));
}

/** Un argentino como lo ve el circuito. */
export function vistaArgentina(jugador, extra = {}) {
  return { jugador, id: jugador.id, sexo: jugador.sexo, edad: jugador.edad, nivel: nivelGeneral(jugador), pais: ARGENTINA, continente: 'america', actividad: DATOS_ARGENTINA.actividad, ...extra };
}

/**
 * Cupo de los argentinos en un cuadro: la Selección primero y después por orden de fuerza (en mayores, el ranking
 * mundial y después el Ranking Nacional; en juveniles, el Ranking Nacional de la categoría). Los demás quedan igual.
 */
export function aplicarCupoArgentino(anotados, { mundo, lista, sexo, local, juvenil, idsSeleccion, puestoMundialDe }) {
  const argentinos = anotados.filter((p) => p.pais === ARGENTINA);
  if (!argentinos.length) return anotados;
  const cupo = CUPO_ARGENTINO[juvenil ? 'juveniles' : 'mayores'][local ? 'local' : 'afuera'];
  const categoria = juvenil ? CATEGORIAS_WTT_JUVENILES[lista].rankingNacional : RANKING_NACIONAL_MAYORES;
  const clave = (p) => [
    idsSeleccion.has(p.id) ? 0 : 1,
    juvenil ? 0 : puestoMundialDe(p) ?? SIN_PUESTO,
    puestoNacional(mundo, categoria, p.jugador, sexo) ?? SIN_PUESTO,
    -p.nivel,
  ];
  const orden = [...argentinos].sort((a, b) => compararClaves(clave(a), clave(b)));
  const entran = new Set(orden.slice(0, cupo));
  return anotados.filter((p) => p.pais !== ARGENTINA || entran.has(p));
}

/** Compara dos listas de valores en orden: decide el primero que difiere. */
function compararClaves(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function puestoNacional(mundo, categoria, jugador, sexo = jugador.sexo) {
  return puestoEnElRanking(mundo.rankingNacional, `${categoria}-${sexo}`, jugador.id)?.puesto ?? null;
}

/**
 * Juega un cuadro de singles partido por partido.
 * @param {object} op
 * @param {Array} op.inscriptos vista del circuito, ordenados por ranking (ya cortados a la capacidad del cuadro)
 * @param {function} op.puestoDe (participante) => puesto mundial para la siembra
 * @param {object} op.contexto { azar, partidos: [], ausencias, jugarPartidoDe, decidirAbandono, completos: Map }
 * @returns {{ rondas: Map<id, ronda>, campeonId, partidos: number }} ronda: 1 campeón, 2 final…; la clasificación
 *   previa, RONDA_CLASIFICACION
 */
export function jugarSinglesCompleto({ tipo, juvenil, inscriptos, puestoDe, nombre, contexto }) {
  const jugadores = inscriptos.map((p) => completar(p, contexto));
  const antes = contexto.partidos.length;
  const jugar = crearFuncionJugar({
    azar: contexto.azar, nombre, partidos: contexto.partidos, importante: true, jugarPartidoDe: contexto.jugarPartidoDe,
    ausencias: contexto.ausencias, decidirAbandono: contexto.decidirAbandono, ambito: 'internacional',
  });
  const rondas = new Map();
  let campeonId;
  if (juvenil) {
    const puesto = new Map(inscriptos.map((p) => [p.id, puestoDe(p)]));
    const resultado = jugarCompetenciaFatm({
      participantes: jugadores, jugar, azar: contexto.azar, grupoDe: (j) => contexto.paisDe.get(j.id),
      valor: (j) => (puesto.get(j.id) < SIN_PUESTO ? 1e6 - puesto.get(j.id) : nivelGeneral(j)),
    });
    for (const p of resultado.posiciones) rondas.set(p.id, p.nivel);
    campeonId = resultado.campeonId;
  } else {
    const directos = tipo.qualy ? Math.min(jugadores.length, tipo.cuadro - tipo.qualy.lugares) : tipo.cuadro;
    const principal = jugadores.slice(0, directos);
    const enQualy = jugadores.slice(directos);
    if (enQualy.length) {
      const lugares = Math.min(tipo.qualy.lugares, enQualy.length);
      const llavecitas = Array.from({ length: lugares }, () => []);
      // Serpiente: el mejor de la qualy y el peor de cada tanda van a la misma llavecita.
      enQualy.forEach((j, i) => {
        const vuelta = Math.floor(i / lugares);
        llavecitas[vuelta % 2 === 0 ? i % lugares : lugares - 1 - (i % lugares)].push(j);
      });
      for (const llavecita of llavecitas) {
        const r = jugarLlave(sembrar(llavecita), jugar, { sufijo: ' (clasificación)' });
        for (const { id } of r.resultados) rondas.set(id, RONDA_CLASIFICACION);
        if (r.campeon) principal.push(r.campeon);
      }
    }
    const r = jugarLlave(sembrar(principal), jugar, { mejorDe7Desde: tipo.mejorDe7Desde ?? 0 });
    for (const { id, nivel } of r.resultados) rondas.set(id, nivel);
    campeonId = r.campeon?.id ?? null;
  }
  return { rondas, campeonId, partidos: contexto.partidos.length - antes };
}

/**
 * Juega el mixto de una categoría juvenil: las parejas de cada país (el primero con la primera…, por orden de
 * inscripción), con grupos y llave. No suma al ranking mundial.
 * @returns {{ podio, posiciones, partidos } | null}
 */
export function jugarMixtoCompleto({ lista, hombres, mujeres, nombre, contexto, clave }) {
  const porPais = (lista_) => {
    const mapa = new Map();
    for (const p of lista_) mapa.set(p.pais, [...(mapa.get(p.pais) ?? []), p]);
    return mapa;
  };
  const [porPaisM, porPaisF] = [porPais(hombres), porPais(mujeres)];
  const parejas = [];
  for (const [pais, ellos] of porPaisM) {
    const ellas = porPaisF.get(pais) ?? [];
    const cantidad = Math.min(PRUEBAS_JUVENILES_COMPLETAS.parejasDeMixtoPorPais, ellos.length, ellas.length);
    for (let i = 0; i < cantidad; i++) {
      const jugadores = [completar(ellos[i], contexto), completar(ellas[i], contexto)];
      const niveles = jugadores.map(nivelGeneral);
      parejas.push({ id: `${clave}-${lista}-mx-${pais}-${i}`, pais, afiliada: pais, jugadores, siembra: niveles[0] + niveles[1] });
    }
  }
  if (parejas.length < 2) return null;
  const antes = contexto.partidosDobles.partidos;
  const resultado = jugarCompetenciaFatm({
    participantes: parejas, jugar: crearJugarDeModalidad('mixto', nombre, contexto.partidosDobles), azar: contexto.azar,
    valor: (p) => p.siembra, grupoDe: (p) => p.pais,
  });
  return { ...resultado, inscriptos: parejas.length, partidos: contexto.partidosDobles.partidos - antes };
}

/**
 * Lo que deja un cuadro de singles completo: puntos del ranking mundial (lista: null si la categoría no tiene) y fama. Los triunfos ya
 * los registró el motor; los completados devuelven sus seguidores al original.
 */
export function registrarSinglesCompleto({ ranking, tipo, lista, inscriptos, rondas, semana, nombre }) {
  const tabla = PUNTOS_POR_TORNEO[tipo.puntos];
  for (const p of inscriptos) {
    const ronda = rondas.get(p.id) ?? RONDA_CLASIFICACION;
    const puntos = lista ? tabla[ronda - 1] ?? 0 : 0;
    if (lista) registrarResultadoMundial(ranking, lista, p.id, { puntos, semana, continental: false, evento: nombre });
    registrarResultadoInternacional(p.jugador, { puntos, tipoPuntos: tipo.puntos, puesto: ronda });
  }
}

/** Contexto de un torneo jugado partido por partido. */
export function crearContextoCompleto({ mundo, azar, jugarPartidoDe, decidirAbandono }) {
  descansarPadrones(mundo.internacional.selecciones);
  const ausencias = new Map();
  return {
    azar, jugarPartidoDe, decidirAbandono, ausencias,
    partidos: [],
    completos: new Map(), // id → jugador entero (los livianos completados para el torneo)
    paisDe: new Map(), // id → país (para no cruzarse de entrada)
    // Para el mixto (engine/nacional/sistemaFatm.js: crearJugarDeModalidad).
    partidosDobles: { azar, ausencias, jugarPartidoDe, decidirAbandono, partidos: 0, singles: [], ambito: 'internacional' },
  };
}

/** Al terminar el torneo, los completados le devuelven al original lo que cambió (los seguidores). */
export function cerrarContextoCompleto(contexto) {
  for (const j of contexto.completos.values()) if (j.original) j.original.seguidores = j.seguidores;
}

/**
 * El jugador entero de un participante: el mismo si ya lo es; si es de la lista liviana, uno nuevo con su nivel, su
 * id y su fama (la misma reputación), que se usa solo en este torneo.
 */
function completar(p, contexto) {
  contexto.paisDe.set(p.id, p.pais);
  if (!p.jugador.liviano) return p.jugador;
  const guardado = contexto.completos.get(p.id);
  if (guardado) return guardado;
  const l = p.jugador;
  const j = crearJugador({
    azar: contexto.azar, edad: l.edad, sexo: l.sexo, nombre: l.nombre, techoMedio: Math.max(l.techo ?? 0, l.nivel + 1.5),
    techoMaximo: ESCALA.techoElite, puedeSerFenomeno: false, precocidad: l.precocidad ?? 0.4,
  });
  llevarANivel(j, l.nivel);
  Object.assign(j, {
    id: l.id, pais: l.pais, dedicacion: 5, esNpc: true, elo: Math.round(1000 + (l.nivel - 30) * 12),
    reputacion: l.reputacion, seguidores: l.seguidores, original: l,
  });
  j.perfilTactico = crearPerfilTactico(j, contexto.azar);
  contexto.completos.set(p.id, j);
  return j;
}

/** Llave sembrada: el 1 y el 2 en puntas opuestas, con huecos (pase libre) si no es potencia de 2. */
function sembrar(ordenados) {
  if (ordenados.length < 2) return ordenados;
  const tamanio = 2 ** Math.ceil(Math.log2(ordenados.length));
  return ordenDeSiembra(tamanio).map((s) => ordenados[s - 1] ?? null);
}

/**
 * Los argentinos que jugaron un torneo salen de viaje esa semana (con la Selección si son titulares del año): no
 * juegan lo de acá y, si el torneo es afuera, cargan el cansancio. Al del usuario le queda el costo en el historial.
 */
export function registrarViajes({ viajeros, torneo, nombre, idsSeleccion, jugadorUsuario, anio, semana }) {
  const afuera = torneo.pais !== ARGENTINA;
  for (const j of viajeros) {
    const conLaSeleccion = idsSeleccion.has(j.id);
    salirDeViaje(j, { evento: nombre, conLaSeleccion, afuera, cansancio: CANSANCIO_VIAJE.circuito });
    if (j !== jugadorUsuario) continue;
    const destino = !afuera ? 'local' : torneo.sede === 'america' ? 'america' : 'otroContinente';
    j.historial.viajes.push({ anio, semana, evento: nombre, destino, costo: COSTO_DEL_TORNEO[destino], pagaLaFederacion: conLaSeleccion });
  }
}

/** Nombre de una rama para los cuadros. */
export function nombreDeRama(sexo) {
  return NOMBRE_RAMA[sexo];
}
