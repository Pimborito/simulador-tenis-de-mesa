// Delegaciones del Campeonato Argentino: quién viaja por cada afiliada y en qué categorías, y cómo se arman
// los equipos y las parejas (decisiones del 10/12/2026, con los datos del usuario).
// - FeTeMBA: en cada categoría, los primeros de la Carrera de Campeones de la temporada que terminó (4, u 8
//   siendo sede, más el cupo extra por el podio del año anterior) y el resto a elección del cuerpo técnico,
//   que mira el nivel de los que no clasificaron.
// - Las otras afiliadas: sus mejores por rating.
// - Cada jugador juega hasta 2 categorías individuales. Se llena primero el Todo Competidor y después las
//   categorías por edad.
// - Equipo: los 4 primeros de la categoría (el segundo equipo, siendo sede, con los 4 siguientes); cada uno
//   integra un solo equipo. La paleta A es el 1º, salvo que otro tenga una diferencia clara de nivel.
// - Dobles: el 1º con el 2º y, con segundo cupo, el 3º con el 4º. Mixto: el mejor de caballeros con la mejor
//   de damas de la categoría. Cada uno juega una pareja de su sexo y una mixta.
// El Nacional de julio cierra la temporada: las categorías por edad son las de la temporada que terminó.

import { CAMPEONATO_ARGENTINO as CA, AFILIADAS } from '../../data/nacional.js';
import { CATEGORIAS, RAMAS, GRUPOS_CATEGORIAS, categoriasDelGrupo, puedeJugarCategoria } from '../../data/categorias.js';
import { nivelGeneral } from '../jugador.js';
import { crearEntidad as entidad } from './sistemaFatm.js';

/**
 * Categorías del Nacional, en el orden en que se llenan las delegaciones (Todo Competidor primero).
 * clave: la de la Carrera de Campeones ('honor' es el Todo Competidor de caballeros; 'mayores-f', el de damas).
 * @returns {Array<{ clave, base, sexo, nombre, llaveB: boolean }>}
 */
export function categoriasDelNacional() {
  const lista = [
    { clave: 'honor', base: 'tc', sexo: 'm', nombre: 'Todo Competidor' },
    { clave: 'mayores-f', base: 'tc', sexo: 'f', nombre: 'Toda Competidora' },
  ];
  for (const grupo of ['menores', 'maxi']) {
    for (const sexo of GRUPOS_CATEGORIAS[grupo].ramas) {
      for (const base of categoriasDelGrupo(grupo)) {
        lista.push({ clave: `${base}-${sexo}`, base, sexo, nombre: `${CATEGORIAS[base].nombre} ${RAMAS[sexo]}` });
      }
    }
  }
  return lista.map((c) => ({ ...c, llaveB: !CA.sinLlaveB.includes(c.base) }));
}

/** Edad de la temporada que terminó (la del Nacional de julio). */
export function edadParaElNacional(jugador) {
  return jugador.edad - 1;
}

export function puedeJugarEnElNacional(jugador, categoria) {
  if (jugador.sexo !== categoria.sexo) return false;
  return categoria.base === 'tc' || puedeJugarCategoria(categoria.base, edadParaElNacional(jugador));
}

/** Cupo individual de una afiliada en una categoría: base, doble si es sede, más el extra por el podio anterior. */
export function cupoIndividual(categoria, { esSede, extra }) {
  const base = CA.categoriasChicos.includes(categoria.base) ? CA.cupoIndividualChicos : CA.cupoIndividual;
  return base * (esSede ? 2 : 1) + extra;
}

/** Cuántos lugares de FeTeMBA salen de la Carrera en cada categoría: los de siempre, el doble si es sede, más el extra por el podio anterior. */
export const lugaresPorLaCarrera = ({ esSede, extra }) => CA.porCarrera * (esSede ? 2 : 1) + extra;

/**
 * Arma la delegación de una afiliada.
 * @param {object} op
 * @param {string} op.afiliada
 * @param {Array} op.disponibles jugadores que pueden viajar (activos, sanos y, en FeTeMBA, federados)
 * @param {boolean} op.esSede
 * @param {function} op.cupoExtra (clave de categoría) => cupos extra por el podio del año anterior
 * @param {object} [op.ordenCarrera] solo FeTeMBA: clave => ids en el orden final de la Carrera de Campeones
 * @param {object} op.azar
 * @returns {{ afiliada, individual: object, equipos: object, dobles: object, mixtos: object, integrantes: Array }}
 *   individual: clave => jugadores en el orden de la categoría; equipos y dobles: clave => entidades;
 *   mixtos: base => entidades. Entidad: { id, afiliada, jugadores, siembra }
 */
export function armarDelegacion({ afiliada, disponibles, esSede, cupoExtra, ordenCarrera = null, azar }) {
  const categorias = categoriasDelNacional();
  const categoriasDe = new Map(); // id => cuántas categorías individuales juega
  const porId = new Map(disponibles.map((j) => [j.id, j]));
  const individual = {};

  for (const cat of categorias) {
    const libres = (j) => puedeJugarEnElNacional(j, cat) && (categoriasDe.get(j.id) ?? 0) < CA.maximoCategorias;
    const cupo = cupoIndividual(cat, { esSede, extra: cupoExtra(cat.clave) });
    const elegidos = ordenCarrera
      ? eleccionFetemba({ cat, libres, cupo, esSede, extra: cupoExtra(cat.clave), orden: ordenCarrera[cat.clave] ?? [], porId, disponibles, azar })
      : disponibles.filter(libres).map((j) => ({ j, valor: j.elo + azar.normal(0, 30) })).sort((a, b) => b.valor - a.valor).slice(0, cupo).map((x) => x.j);
    for (const j of elegidos) categoriasDe.set(j.id, (categoriasDe.get(j.id) ?? 0) + 1);
    if (elegidos.length) individual[cat.clave] = elegidos;
  }

  const equipos = armarEquipos(afiliada, categorias, individual, esSede);
  const { dobles, mixtos } = armarParejas(afiliada, categorias, individual, esSede);
  const integrantes = new Set(Object.values(individual).flat());
  for (const e of [...Object.values(equipos).flat(), ...Object.values(dobles).flat(), ...Object.values(mixtos).flat()]) {
    for (const j of e.jugadores) integrantes.add(j);
  }
  return { afiliada, individual, equipos, dobles, mixtos, integrantes: [...integrantes] };
}

/**
 * FeTeMBA: los primeros de la Carrera (si no pueden ir, entra el siguiente) y el resto del cupo a elección
 * del cuerpo técnico. Si la Carrera no alcanza para sus lugares, el cuerpo técnico completa.
 */
function eleccionFetemba({ libres, cupo, esSede, extra, orden, porId, disponibles, azar }) {
  const deCarrera = orden.map((id) => porId.get(id)).filter((j) => j && libres(j)).slice(0, lugaresPorLaCarrera({ esSede, extra }));
  const yaEstan = new Set(deCarrera);
  const elegidosPorElCuerpo = disponibles
    .filter((j) => !yaEstan.has(j) && libres(j))
    .map((j) => ({ j, valor: nivelGeneral(j) + azar.normal(0, CA.ruidoEleccion) }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, cupo - deCarrera.length)
    .map((x) => x.j);
  return [...deCarrera, ...elegidosPorElCuerpo];
}

/** Equipos de cada categoría: los 4 primeros que todavía no integran otro equipo. */
function armarEquipos(afiliada, categorias, individual, esSede) {
  const enEquipo = new Set();
  const equipos = {};
  for (const cat of categorias) {
    const lista = individual[cat.clave] ?? [];
    const cantidad = CA.equiposPorAfiliada * (esSede ? 2 : 1);
    for (let n = 0; n < cantidad; n++) {
      const miembros = lista.filter((j) => !enEquipo.has(j)).slice(0, CA.integrantesEquipo);
      if (miembros.length < 2) break;
      miembros.forEach((j) => enEquipo.add(j));
      (equipos[cat.clave] ??= []).push({ ...entidad(`${afiliada}-${cat.clave}-equipo${n + 1}`, afiliada, ordenDelEquipo(miembros)), nombre: `${AFILIADAS[afiliada].sigla}${n ? ` ${n + 1}` : ''}` });
    }
  }
  return equipos;
}

/**
 * Orden del equipo (A, B, …): se respeta el orden de la Carrera, salvo que alguno de los que siguen tenga una
 * diferencia clara de nivel con el que le tocaba; en ese caso va el mejor.
 */
export function ordenDelEquipo(miembros) {
  const resto = [...miembros];
  const orden = [];
  while (resto.length) {
    const candidato = resto[0];
    const mejor = resto.reduce((m, j) => (nivelGeneral(j) > nivelGeneral(m) ? j : m));
    const elegido = nivelGeneral(mejor) - nivelGeneral(candidato) >= CA.diferenciaClaraDeNivel ? mejor : candidato;
    orden.push(elegido);
    resto.splice(resto.indexOf(elegido), 1);
  }
  return orden;
}

/** Parejas de dobles (1º con 2º, 3º con 4º) y mixtas (el mejor con la mejor de la categoría). */
function armarParejas(afiliada, categorias, individual, esSede) {
  const enDobles = new Set();
  const enMixto = new Set();
  const dobles = {};
  const mixtos = {};
  const factor = esSede ? 2 : 1;
  for (const cat of categorias) {
    const libres = (individual[cat.clave] ?? []).filter((j) => !enDobles.has(j));
    for (let n = 0; n < CA.parejasPorAfiliada * factor && libres.length >= 2 * (n + 1); n++) {
      const pareja = libres.slice(2 * n, 2 * n + 2);
      pareja.forEach((j) => enDobles.add(j));
      (dobles[cat.clave] ??= []).push(entidad(`${afiliada}-${cat.clave}-pareja${n + 1}`, afiliada, pareja));
    }
  }
  for (const cat of categorias.filter((c) => c.sexo === 'm')) {
    const damas = categorias.find((c) => c.sexo === 'f' && c.base === cat.base);
    if (!damas) continue;
    const caballeros = (individual[cat.clave] ?? []).filter((j) => !enMixto.has(j));
    const ellas = (individual[damas.clave] ?? []).filter((j) => !enMixto.has(j));
    for (let n = 0; n < CA.parejasMixtasPorAfiliada * factor && n < Math.min(caballeros.length, ellas.length); n++) {
      const pareja = [caballeros[n], ellas[n]];
      pareja.forEach((j) => enMixto.add(j));
      (mixtos[cat.base] ??= []).push(entidad(`${afiliada}-${cat.base}-mixto${n + 1}`, afiliada, pareja));
    }
  }
  return { dobles, mixtos };
}
