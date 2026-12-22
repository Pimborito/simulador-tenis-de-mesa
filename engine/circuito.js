// Súper Series de la federación (data/calendario.js), en tres tipos de fecha:
// - Todo Competidor: mixto, por divisiones (Honor a 8va). Cada uno juega su división y, si quiere,
//   también la inmediata superior, pero nunca la superior sola. Ese día se juega también Damas mayores.
// - Menores: Sub-11 a Sub-23, en Damas y Caballeros, con niveles mezclados.
// - Maxi: Maxi-24 a Maxi-70, en Damas y Caballeros.
// Las categorías por edad y sus reglas están en data/categorias.js: cada uno puede jugar más de una, y
// las que no llegan al mínimo de inscriptos se juntan con la de al lado.
// Todas las competencias oficiales suman al ranking, cada una con su coeficiente.
// Solo el Todo Competidor define quién está activo. Al terminar se publica el ranking.
// (decisiones del 10/12/2026 en el registro del proyecto)

import { jugarTorneo } from './torneos.js';
import { registrarFecha, recalcularRanking, divisionSuperior, mejorResultado } from './federacion.js';
import { puedeAnotarse, ausenciasDeLaFecha } from './wo.js';
import { juegaFederacion } from './tmt.js';
import { DIVISIONES, NOMBRES_DIVISION } from '../data/ranking.js';
import {
  CATEGORIAS, GRUPOS_CATEGORIAS, RAMAS, MINIMO_INSCRIPTOS_CATEGORIA,
  categoriasDelGrupo, categoriaPropia, categoriaSiguiente, puedeJugarCategoria, edadDeTemporada,
} from '../data/categorias.js';
import { limitar } from './util.js';

// Cupo máximo por cuadro: en la realidad hay uno, pero no se sabe cuál; 48 es aproximado.
const MAXIMO_POR_CUADRO = 48;
const TIPOS_DE_FECHA = new Set(Object.values(GRUPOS_CATEGORIAS).map((g) => g.fecha));

/** Grupos de categorías por edad que se juegan en un tipo de fecha. */
function gruposDeFecha(tipo) {
  return Object.keys(GRUPOS_CATEGORIAS).filter((g) => GRUPOS_CATEGORIAS[g].fecha === tipo);
}

/** Categorías por edad que un jugador puede jugar en una fecha (todas, no solo la propia). */
export function categoriasPosibles(tipo, jugador, semana) {
  const edad = edadDeTemporada(jugador.edad, semana);
  return gruposDeFecha(tipo)
    .filter((g) => GRUPOS_CATEGORIAS[g].ramas.includes(jugador.sexo))
    .flatMap((g) => categoriasDelGrupo(g))
    .filter((c) => puedeJugarCategoria(c, edad));
}

/**
 * Chance de que un jugador del mundo se anote también en la categoría siguiente (una más fuerte).
 * Los de mejor ranking lo hacen más seguido, sobre todo en Menores.
 */
function ganasDeCategoriaSiguiente(j, grupo) {
  const tope = grupo === 'menores' ? 0.45 : 0.35;
  return 0.1 + limitar((j.federacion.puntosPublicados - 700) / 2500, 0, tope);
}

/**
 * Inscripción habitual de un jugador del mundo (también la usa el decisor automático del usuario). Cada uno tiene su frecuencia de torneos (algunos van a casi todo,
 * otros a pocas fechas). Los más chicos van menos al Todo Competidor; los Maxi, algo menos a su fecha.
 * Más dedicación y mejor estado, más ganas de sumar la división superior.
 */
export function inscripcionHabitual(j, tipo, semana, azar) {
  const frecuencia = j.frecuenciaTorneos ?? 0.6;
  const edad = edadDeTemporada(j.edad, semana);
  if (tipo === 'superSerieTC') {
    const ganas = j.edad < 13 ? frecuencia * 0.5 : frecuencia;
    if (!azar.chance(ganas)) return null;
    const fresco = j.estado.energia > 55 && j.estado.cansancio < 50;
    const superior = Boolean(divisionSuperior(j.federacion.division)) && fresco && azar.chance(0.15 + (j.dedicacion ?? 3) * 0.06);
    const categorias = categoriasPosibles(tipo, j, semana).filter(() => azar.chance(0.7));
    return { division: true, superior, categorias };
  }
  const grupo = gruposDeFecha(tipo)[0];
  const propia = categoriaPropia(grupo, edad);
  if (!propia) return null;
  if (!azar.chance(grupo === 'menores' ? frecuencia : frecuencia * 0.8)) return null;
  const categorias = [propia];
  const siguiente = categoriaSiguiente(propia);
  if (siguiente && azar.chance(ganasDeCategoriaSiguiente(j, grupo))) categorias.push(siguiente);
  return { categorias };
}

/**
 * Arma los cuadros de un grupo de categorías en una rama. Recorre las categorías en el orden en que se
 * juntan: la que no llega al mínimo pasa sus inscriptos a la siguiente (sin repetir a quien ya estaba).
 * Si la última no llega, no se juega.
 * @returns {Array<{ categoria, juntadas: string[], participantes: Array }>}
 */
function armarCuadros(grupo, sexo, inscripciones, semana) {
  const cuadros = [];
  let arrastre = [];
  let juntadas = [];
  for (const categoria of categoriasDelGrupo(grupo)) {
    const anotados = [...inscripciones]
      .filter(([j, ins]) => j.sexo === sexo && ins.categorias?.includes(categoria) && puedeJugarCategoria(categoria, edadDeTemporada(j.edad, semana)))
      .map(([j]) => j);
    const participantes = [...new Set([...arrastre, ...anotados])];
    juntadas.push(categoria);
    if (participantes.length < MINIMO_INSCRIPTOS_CATEGORIA && categoriaSiguiente(categoria)) {
      arrastre = participantes;
      continue;
    }
    if (participantes.length >= MINIMO_INSCRIPTOS_CATEGORIA) cuadros.push({ categoria, juntadas, participantes });
    arrastre = [];
    juntadas = [];
  }
  return cuadros;
}

/** Los que entran en un cuadro: hasta el máximo, en el orden en que se anotaron, y siempre el usuario si se anotó. */
function recortarAlMaximo(participantes, usuario) {
  if (participantes.length <= MAXIMO_POR_CUADRO) return participantes;
  const entran = participantes.slice(0, MAXIMO_POR_CUADRO);
  return usuario && participantes.includes(usuario) && !entran.includes(usuario) ? [...entran.slice(0, -1), usuario] : entran;
}

function nombreCuadro(categoria, juntadas, sexo) {
  const otras = juntadas.filter((c) => c !== categoria).map((c) => CATEGORIAS[c].nombre);
  return `${CATEGORIAS[categoria].nombre} ${RAMAS[sexo]}${otras.length ? ` (con ${otras.join(' y ')})` : ''}`;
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
 * @param {number} op.semana semana del año (define la edad de temporada)
 * @param {object} [op.inscripcionUsuario] { division, superior } en Todo Competidor y { categorias: [claves] }
 *   para las categorías por edad (solo cuentan las que puede jugar, ver categoriasPosibles)
 * @param {string} op.nombreFecha
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @param {Set<string>} [op.lesionadosRecientes] ids de los que se lesionaron esta semana (ya estaban anotados)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ torneos: Array, cortes: Array, ausencias: Map }} cada torneo trae claveCarrera si suma a la Carrera
 *   de Campeones; los de categorías por edad traen además categoria y juntadas (las categorías que se juntaron
 *   en ese cuadro). La inscripción del usuario puede traer ausencia: { motivo, certificado } si avisó que falta.
 */
export function jugarFecha({ tipo, jugadores, azar, semana, jugadorUsuario = null, inscripcionUsuario = null, nombreFecha, jugarPartidoDe, lesionadosRecientes = new Set(), decidirAbandono }) {
  if (!TIPOS_DE_FECHA.has(tipo)) throw new Error(`No es una Súper Serie: ${tipo}`);
  const inscripciones = new Map();
  for (const j of jugadores) {
    if (!j.esNpc || !juegaFederacion(j) || !puedeAnotarse(j, lesionadosRecientes, tipo)) continue;
    const ins = inscripcionHabitual(j, tipo, semana, azar);
    if (ins) inscripciones.set(j, ins);
  }
  if (jugadorUsuario && inscripcionUsuario) inscripciones.set(jugadorUsuario, inscripcionUsuario);
  const ausencias = ausenciasDeLaFecha([...inscripciones.keys()], azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });

  const torneos = [];
  const resultadosPorJugador = new Map();
  const jugar = (participantes, nombre, { competencia, divisionIndice = null, claveCarrera = null }) => {
    if (participantes.length < MINIMO_INSCRIPTOS_CATEGORIA) return null;
    const t = jugarTorneo({ participantes: recortarAlMaximo(participantes, jugadorUsuario), azar, nombre: `${nombreFecha} - ${nombre}`, competencia, jugarPartidoDe, ausencias, decidirAbandono });
    t.claveCarrera = claveCarrera;
    for (const p of t.posiciones) {
      if (p.wo) continue; // faltó a toda la fecha: no cuenta como resultado
      if (!resultadosPorJugador.has(p.id)) resultadosPorJugador.set(p.id, []);
      resultadosPorJugador.get(p.id).push({ divisionIndice, nivel: p.nivel });
    }
    torneos.push(t);
    return t;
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
  for (const grupo of gruposDeFecha(tipo)) {
    for (const sexo of GRUPOS_CATEGORIAS[grupo].ramas) {
      for (const { categoria, juntadas, participantes } of armarCuadros(grupo, sexo, inscripciones, semana)) {
        const t = jugar(participantes, nombreCuadro(categoria, juntadas, sexo), {
          competencia: GRUPOS_CATEGORIAS[grupo].competencia,
          claveCarrera: `${categoria}-${sexo}`,
        });
        Object.assign(t, { categoria, juntadas });
      }
    }
  }

  const conFicha = jugadorUsuario ? [...jugadores, jugadorUsuario] : jugadores;
  const jugaron = new Map([...resultadosPorJugador].map(([id, resultados]) => [id, mejorResultado(resultados)]));
  registrarFecha(conFicha, jugaron, { cuentaParaActividad: tipo === 'superSerieTC' });
  const { cortes } = recalcularRanking(conFicha);
  return { torneos, cortes, ausencias };
}
