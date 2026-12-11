// Abierto de la República (FATM): torneo nacional abierto de fin de año, en Buenos Aires (CeNARD). Diseño del
// 10/12/2026, con la invitación 2026 y el Reglamento de Competencias que pasó el usuario.
// - Inscripción abierta, sin delegaciones: cada jugador se anota por su cuenta, con las reglas de categorías de la
//   invitación (opcionesDeInscripcion). FeTeMBA juega de local; de las otras afiliadas viajan sobre todo los mejores.
// - Individual en las categorías del juego (Menores, Senior y Todo Competidor, damas y caballeros) y dobles en
//   Sub-13, Todo Competidor y Senior por edad, sin mixto. Las parejas son libres: pueden ser de distintas afiliadas.
// - Sistema FATM (sistemaFatm.js) completo: preclasificados en Menores, Todo Competidor por etapas con la llave A
//   al mejor de 7, llave B donde corresponde.
// - Orden de juego de la invitación; el cansancio se acumula y quien abandona lesionado da W.O. en lo que le queda.
// - No suma al ranking de FeTeMBA. Mueve el rating (elo) en cada single y da el título del Abierto.

import { ABIERTO_REPUBLICA as A } from '../../data/abierto.js';
import { SISTEMA_FATM, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { CATEGORIAS, RAMAS, edadDeTemporada, categoriaPropia, categoriaSiguiente, puedeJugarCategoria } from '../../data/categorias.js';
import { categoriasDelNacional } from './delegaciones.js';
import { jugarCompetenciaFatm, crearJugarDeModalidad, crearEntidad, preclasificadosMenores } from './sistemaFatm.js';
import { descansarPadrones } from './padrones.js';
import { nivelGeneral } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { limitar } from '../util.js';

// Ediciones que se guardan en el mundo (el resto se descarta para que la partida no crezca).
const EDICIONES_GUARDADAS = 5;

export function crearEstadoAbierto() {
  return { ediciones: [] };
}

/**
 * Categorías individuales en las que puede anotarse un jugador (bases de data/categorias.js, más 'tc').
 * @returns {{ propia, superiores: Array, inferior: string|null, sub23: boolean, maximo: number }}
 *   superiores: se elige una sola (un Sub-15 elige Sub-17 o Sub-19); todos pueden sumar 'tc'
 */
export function opcionesDeInscripcion(jugador, semana) {
  const edad = edadDeTemporada(jugador.edad, semana);
  const menores = categoriaPropia('menores', edad);
  if (menores) {
    const superiores = menores === 'sub15' ? ['sub17', 'sub19'] : [categoriaSiguiente(menores)].filter((c) => c && c !== 'sub23');
    return { propia: menores, superiores, inferior: null, sub23: menores !== 'sub23', maximo: A.maximoCategoriasMenores };
  }
  const senior = categoriaPropia('maxi', edad);
  return { propia: senior, superiores: [], inferior: senior ? categoriaSiguiente(senior) : null, sub23: false, maximo: A.maximoCategoriasSenior };
}

/** Deja de una lista de categorías pedidas solo las que el jugador puede jugar, con el máximo de la invitación. */
export function validarInscripcion(jugador, semana, pedidas) {
  const op = opcionesDeInscripcion(jugador, semana);
  const superior = pedidas.find((c) => op.superiores.includes(c));
  const permitidas = [op.propia, superior, op.inferior, op.sub23 ? 'sub23' : null, 'tc'].filter(Boolean);
  return [...new Set(pedidas.filter((c) => permitidas.includes(c)))].slice(0, op.maximo);
}

/**
 * Juega el Abierto de la República del año.
 * @param {object} op
 * @param {object} op.mundo con jugadores, padrones (otras afiliadas) y abierto (estado)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { categorias: bases ('sub15', 'maxi40', 'tc'…), dobles: boolean }; sin
 *   inscripción, el jugador del usuario no juega
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar (singles)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ anio, competencias: Array, inscriptos: number, jugaron: Array<string>, partidos: number }}
 *   competencias: como en el Campeonato Argentino; jugaron: ids de los jugadores del mundo que se anotaron
 */
export function jugarAbiertoDeLaRepublica({ mundo, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono }) {
  descansarPadrones(mundo.padrones);
  const { individual, dobles, anotados } = inscribir({ mundo, azar, jugadorUsuario, inscripcionUsuario });
  for (const j of anotados) if (j.afiliada) j.estado.cansancio = limitar(j.estado.cansancio + A.cansancioViaje);

  const contexto = { azar, ausencias: new Map(), jugarPartidoDe, decidirAbandono, partidos: 0, singles: [] };
  const competencias = [];
  for (const c of ordenDeJuego(individual, dobles)) {
    const nombreCompleto = `Abierto de la República ${mundo.anio}, ${c.modalidad === 'individual' ? 'Individual' : 'Dobles'} ${c.nombre}`;
    const base = { modalidad: c.modalidad, clave: c.clave, nombre: c.nombre, inscriptos: c.participantes.length };
    if (c.participantes.length < SISTEMA_FATM.minimoInscriptos) {
      competencias.push({ ...base, noSeJugo: true });
      continue;
    }
    competencias.push({ ...base, ...jugarCompetenciaFatm({
      participantes: c.participantes, jugar: crearJugarDeModalidad(c.modalidad, nombreCompleto, contexto), azar, ...formatoDe(c),
    }) });
  }

  anotarTitulos(competencias, anotados);
  mundo.abierto.ediciones.push({ anio: mundo.anio, inscriptos: anotados.length, titulos: titulosPorAfiliada(competencias) });
  if (mundo.abierto.ediciones.length > EDICIONES_GUARDADAS) mundo.abierto.ediciones.shift();
  return {
    anio: mundo.anio, competencias, inscriptos: anotados.length, jugaron: anotados.filter((j) => !j.afiliada).map((j) => j.id),
    partidos: contexto.partidos + contexto.singles.length,
  };
}

/** Formato de cada competencia dentro del sistema FATM. */
function formatoDe({ modalidad, base, participantes }) {
  if (modalidad === 'dobles') return { valor: (p) => p.siembra };
  const esTc = base === 'tc';
  return {
    valor: (j) => j.elo,
    porEtapas: esTc,
    preclasificados: CATEGORIAS[base]?.grupo === 'menores' ? preclasificadosMenores(participantes.length) : 0,
    llaveB: !esTc && !A.sinLlaveB.includes(base),
    mejorDeLlaveA: esTc ? SISTEMA_FATM.mejorDeLlaveATodoCompetidor : 5,
  };
}

/** Competencias en el orden de la invitación: Sub-23 y Todo Competidor, después dobles, después el resto. */
function ordenDeJuego(individual, dobles) {
  const individuales = categoriasDelNacional().map((c) => ({ modalidad: 'individual', ...c, participantes: individual[c.clave] ?? [] }));
  const primero = individuales.filter((c) => A.individualPrimero.includes(c.base));
  const resto = individuales.filter((c) => !A.individualPrimero.includes(c.base));
  return [...primero, ...categoriasDeDobles().map((c) => ({ modalidad: 'dobles', ...c, participantes: dobles[c.clave] ?? [] })), ...resto];
}

/** Clave de una categoría individual (la del Nacional: el Todo Competidor es 'honor' y 'mayores-f'). */
function claveIndividual(base, sexo) {
  if (base === 'tc') return sexo === 'm' ? 'honor' : 'mayores-f';
  return `${base}-${sexo}`;
}

/** Categorías de dobles: Sub-13 y Todo Competidor de cada rama, y Senior por edad. */
function categoriasDeDobles() {
  const lista = [];
  for (const sexo of ['m', 'f']) {
    for (const base of A.doblesMenores) lista.push({ clave: `${base}-${sexo}`, base, nombre: `${CATEGORIAS[base].nombre} ${RAMAS[sexo]}` });
    lista.push({ clave: `tc-${sexo}`, base: 'tc', nombre: `Todo Competidor ${RAMAS[sexo]}` });
    for (const desde of A.edadesDoblesSenior[sexo]) lista.push({ clave: `senior${desde}-${sexo}`, base: 'senior', nombre: `Senior +${desde} ${RAMAS[sexo]}` });
  }
  return lista;
}

/** Inscriptos del individual (clave => jugadores) y de dobles (clave => parejas). */
function inscribir({ mundo, azar, jugadorUsuario, inscripcionUsuario }) {
  const { semana } = mundo;
  const sano = (j) => !j.retirado && !j.estado.lesion;
  const individual = {};
  const anotados = [];
  const anotar = (j, bases) => {
    for (const base of bases) (individual[claveIndividual(base, j.sexo)] ??= []).push(j);
    anotados.push(j);
  };

  const locales = mundo.jugadores.filter((j) => sano(j) && juegaFederacion(j));
  const viajeros = Object.values(mundo.padrones).flatMap((p) => p.jugadores.filter(sano));
  const puesto = puestosEnSuCategoria([...locales, ...viajeros], semana);
  const { ganasLocal: local, ganasViaje: viaje } = A;
  for (const j of locales) {
    if (azar.chance((j.frecuenciaTorneos ?? 0.6) * (local.minimo + (1 - local.minimo) * puesto.get(j)))) anotar(j, elegirCategorias(j, semana, azar));
  }
  for (const j of viajeros) {
    if (azar.chance(viaje.maximo * puesto.get(j) ** viaje.exponente)) anotar(j, elegirCategorias(j, semana, azar));
  }
  const categoriasUsuario = jugadorUsuario && sano(jugadorUsuario) ? validarInscripcion(jugadorUsuario, semana, inscripcionUsuario?.categorias ?? []) : [];
  if (categoriasUsuario.length) anotar(jugadorUsuario, categoriasUsuario);

  const quierenDobles = anotados.filter((j) => (j === jugadorUsuario ? Boolean(inscripcionUsuario?.dobles) : azar.chance(A.chanceDobles)));
  return { individual, dobles: armarParejas(quierenDobles, semana, azar), anotados };
}

/** Puesto de cada jugador por rating dentro de su categoría y rama: 0 el último, 1 el primero. */
function puestosEnSuCategoria(jugadores, semana) {
  const grupos = {};
  for (const j of jugadores) (grupos[`${opcionesDeInscripcion(j, semana).propia}-${j.sexo}`] ??= []).push(j);
  const puesto = new Map();
  for (const lista of Object.values(grupos)) {
    lista.sort((a, b) => a.elo - b.elo);
    lista.forEach((j, i) => puesto.set(j, lista.length > 1 ? i / (lista.length - 1) : 1));
  }
  return puesto;
}

/** Categorías de un jugador del mundo: la suya y, con sus chances, la superior o inferior, Sub-23 y Todo Competidor. */
function elegirCategorias(j, semana, azar) {
  const op = opcionesDeInscripcion(j, semana);
  const elegidas = op.propia ? [op.propia] : [];
  if (op.superiores.length && azar.chance(A.chanceCategoriaSuperior)) {
    elegidas.push(op.superiores.length > 1 && azar.chance(A.chanceSub19DesdeSub15) ? op.superiores[1] : op.superiores[0]);
  }
  if (op.inferior && azar.chance(A.chanceSeniorInferior)) elegidas.push(op.inferior);
  const conNivel = nivelGeneral(j) >= A.nivelMinimoTodoCompetidor;
  if (op.sub23 && conNivel && azar.chance(A.chanceSub23)) elegidas.push('sub23');
  if ((conNivel && azar.chance(A.chanceTodoCompetidor)) || !elegidas.length) elegidas.push('tc');
  return [...new Set(elegidas)].slice(0, op.maximo);
}

/**
 * Categoría de dobles de un jugador: Sub-13 si le da la edad; un adulto, la Senior de su edad, salvo que tenga
 * nivel para el Todo Competidor; los demás, Todo Competidor si tienen el nivel (si no, null: no juegan dobles).
 */
function categoriaDeDobles(j, semana) {
  const edad = edadDeTemporada(j.edad, semana);
  const menores = A.doblesMenores.find((base) => puedeJugarCategoria(base, edad));
  if (menores) return `${menores}-${j.sexo}`;
  const senior = A.edadesDoblesSenior[j.sexo].filter((desde) => edad + 1 >= desde).at(-1);
  const nivelTc = nivelGeneral(j) >= A.nivelDoblesTodoCompetidor;
  if (senior && !nivelTc) return `senior${senior}-${j.sexo}`;
  return nivelTc ? `tc-${j.sexo}` : null;
}

/** Parejas de cada categoría: cada uno con la mejor pareja disponible (rating con ruido), de cualquier afiliada. */
function armarParejas(jugadores, semana, azar) {
  const porCategoria = {};
  for (const j of jugadores) {
    const clave = categoriaDeDobles(j, semana);
    if (clave) (porCategoria[clave] ??= []).push(j);
  }
  const dobles = {};
  for (const [clave, lista] of Object.entries(porCategoria)) {
    const orden = lista.map((j) => ({ j, valor: j.elo + azar.normal(0, A.ruidoParejas) })).sort((a, b) => b.valor - a.valor).map((x) => x.j);
    for (let i = 0; i + 1 < orden.length; i += 2) {
      const pareja = [orden[i], orden[i + 1]];
      const afiliadas = new Set(pareja.map((j) => j.afiliada ?? null));
      const afiliada = afiliadas.size === 1 ? pareja[0].afiliada ?? AFILIADA_DEL_MUNDO : null;
      (dobles[clave] ??= []).push(crearEntidad(`abierto-${clave}-${i / 2 + 1}`, afiliada, pareja));
    }
  }
  return dobles;
}

/** Cada campeón (jugador o integrante de la pareja) suma un título del Abierto. */
function anotarTitulos(competencias, anotados) {
  const porId = new Map(anotados.map((j) => [j.id, j]));
  for (const c of competencias) {
    const campeon = c.podio?.find((p) => p.puesto === 'Campeón');
    for (const id of campeon?.ids ?? []) porId.get(id).historial.titulosAbierto += 1;
  }
}

/** Títulos de cada afiliada en la edición ('mixta' para las parejas de dos afiliadas). */
function titulosPorAfiliada(competencias) {
  const titulos = {};
  for (const c of competencias) {
    const campeon = c.podio?.find((p) => p.puesto === 'Campeón');
    if (campeon) titulos[campeon.afiliada ?? 'mixta'] = (titulos[campeon.afiliada ?? 'mixta'] ?? 0) + 1;
  }
  return titulos;
}
