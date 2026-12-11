// Liga de Equipos: quién puede jugar cada categoría y cómo arma cada club sus equipos (lista de buena fe).
// Cada club arma sus equipos de arriba hacia abajo: su mejor jugador libre define la categoría del equipo y
// se completa con los que le siguen en nivel (que suelen ser de las categorías de abajo).
// Después se reparten los préstamos (2da a 8va). En el juego cada jugador está en un solo equipo.

import { DIVISIONES } from '../../data/ranking.js';
import {
  CATEGORIAS_LIGA, SISTEMA_DE_CATEGORIA, TAMANIO_HABITUAL, EQUIPOS_POR_CLUB_Y_CATEGORIA,
  CATEGORIAS_CON_PRESTAMO, PRESTAMOS_POR_EQUIPO, DIFERENCIA_MAXIMA_TMT, CATEGORIAS_PARA_COMPLETAR, CATEGORIAS_DEL_NUCLEO, GANAS_DE_JUGAR_LIGA, FACTOR_CHICOS_LIGA,
} from '../../data/liga.js';
import { LISTA_BUENA_FE } from '../../data/series.js';
import { divisionTmt, juegaFederacion } from '../tmt.js';
import { nivelGeneral, estaEnElPais } from '../jugador.js';

/**
 * Categoría más baja que puede jugar un jugador (índice en CATEGORIAS_LIGA; puede jugar esa y todas las de
 * arriba). Es su división del ranking; con más de 2 categorías de diferencia con el TMT, sube hasta quedar
 * a 2 de la del TMT.
 */
export function categoriaMasBaja(jugador) {
  const federacion = DIVISIONES.indexOf(jugador.federacion.division);
  const tmt = divisionTmt(jugador.tmt?.rating);
  if (!tmt) return federacion;
  return Math.min(federacion, DIVISIONES.indexOf(tmt) + DIFERENCIA_MAXIMA_TMT);
}

export function puedeJugarCategoria(jugador, categoria) {
  return CATEGORIAS_LIGA.indexOf(categoria) <= categoriaMasBaja(jugador);
}

/** Fuerza del equipo para sembrar: la suma de los 2 mejores puntajes del ranking publicado. */
export function fuerzaDeEquipo(jugadores) {
  const puntos = jugadores.map((j) => j.federacion.puntosPublicados).sort((a, b) => b - a);
  return (puntos[0] ?? 0) + (puntos[1] ?? 0);
}

/**
 * Lista de buena fe del semestre: los equipos de todos los clubes.
 * @param {object} op
 * @param {Array} op.jugadores del mundo
 * @param {Array} op.clubes
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario] entra si su club lo convoca y no dijo que no
 * @param {object} [op.inscripcionUsuario] { juega: false } si el usuario no quiere jugar la Liga
 * @returns {Object<string, Array>} por categoría, equipos { id, clubId, nombre, categoria, jugadorIds, prestadoId, fuerza }
 */
export function armarEquiposDelSemestre({ jugadores, clubes, azar, jugadorUsuario = null, inscripcionUsuario = null }) {
  const anotados = jugadores.filter((j) => j !== jugadorUsuario && quiereJugar(j, azar));
  if (jugadorUsuario && inscripcionUsuario?.juega !== false && puedeEntrar(jugadorUsuario)) anotados.push(jugadorUsuario);

  const porCategoria = Object.fromEntries(CATEGORIAS_LIGA.map((c) => [c, []]));
  const sinEquipo = [];
  for (const club of clubes) {
    if (club.liga === false) continue;
    const delClub = anotados.filter((j) => j.clubId === club.id);
    const { equipos, sobrantes } = equiposDelClub(club, delClub, azar);
    for (const e of equipos) porCategoria[e.categoria].push(e);
    sinEquipo.push(...sobrantes);
  }
  repartirPrestamos(porCategoria, sinEquipo);

  const porId = new Map(anotados.map((j) => [j.id, j]));
  for (const equipos of Object.values(porCategoria)) {
    for (const e of equipos) e.fuerza = fuerzaDeEquipo(e.jugadorIds.map((id) => porId.get(id)));
  }
  return porCategoria;
}

function puedeEntrar(j) {
  return !j.retirado && juegaFederacion(j) && estaEnElPais(j) && !(j.estado.lesion?.semanasRestantes > 4);
}

function quiereJugar(j, azar) {
  if (!puedeEntrar(j) || !j.clubId) return false;
  let ganas = GANAS_DE_JUGAR_LIGA[j.dedicacion] ?? GANAS_DE_JUGAR_LIGA[3];
  if (j.edad <= FACTOR_CHICOS_LIGA.hastaEdad) ganas *= FACTOR_CHICOS_LIGA.factor;
  return azar.chance(ganas);
}

/**
 * Equipos de un club, de los más fuertes a los más débiles: el mejor jugador que queda define la categoría
 * del equipo (la más baja que puede jugar) y se completa con los que le siguen en nivel, de esa categoría
 * o de hasta 2 más abajo, hasta el tamaño habitual. Así cada equipo tiene su núcleo y suma jugadores de
 * divisiones más bajas, como en la lista real. Si un club ya tiene 2 equipos en esa categoría, el equipo sube
 * a la primera de arriba con lugar. Un equipo necesita un núcleo de jugadores cerca de su categoría (de ella o
 * de la de abajo) para la cantidad mínima; el que no llega a armarlo queda libre para un préstamo (o no juega).
 */
function equiposDelClub(club, anotados, azar) {
  const quedan = [...anotados].sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
  const equipos = [];
  const sobrantes = [];
  const porCategoria = new Map();
  while (quedan.length) {
    let indice = categoriaMasBaja(quedan[0]);
    while (indice >= 0 && (porCategoria.get(indice) ?? 0) >= EQUIPOS_POR_CLUB_Y_CATEGORIA) indice--;
    if (indice < 0) {
      sobrantes.push(quedan.shift());
      continue;
    }
    const categoria = CATEGORIAS_LIGA[indice];
    const { minimo, maximo } = LISTA_BUENA_FE[SISTEMA_DE_CATEGORIA[categoria]];
    const tamanio = Math.min(TAMANIO_HABITUAL[categoria], maximo);
    const integrantes = quedan.filter((j) => categoriaMasBaja(j) <= indice + CATEGORIAS_PARA_COMPLETAR).slice(0, tamanio);
    const nucleo = integrantes.filter((j) => categoriaMasBaja(j) <= indice + CATEGORIAS_DEL_NUCLEO).length;
    if (integrantes.length < minimo || nucleo < minimo) {
      sobrantes.push(quedan.shift());
      continue;
    }
    for (const j of integrantes) quedan.splice(quedan.indexOf(j), 1);
    porCategoria.set(indice, (porCategoria.get(indice) ?? 0) + 1);
    equipos.push({ id: azar.nuevoId('eq'), clubId: club.id, nombre: club.nombre, categoria, jugadorIds: integrantes.map((j) => j.id), prestadoId: null });
  }
  // Con dos equipos en la misma categoría se llaman A y B.
  for (const categoria of CATEGORIAS_LIGA) {
    const mismos = equipos.filter((e) => e.categoria === categoria);
    if (mismos.length > 1) mismos.forEach((e, k) => { e.nombre = `${club.nombre} ${'AB'[k]}`; });
  }
  return { equipos, sobrantes };
}

/**
 * Préstamos (2da a 8va): un jugador sin equipo va a un equipo de otro club de una categoría que pueda jugar,
 * si su club no tiene equipo en esa categoría y al equipo le falta gente (1 por equipo).
 */
function repartirPrestamos(porCategoria, sinEquipo) {
  const ordenados = [...sinEquipo].sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
  for (const j of ordenados) {
    const desde = categoriaMasBaja(j);
    for (let i = desde; i >= 0; i--) {
      const categoria = CATEGORIAS_LIGA[i];
      if (!CATEGORIAS_CON_PRESTAMO.includes(categoria)) break;
      const equipos = porCategoria[categoria];
      if (equipos.some((e) => e.clubId === j.clubId)) continue;
      const habitual = TAMANIO_HABITUAL[categoria];
      const destino = equipos
        .filter((e) => !e.prestadoId && e.jugadorIds.length < habitual && PRESTAMOS_POR_EQUIPO > 0)
        .sort((a, b) => a.jugadorIds.length - b.jugadorIds.length)[0];
      if (!destino) continue;
      destino.jugadorIds.push(j.id);
      destino.prestadoId = j.id;
      break;
    }
  }
}

/**
 * Cambios en la lista al terminar una etapa (hasta 2 por equipo): salen los que no van a poder jugar
 * (retirados o con lesión larga) y entran jugadores del club sin equipo que puedan jugar la categoría.
 * @param {Array} equipos todos los de la Liga
 * @param {Map} porId id → jugador
 * @param {Array} disponibles jugadores del mundo que podrían entrar
 */
export function cambiosEnLaLista(equipos, porId, disponibles, maximoCambios = 2) {
  const enLista = new Set(equipos.flatMap((e) => e.jugadorIds));
  for (const equipo of equipos) {
    const salen = equipo.jugadorIds.filter((id) => {
      const j = porId.get(id);
      return !j || j.retirado || j.estado.lesion?.semanasRestantes > 3;
    }).slice(0, maximoCambios);
    for (const id of salen) {
      const entra = disponibles.find((j) => !enLista.has(j.id) && j.clubId === equipo.clubId && puedeEntrar(j) && j.esNpc !== false && puedeJugarCategoria(j, equipo.categoria));
      equipo.jugadorIds = equipo.jugadorIds.filter((x) => x !== id);
      if (equipo.prestadoId === id) equipo.prestadoId = null;
      if (entra) {
        equipo.jugadorIds.push(entra.id);
        enLista.add(entra.id);
        porId.set(entra.id, entra);
      }
    }
  }
}
