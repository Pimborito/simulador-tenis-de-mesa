// Quiénes juegan por equipos esta semana: las listas de la Liga y de la Copa, y las series con dobles en las que puede estar un jugador (para pedirle el
// dobles al capitán). Solo mira el estado: no gasta azar ni cambia nada.

import { TIPOS_EVENTO } from '../../data/calendario.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { eventosDeLaSemana } from '../mundo.js';
import { estaEnElPais } from '../jugador.js';
import { estaConcentrado } from '../internacional/mirandela.js';
import { juegaFederacion } from '../tmt.js';
import { torneosContinentalesDeLaSemana } from '../internacional/continental.js';
import { seleccionDe } from '../internacional/seleccion.js';
import { serieDeSuEquipo } from '../internacional/ligasEuropa.js';
import { semestreDe } from './fixture.js';
import { tieneDobles } from './sistemas.js';

/** Ids de los que están en la lista de buena fe de algún equipo de la Liga este semestre, o null si todavía no se armaron. */
export function listaDeLaLiga(mundo) {
  if (mundo.liga.semestre !== `${mundo.anio}-${semestreDe(mundo.semana)}`) return null;
  return new Set(Object.values(mundo.liga.categorias).flatMap((c) => c.equipos.flatMap((e) => e.jugadorIds)));
}

/** Ids de los clubes inscriptos en la Copa de este año, o null si no hay lista (no empezó o ya terminó). */
export function clubesDeLaCopa(mundo) {
  if (mundo.copa.anio !== mundo.anio || mundo.copa.etapa === 'terminada') return null;
  return new Set(mundo.copa.equipos.map((e) => e.clubId));
}

/** Si un jugador puede jugar con su equipo la fecha de la Liga o de la Copa de esta semana; si las listas todavía no se armaron, cuenta como posible. */
const EN_LISTA = {
  ligaEquipos: (mundo, jugador) => listaDeLaLiga(mundo)?.has(jugador.id) ?? true,
  copaClubes: (mundo, jugador) => clubesDeLaCopa(mundo)?.has(jugador.clubId) ?? mundo.copa.etapa !== 'terminada',
};

/** Los nombres de las competencias por equipos en las que puede jugar este fin de semana: quien las juega se pierde los torneos abiertos (v0.94.0). */
export function equiposDelFinDeSemana(mundo, jugador) {
  if (estaConcentrado(mundo, jugador)) return [];
  return eventosDeLaSemana(mundo).filter((e) => !e.entreSemana && EN_LISTA[e.tipo]?.(mundo, jugador)).map((e) => TIPOS_EVENTO[e.tipo].nombre);
}

/** Las competencias que puede jugar esta semana con su equipo, también entre semana: la Liga y la Copa o, si vive allá, la liga de Europa. */
export function equiposDeLaSemana(mundo, jugador) {
  const suEquipo = jugador.residencia?.equipoId;
  const enEuropa = suEquipo && serieDeSuEquipo(mundo, suEquipo);
  const deAca = estaEnElPais(jugador) && !estaConcentrado(mundo, jugador) && juegaFederacion(jugador) ? eventosDeLaSemana(mundo).filter((e) => EN_LISTA[e.tipo]?.(mundo, jugador)).map((e) => TIPOS_EVENTO[e.tipo].nombre) : [];
  return enEuropa ? [...deAca, enEuropa.nombre] : deAca;
}

/**
 * Las competencias de la semana en las que un jugador puede estar en una serie con dobles: [{ clave, nombre, conDelegacion }]. Que figure no asegura que juegue
 * (el capitán arma el equipo ese día); si las listas todavía no se armaron, cuenta como posible. `conDelegacion`: hay que viajar, no es una fecha de su equipo.
 */
export function seriesConDoblesDeLaSemana(mundo, jugador) {
  const series = [];
  const enElPais = estaEnElPais(jugador) && !estaConcentrado(mundo, jugador);
  for (const { tipo } of eventosDeLaSemana(mundo)) {
    const conDelegacion = tipo === 'campeonatoArgentino';
    const puede = (conDelegacion && !estaConcentrado(mundo, jugador)) || (enElPais && EN_LISTA[tipo]?.(mundo, jugador));
    if (puede && juegaFederacion(jugador)) series.push({ clave: tipo, nombre: TIPOS_EVENTO[tipo].nombre, conDelegacion });
  }
  for (const clave of torneosContinentalesDeLaSemana(mundo.anio, mundo.semana)) {
    const { nombre, pruebas, categorias } = TORNEOS_CONTINENTALES[clave];
    const convocado = categorias.some((c) => { const s = seleccionDe(mundo, mundo.anio, c, jugador.sexo); return s?.titulares.includes(jugador.id) || s?.suplentes.includes(jugador.id); });
    if (pruebas.includes('equipos') && convocado) series.push({ clave, nombre, conDelegacion: true });
  }
  const enEuropa = jugador.residencia?.equipoId && serieDeSuEquipo(mundo, jugador.residencia.equipoId);
  if (enEuropa && tieneDobles(enEuropa.sistema)) series.push({ clave: 'ligaEuropa', nombre: enEuropa.nombre, conDelegacion: false });
  return series;
}
