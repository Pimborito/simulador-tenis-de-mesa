// Fecha del circuito local (federación de Buenos Aires):
// - Todo Competidor mixto por divisiones (Honor a 8va). Cada uno juega su división y, si quiere,
//   también la inmediata superior, pero nunca la superior sola.
// - Torneos por edad separados en Damas y Caballeros, sembrados con el mismo ranking.
// Todas las competencias oficiales suman al ranking, cada una con su coeficiente.
// Al terminar se actualizan inactivos y se publica el ranking (posiciones y divisiones).
// (decisiones del 10/12/2026 en el registro del proyecto)

import { jugarTorneo, categoriaDeEdad, CATEGORIAS } from './torneos.js';
import { registrarFecha, recalcularRanking, divisionSuperior, mejorResultado } from './federacion.js';
import { DIVISIONES, NOMBRES_DIVISION } from '../data/ranking.js';
import { nivelGeneral } from './jugador.js';

const MAXIMO_POR_CUADRO = 48;

/**
 * Decisión de un jugador del mundo para una fecha: si va, si juega su categoría de edad,
 * su división y la superior. Más dedicación y mejor estado, más ganas de jugar más cuadros.
 */
function inscripcionNpc(j, azar) {
  if (!azar.chance(0.3 + (j.dedicacion ?? 3) * 0.12)) return null;
  const fresco = j.estado.energia > 55 && j.estado.cansancio < 50;
  const categoria = categoriaDeEdad(j.edad);
  return {
    edad: categoria !== 'mayores' || azar.chance(0.3), // los mayores priorizan el Todo Competidor
    division: true,
    superior: Boolean(divisionSuperior(j.federacion.division)) && fresco && azar.chance(0.15 + (j.dedicacion ?? 3) * 0.06),
  };
}

/**
 * Juega una fecha completa.
 * @param {object} op
 * @param {Array} op.jugadores jugadores del mundo (activos y no lesionados se pueden anotar)
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { edad, division, superior } elegido por el usuario
 * @param {string} op.nombreFecha
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @returns {{ torneos: Array, cortes: Array }}
 */
export function jugarFecha({ jugadores, azar, jugadorUsuario = null, inscripcionUsuario = null, nombreFecha, jugarPartidoDe }) {
  const inscripciones = new Map();
  for (const j of jugadores) {
    if (j.retirado || j.estado.lesion || !j.esNpc) continue;
    const ins = inscripcionNpc(j, azar);
    if (ins) inscripciones.set(j, ins);
  }
  if (jugadorUsuario && inscripcionUsuario && !jugadorUsuario.estado.lesion) inscripciones.set(jugadorUsuario, inscripcionUsuario);

  const torneos = [];
  const resultadosPorJugador = new Map();
  const jugar = (participantes, nombre, competencia, divisionIndice = null) => {
    if (participantes.length < 4) return;
    const t = jugarTorneo({ participantes: participantes.slice(0, MAXIMO_POR_CUADRO), azar, nombre: `${nombreFecha} - ${nombre}`, competencia, jugarPartidoDe });
    for (const p of t.posiciones) {
      if (!resultadosPorJugador.has(p.id)) resultadosPorJugador.set(p.id, []);
      resultadosPorJugador.get(p.id).push({ divisionIndice, orden: p.orden });
    }
    torneos.push(t);
  };

  // Todo Competidor por divisiones.
  for (const division of DIVISIONES) {
    const propios = [...inscripciones].filter(([j, ins]) => ins.division && j.federacion.division === division).map(([j]) => j);
    const desdeAbajo = [...inscripciones].filter(([j, ins]) => ins.division && ins.superior && divisionSuperior(j.federacion.division) === division).map(([j]) => j);
    jugar([...propios, ...desdeAbajo], `Todo Competidor ${NOMBRES_DIVISION[division]}`, 'todoCompetidor', DIVISIONES.indexOf(division));
  }

  // Categorías por edad, separadas en Damas y Caballeros.
  for (const categoria of Object.keys(CATEGORIAS)) {
    for (const [sexo, rama] of [['f', 'Damas'], ['m', 'Caballeros']]) {
      const participantes = [...inscripciones].filter(([j, ins]) => ins.edad && j.sexo === sexo && categoriaDeEdad(j.edad) === categoria).map(([j]) => j);
      jugar(participantes, `${CATEGORIAS[categoria].nombre} ${rama}`, competenciaDeEdad(categoria, sexo));
    }
  }

  const conFicha = jugadorUsuario ? [...jugadores, jugadorUsuario] : jugadores;
  const jugaron = new Map([...resultadosPorJugador].map(([id, resultados]) => [id, mejorResultado(resultados)]));
  registrarFecha(conFicha, jugaron);
  const { cortes } = recalcularRanking(conFicha);
  return { torneos, cortes };
}

/**
 * Coeficiente de un torneo por edad: las categorías de menores usan el de Menores; Damas mayores y Maxis,
 * el de Damas y Maxis. Mayores Caballeros se revisa al armar el calendario real de Súper Series.
 */
function competenciaDeEdad(categoria, sexo) {
  if (categoria.startsWith('sub')) return 'menores';
  if (categoria === 'maxi' || sexo === 'f') return 'damasMaxis';
  return 'todoCompetidor';
}

/** Puntaje inicial para jugadores que ya compiten al crear el mundo (proporcional a su nivel). */
export function puntajeInicial(jugador, azar) {
  if (jugador.edad < 10) return 0;
  return Math.max(0, Math.round((nivelGeneral(jugador) - 20) * 14 + azar.normal(0, 40)));
}
