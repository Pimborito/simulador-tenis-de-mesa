// Mundo vivo: clubes con profes, unos 300 jugadores que entrenan, crecen, compiten y se retiran.
// (diseño aprobado el 10/12/2026: Diseño del juego > Motor > Mundo vivo; Clubes, profes y geografía)

import { CLUBES, ESPECIALIDADES_PROFE, CARACTERES_PROFE } from '../data/clubes.js';
import { NOMBRES, APELLIDOS } from '../data/nombres.js';
import { crearJugador, nivelGeneral } from './jugador.js';
import { crearPerfilTactico } from './partido/ia.js';
import { simularSemana, plantillaTipica } from './semana.js';
import { jugarTorneo, categoriaDeEdad, CATEGORIAS } from './torneos.js';
import { limitar, nuevoId, obtenerContadorIds } from './util.js';

const SEMANAS_POR_ANIO = 52;
const CADA_CUANTO_TORNEO = 4; // semanas entre fechas del circuito

/** Crea el mundo inicial. */
export function crearMundo({ azar, cantidadJugadores = 300, anioInicial = 2027 }) {
  const clubes = CLUBES.map((c) => ({ ...c, profes: crearProfes(c, azar), reputacion: c.nivel }));
  const mundo = { anio: anioInicial, semana: 1, clubes, jugadores: [], torneosJugados: [], contadorIds: 0 };

  for (let i = 0; i < cantidadJugadores; i++) {
    const edad = azar.elegirPonderado({ 9: 2, 11: 3, 13: 4, 15: 4, 17: 4, 20: 3, 25: 3, 30: 3, 38: 2, 45: 2 });
    agregarJugadorNuevo(mundo, azar, Number(edad) + azar.entero(0, 1));
  }
  mundo.contadorIds = obtenerContadorIds();
  return mundo;
}

function crearProfes(club, azar) {
  const cantidad = club.mesas >= 7 ? 2 : 1;
  return Array.from({ length: cantidad }, () => ({
    id: nuevoId('p'),
    nombre: `${azar.elegir(NOMBRES[azar.chance(0.7) ? 'm' : 'f'])} ${azar.elegir(APELLIDOS)}`,
    edad: azar.entero(28, 62),
    nivel: Math.round(limitar(club.nivel + azar.normal(0, 10), 20, 95)),
    especialidad: azar.elegir(Object.keys(ESPECIALIDADES_PROFE)),
    caracter: azar.elegir(Object.keys(CARACTERES_PROFE)),
    estiloQueForma: azar.elegirPonderado({ atacante: 5, allround: 3, defensor: 1 }),
    cupo: club.mesas * 4,
  }));
}

/** Agrega un jugador generado al mundo, en un club elegido (más chances en clubes grandes). */
export function agregarJugadorNuevo(mundo, azar, edad) {
  const club = mundo.clubes[Number(azar.elegirPonderado(Object.fromEntries(mundo.clubes.map((c, i) => [i, c.mesas]))))];
  const j = crearJugador({ azar, edad, clubId: club.id, zona: club.zona });
  j.perfilTactico = crearPerfilTactico(j, azar);
  j.dedicacion = Number(azar.elegirPonderado({ 2: 3, 3: 4, 4: 3, 5: 1 }));
  j.esNpc = true;
  mundo.jugadores.push(j);
  return j;
}

export function clubDe(mundo, jugador) {
  return mundo.clubes.find((c) => c.id === jugador.clubId) ?? null;
}

/** Nivel medio del grupo de un club (sirve de sparring). */
export function nivelGrupoClub(mundo, clubId) {
  const del = mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado);
  if (!del.length) return 30;
  return del.reduce((s, j) => s + nivelGeneral(j), 0) / del.length;
}

/**
 * Avanza el mundo una semana: entrenan todos los jugadores del mundo (no el del usuario, que usa su plantilla),
 * fechas del circuito cada 4 semanas, cumpleaños, retiros y jugadores nuevos.
 * @param {object} [op.jugadorUsuario] si está, participa de los torneos de su categoría
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @returns {{ torneos: Array }}
 */
export function avanzarSemanaMundo(mundo, azar, { jugadorUsuario = null, jugarPartidoDe } = {}) {
  const sparringPorClub = new Map(mundo.clubes.map((c) => [c.id, nivelGrupoClub(mundo, c.id)]));

  for (const j of mundo.jugadores) {
    if (j.retirado || !j.esNpc) continue;
    if (!j.plantilla || mundo.semana % 6 === 1) {
      j.plantilla = plantillaTipica({ edad: j.edad, dedicacion: j.dedicacion, estilo: j.estilo, hobby: j.hobbyFavorito, azar });
    }
    const club = clubDe(mundo, j);
    simularSemana(j, j.plantilla, { azar, club, profe: club ? azar.elegir(club.profes) : null, nivelSparring: sparringPorClub.get(j.clubId) });
  }

  const torneos = [];
  if (mundo.semana % CADA_CUANTO_TORNEO === 0) {
    torneos.push(...jugarFechaCircuito(mundo, azar, { jugadorUsuario, jugarPartidoDe }));
  }

  mundo.semana += 1;
  if (mundo.semana > SEMANAS_POR_ANIO) cerrarAnio(mundo, azar, jugadorUsuario);
  mundo.contadorIds = obtenerContadorIds();
  return { torneos };
}

/** Una fecha del circuito: un torneo por categoría con los jugadores disponibles. */
function jugarFechaCircuito(mundo, azar, { jugadorUsuario, jugarPartidoDe }) {
  const resultados = [];
  const activos = mundo.jugadores.filter((j) => !j.retirado && !j.estado.lesion);
  if (jugadorUsuario && !jugadorUsuario.retirado && !jugadorUsuario.estado.lesion) activos.push(jugadorUsuario);
  const numeroFecha = Math.floor(mundo.semana / CADA_CUANTO_TORNEO);

  for (const categoria of Object.keys(CATEGORIAS)) {
    for (const [sexo, rama] of [['m', 'Caballeros'], ['f', 'Damas']]) {
      // No todos van a todas las fechas: más dedicación, más chance de anotarse.
      const inscriptos = activos.filter((j) => j.sexo === sexo && categoriaDeEdad(j.edad) === categoria && (j === jugadorUsuario || azar.chance(0.35 + (j.dedicacion ?? 3) * 0.1)));
      if (inscriptos.length < 4) continue;
      const torneo = jugarTorneo({
        participantes: inscriptos.slice(0, 48),
        azar,
        nombre: `Fecha ${numeroFecha} ${mundo.anio} - ${CATEGORIAS[categoria].nombre} ${rama}`,
        jugarPartidoDe,
      });
      mundo.torneosJugados.push({ nombre: torneo.nombre, campeonId: torneo.campeonId, anio: mundo.anio, semana: mundo.semana });
      resultados.push(torneo);
    }
  }
  // Se guarda solo el historial reciente para que la partida no crezca sin límite.
  if (mundo.torneosJugados.length > 400) mundo.torneosJugados.splice(0, mundo.torneosJugados.length - 400);
  return resultados;
}

/** Fin de año: cumpleaños, retiros, jugadores nuevos y profes que envejecen. */
function cerrarAnio(mundo, azar, jugadorUsuario) {
  mundo.semana = 1;
  mundo.anio += 1;
  for (const j of mundo.jugadores) {
    if (j.retirado) continue;
    j.edad += 1;
    if (!j.esNpc) continue;
    if (azar.chance(probabilidadRetiro(j))) j.retirado = true;
  }
  if (jugadorUsuario) jugadorUsuario.edad += 1;

  // Reposición: entran chicos nuevos para mantener la población.
  const activos = mundo.jugadores.filter((j) => !j.retirado).length;
  const objetivo = 300;
  for (let i = activos; i < objetivo; i++) agregarJugadorNuevo(mundo, azar, azar.entero(8, 11));

  // Los retirados viejos se quitan para que la partida no crezca sin límite (se conserva un resumen).
  mundo.jugadores = mundo.jugadores.filter((j) => !j.retirado || mundo.anio - (j.anioRetiro ?? mundo.anio) < 3);
  for (const j of mundo.jugadores) if (j.retirado && !j.anioRetiro) j.anioRetiro = mundo.anio;

  for (const club of mundo.clubes) {
    for (const profe of club.profes) {
      profe.edad += 1;
      if (profe.edad > 68 && azar.chance(0.3)) Object.assign(profe, crearProfes(club, azar)[0]);
    }
  }
}

function probabilidadRetiro(j) {
  const nivel = nivelGeneral(j);
  let p = 0.02;
  if (j.edad >= 17 && j.edad <= 24) p += 0.06 - nivel / 2000; // muchos dejan al terminar la escuela
  if (j.edad > 32) p += (j.edad - 32) * 0.015;
  if (j.estado.estres > 70) p += 0.05;
  return limitar(p, 0, 0.6);
}

export { SEMANAS_POR_ANIO };
