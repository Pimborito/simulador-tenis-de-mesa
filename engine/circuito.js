// Súper Series de la federación (data/calendario.js), en tres tipos de fecha:
// - Todo Competidor: mixto, por divisiones (Honor a 8va). Cada uno juega su división y, si quiere,
//   también la inmediata superior, pero nunca la superior sola. Ese día se juega también Damas mayores.
// - Menores: Sub-11 a Sub-19, en Damas y Caballeros, con niveles mezclados.
// - Maxi: categorías Maxi en Damas y Caballeros.
// Todas las competencias oficiales suman al ranking, cada una con su coeficiente.
// Solo el Todo Competidor define quién está activo. Al terminar se publica el ranking.
// (decisiones del 10/12/2026 en el registro del proyecto)

import { jugarTorneo, categoriaDeEdad, CATEGORIAS } from './torneos.js';
import { registrarFecha, recalcularRanking, divisionSuperior, mejorResultado } from './federacion.js';
import { DIVISIONES, NOMBRES_DIVISION } from '../data/ranking.js';
import { limitar } from './util.js';

const MAXIMO_POR_CUADRO = 48;
const RAMAS = { f: 'Damas', m: 'Caballeros' };

// Categorías por edad de cada tipo de fecha (la lista real de categorías está pendiente).
const CATEGORIAS_DE_FECHA = {
  superSerieTC: (categoria, sexo) => categoria === 'mayores' && sexo === 'f',
  superSerieMenores: (categoria) => categoria.startsWith('sub'),
  superSerieMaxi: (categoria) => categoria === 'maxi',
};

/** Categoría por edad que un jugador puede jugar en una fecha, o null. */
export function categoriaEnFecha(tipo, edad, sexo) {
  const categoria = categoriaDeEdad(edad);
  return CATEGORIAS_DE_FECHA[tipo](categoria, sexo) ? categoria : null;
}

/** Coeficiente de un torneo por edad: Menores en las categorías sub; Damas y Maxis en el resto. */
function competenciaDeEdad(categoria) {
  return categoria.startsWith('sub') ? 'menores' : 'damasMaxis';
}

/**
 * Inscripción de un jugador del mundo. Cada uno tiene su frecuencia de torneos (algunos van a casi todo,
 * otros a pocas fechas). Los más chicos van menos al Todo Competidor; los Maxi, algo menos a su fecha.
 * Más dedicación y mejor estado, más ganas de sumar la división superior.
 */
function inscripcionNpc(j, tipo, azar) {
  const frecuencia = j.frecuenciaTorneos ?? 0.6;
  const categoria = categoriaEnFecha(tipo, j.edad, j.sexo);
  if (tipo === 'superSerieTC') {
    const ganas = j.edad < 13 ? frecuencia * 0.5 : frecuencia;
    if (!azar.chance(ganas)) return null;
    const fresco = j.estado.energia > 55 && j.estado.cansancio < 50;
    const superior = Boolean(divisionSuperior(j.federacion.division)) && fresco && azar.chance(0.15 + (j.dedicacion ?? 3) * 0.06);
    return { division: true, superior, edad: Boolean(categoria) && azar.chance(0.7) };
  }
  if (!categoria) return null;
  const ganas = tipo === 'superSerieMenores' ? frecuencia : frecuencia * 0.8;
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
 * @param {'superSerieTC'|'superSerieMenores'|'superSerieMaxi'} op.tipo
 * @param {Array} op.jugadores jugadores del mundo (activos y no lesionados se pueden anotar)
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { division, superior } en Todo Competidor y { edad } para su categoría por edad
 * @param {string} op.nombreFecha
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @returns {{ torneos: Array, cortes: Array }} cada torneo trae claveCarrera si suma a la Carrera de Campeones
 */
export function jugarFecha({ tipo, jugadores, azar, jugadorUsuario = null, inscripcionUsuario = null, nombreFecha, jugarPartidoDe }) {
  if (!CATEGORIAS_DE_FECHA[tipo]) throw new Error(`No es una Súper Serie: ${tipo}`);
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

  if (tipo === 'superSerieTC') {
    for (const division of DIVISIONES) {
      const propios = [...inscripciones].filter(([j, ins]) => ins.division && j.federacion.division === division).map(([j]) => j);
      const desdeAbajo = [...inscripciones].filter(([j, ins]) => ins.division && ins.superior && divisionSuperior(j.federacion.division) === division).map(([j]) => j);
      jugar([...propios, ...desdeAbajo], `Todo Competidor ${NOMBRES_DIVISION[division]}`, {
        competencia: 'todoCompetidor',
        divisionIndice: DIVISIONES.indexOf(division),
        claveCarrera: division === 'honor' ? 'honor' : null,
      });
    }
  }
  for (const categoria of Object.keys(CATEGORIAS)) {
    for (const sexo of Object.keys(RAMAS)) {
      if (!CATEGORIAS_DE_FECHA[tipo](categoria, sexo)) continue;
      const participantes = [...inscripciones]
        .filter(([j, ins]) => ins.edad && j.sexo === sexo && categoriaEnFecha(tipo, j.edad, j.sexo) === categoria)
        .map(([j]) => j);
      jugar(participantes, `${CATEGORIAS[categoria].nombre} ${RAMAS[sexo]}`, {
        competencia: competenciaDeEdad(categoria),
        claveCarrera: `${categoria}-${sexo}`,
      });
    }
  }

  const conFicha = jugadorUsuario ? [...jugadores, jugadorUsuario] : jugadores;
  const jugaron = new Map([...resultadosPorJugador].map(([id, resultados]) => [id, mejorResultado(resultados)]));
  registrarFecha(conFicha, jugaron, { cuentaParaActividad: tipo === 'superSerieTC' });
  const { cortes } = recalcularRanking(conFicha);
  return { torneos, cortes };
}
