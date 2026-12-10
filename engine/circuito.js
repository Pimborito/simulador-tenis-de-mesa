// Fechas del circuito local (federación de Buenos Aires). Hay dos tipos de Súper Serie (data/calendario.js):
// - Todo Competidor: mixto, por divisiones (Honor a 8va). Cada uno juega su división y, si quiere,
//   también la inmediata superior, pero nunca la superior sola.
// - Por edades: Menores (Sub-11 a Sub-19), Damas mayores y Maxis, separadas en Damas y Caballeros;
//   se mezclan los niveles y se siembra con el ranking.
// Todas las competencias oficiales suman al ranking, cada una con su coeficiente.
// Al terminar se actualizan inactivos y se publica el ranking (posiciones y divisiones).
// (decisiones del 10/12/2026 en el registro del proyecto)

import { jugarTorneo, categoriaDeEdad, CATEGORIAS } from './torneos.js';
import { registrarFecha, recalcularRanking, divisionSuperior, mejorResultado } from './federacion.js';
import { DIVISIONES, NOMBRES_DIVISION } from '../data/ranking.js';
import { TIPOS_FECHA } from '../data/calendario.js';
import { limitar } from './util.js';

const MAXIMO_POR_CUADRO = 48;
const RAMAS = { f: 'Damas', m: 'Caballeros' };

/**
 * Categorías que se juegan en una fecha por edades: todas las de menores y Maxis en las dos ramas,
 * y Mayores solo en Damas (los mayores de Caballeros juegan el Todo Competidor).
 */
export function categoriaEnFechaEdades(edad, sexo) {
  const categoria = categoriaDeEdad(edad);
  if (categoria === 'mayores' && sexo === 'm') return null;
  return categoria;
}

/** Coeficiente de un torneo por edad: Menores en las categorías sub; Damas y Maxis en el resto. */
function competenciaDeEdad(categoria) {
  return categoria.startsWith('sub') ? 'menores' : 'damasMaxis';
}

/** Si una fecha tenía una categoría para el jugador (para contar fechas sin jugar). */
export function podiaJugarFecha(tipo, jugador) {
  return tipo === 'todoCompetidor' || categoriaEnFechaEdades(jugador.edad, jugador.sexo) !== null;
}

/**
 * Inscripción de un jugador del mundo. Cada uno tiene su frecuencia de torneos (algunos van a casi todo,
 * otros a pocas fechas). Los más chicos van menos al Todo Competidor; Damas y Maxis, algo menos a las de edades.
 * Más dedicación y mejor estado, más ganas de sumar la división superior.
 */
function inscripcionNpc(j, tipo, azar) {
  const frecuencia = j.frecuenciaTorneos ?? 0.6;
  if (tipo === 'todoCompetidor') {
    const ganas = j.edad < 13 ? frecuencia * 0.5 : frecuencia;
    if (!azar.chance(ganas)) return null;
    const fresco = j.estado.energia > 55 && j.estado.cansancio < 50;
    const superior = Boolean(divisionSuperior(j.federacion.division)) && fresco && azar.chance(0.15 + (j.dedicacion ?? 3) * 0.06);
    return { division: true, superior };
  }
  const categoria = categoriaEnFechaEdades(j.edad, j.sexo);
  if (!categoria) return null;
  const ganas = categoria.startsWith('sub') ? frecuencia : frecuencia * 0.7;
  return azar.chance(ganas) ? { edad: true } : null;
}

/** Frecuencia de torneos de un jugador nuevo del mundo según su dedicación (0,1 a 0,97). */
export function frecuenciaTorneosInicial(dedicacion, azar) {
  const base = { 2: 0.35, 3: 0.55, 4: 0.75, 5: 0.9 }[dedicacion] ?? 0.55;
  return limitar(base + azar.normal(0, 0.12), 0.1, 0.97);
}

/**
 * Juega una fecha completa.
 * @param {object} op
 * @param {'todoCompetidor'|'edades'} op.tipo
 * @param {Array} op.jugadores jugadores del mundo (activos y no lesionados se pueden anotar)
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] Todo Competidor: { division, superior }; edades: { edad }
 * @param {string} op.nombreFecha
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @returns {{ torneos: Array, cortes: Array }} cada torneo trae claveCarrera si suma a la Carrera de Campeones
 */
export function jugarFecha({ tipo, jugadores, azar, jugadorUsuario = null, inscripcionUsuario = null, nombreFecha, jugarPartidoDe }) {
  if (!TIPOS_FECHA[tipo]) throw new Error(`Tipo de fecha desconocido: ${tipo}`);
  const inscripciones = new Map();
  for (const j of jugadores) {
    if (j.retirado || j.estado.lesion || !j.esNpc) continue;
    const ins = inscripcionNpc(j, tipo, azar);
    if (ins) inscripciones.set(j, ins);
  }
  if (jugadorUsuario && inscripcionUsuario && !jugadorUsuario.estado.lesion) inscripciones.set(jugadorUsuario, inscripcionUsuario);

  const torneos = [];
  const resultadosPorJugador = new Map();
  const jugar = (participantes, nombre, { competencia, divisionIndice = null, claveCarrera = null }) => {
    if (participantes.length < 4) return;
    const t = jugarTorneo({ participantes: participantes.slice(0, MAXIMO_POR_CUADRO), azar, nombre: `${nombreFecha} - ${nombre}`, competencia, jugarPartidoDe });
    t.claveCarrera = claveCarrera;
    for (const p of t.posiciones) {
      if (!resultadosPorJugador.has(p.id)) resultadosPorJugador.set(p.id, []);
      resultadosPorJugador.get(p.id).push({ divisionIndice, orden: p.orden });
    }
    torneos.push(t);
  };

  if (tipo === 'todoCompetidor') {
    for (const division of DIVISIONES) {
      const propios = [...inscripciones].filter(([j, ins]) => ins.division && j.federacion.division === division).map(([j]) => j);
      const desdeAbajo = [...inscripciones].filter(([j, ins]) => ins.division && ins.superior && divisionSuperior(j.federacion.division) === division).map(([j]) => j);
      jugar([...propios, ...desdeAbajo], `Todo Competidor ${NOMBRES_DIVISION[division]}`, {
        competencia: 'todoCompetidor',
        divisionIndice: DIVISIONES.indexOf(division),
        claveCarrera: division === 'honor' ? 'honor' : null,
      });
    }
  } else {
    for (const categoria of Object.keys(CATEGORIAS)) {
      for (const sexo of Object.keys(RAMAS)) {
        const participantes = [...inscripciones]
          .filter(([j, ins]) => ins.edad && j.sexo === sexo && categoriaEnFechaEdades(j.edad, j.sexo) === categoria)
          .map(([j]) => j);
        jugar(participantes, `${CATEGORIAS[categoria].nombre} ${RAMAS[sexo]}`, {
          competencia: competenciaDeEdad(categoria),
          claveCarrera: `${categoria}-${sexo}`,
        });
      }
    }
  }

  const conFicha = jugadorUsuario ? [...jugadores, jugadorUsuario] : jugadores;
  const jugaron = new Map([...resultadosPorJugador].map(([id, resultados]) => [id, mejorResultado(resultados)]));
  registrarFecha(conFicha, jugaron, (j) => podiaJugarFecha(tipo, j));
  const { cortes } = recalcularRanking(conFicha);
  return { torneos, cortes };
}
