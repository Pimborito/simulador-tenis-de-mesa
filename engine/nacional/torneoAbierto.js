// Torneos abiertos de la FATM: el Abierto de la República, los Grand Prix, los Challenger (Menores y TC) y los
// Regionales Abiertos de las otras afiliadas. Un solo motor; cada
// torneo tiene su ficha en data/torneosAbiertos.js (sede, categorías, dobles, orden de juego y reglas propias).
// Diseño del 10/12/2026, con las invitaciones 2026 y el Reglamento de Competencias que pasó el usuario.
// - Inscripción abierta, sin delegaciones: cada jugador se anota por su cuenta, con las reglas de categorías de las
//   invitaciones (opcionesDeInscripcion). Los de la afiliada sede juegan de local; de las demás viajan sobre todo
//   los mejores, con el cansancio del viaje.
// - En los Regionales, chicos del lugar completan las categorías con pocos inscriptos (v0.147.0, delLugar.js).
// - La sede es fija (el Abierto, en Buenos Aires), la del evento del calendario (los Regionales) o se sortea entre
//   las afiliadas sin repetir en el año (Grand Prix y Challenger).
// - No se anota quien ya jugó otra competencia esa semana (ocupados). El Abierto se juega junto con los selectivos de los más chicos: los que van al
//   selectivo se anotan siempre, y llegan con ese cansancio (v0.146.0, `conElSelectivo`).
// - Individual en las categorías del juego que tenga el torneo y dobles con parejas libres, de cualquier afiliada.
// - Sistema FATM (sistemaFatm.js) completo: preclasificados en Menores, Todo Competidor por etapas con la llave A
//   al mejor de 7, llave B donde corresponde. Se siembra por Rating FATM, que se actualiza al terminar (salvo en
//   los Regionales, que no suman rating).
// - Quien abandona lesionado da W.O. en lo que le queda del torneo.
// - No suma al ranking de FeTeMBA. Mueve el rating interno (elo) en cada single y da el título del torneo. Sus
//   fases suman al Ranking Nacional (lo registra engine/mundo.js).

import { INSCRIPCION_ABIERTA as I, TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { SISTEMA_FATM, AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { CATEGORIAS, RAMAS, edadDeTemporada, categoriaPropia, categoriaSiguiente, puedeJugarCategoria } from '../../data/categorias.js';
import { categoriasDelNacional } from './delegaciones.js';
import { jugarCompetenciaFatm, crearJugarDeModalidad, crearEntidad, preclasificadosMenores, puestoMundialDe, marcaDePartidos, partidosDeUnJugador } from './sistemaFatm.js';
import { losDelLugar } from './delLugar.js';
import { descansarPadrones } from './padrones.js';
import { actualizarRatingFatm } from './ratingFatm.js';
import { nivelGeneral, estaDeViaje, estaEnElPais } from '../jugador.js';
import { juegaFederacion } from '../tmt.js';
import { sumarCansancio } from '../carga.js';
import { juegaTorneo } from '../cuidado.js';
import { companeroElegido } from '../dobles.js';

// Ediciones que se guardan por torneo (el resto se descarta para que la partida no crezca).
const EDICIONES_GUARDADAS = 5;

/** Estado de cada torneo abierto: { tipo: { ediciones, sedesDelAnio: { anio, usadas } } }. */
export function crearEstadoTorneosAbiertos() {
  return Object.fromEntries(Object.keys(TORNEOS_ABIERTOS).map((tipo) => [tipo, { ediciones: [], sedesDelAnio: { anio: null, usadas: [] } }]));
}

// Una categoría en la rama de Caballeros para una dama (7.1.1.3 y 7.2.3.1): la base con este agregado ('sub17@m').
const EN_CABALLEROS = '@m';

/**
 * Categorías individuales en las que puede anotarse un jugador (bases de data/categorias.js, más 'tc').
 * Una dama puede jugar la superior (Menores) o la inferior (Senior) en Caballeros: la base con '@m' ('sub17@m').
 * @param {object} [ficha] la del torneo; sin ficha, todas las categorías (con Senior)
 * @returns {{ propia: string|null, superiores: Array, inferior: string|null, sub23: boolean, maximo: number }}
 *   superiores: se elige una sola (un Sub-15 elige Sub-17 o Sub-19); todos pueden sumar 'tc'. propia es null para
 *   un adulto en un torneo sin Senior
 */
export function opcionesDeInscripcion(jugador, semana, ficha = null) {
  const edad = edadDeTemporada(jugador.edad, semana);
  const menores = categoriaPropia('menores', edad);
  if (menores) {
    const superiores = menores === 'sub15' ? ['sub17', 'sub19'] : [categoriaSiguiente(menores)].filter((c) => c && c !== 'sub23');
    return { propia: menores, superiores, inferior: null, sub23: menores !== 'sub23', maximo: I.maximoCategoriasMenores };
  }
  const senior = ficha && !ficha.senior ? null : categoriaPropia('maxi', edad);
  return { propia: senior, superiores: [], inferior: senior ? categoriaSiguiente(senior) : null, sub23: false, maximo: I.maximoCategoriasSenior };
}

/** Deja de una lista de categorías pedidas solo las que el jugador puede jugar en el torneo, con el máximo. */
export function validarInscripcion(jugador, semana, pedidas, tipo) {
  const op = opcionesDeInscripcion(jugador, semana, TORNEOS_ABIERTOS[tipo]);
  const damas = jugador.sexo === 'f';
  const enCaballeros = (c) => (damas ? [c, `${c}${EN_CABALLEROS}`] : [c]);
  // La superior y la inferior, una sola vez (en Damas o, una dama, en Caballeros).
  const superior = pedidas.find((c) => op.superiores.some((s) => enCaballeros(s).includes(c)));
  const inferior = op.inferior ? pedidas.find((c) => enCaballeros(op.inferior).includes(c)) : null;
  const permitidas = [op.propia, superior, inferior, op.sub23 ? 'sub23' : null, 'tc'].filter(Boolean);
  return [...new Set(pedidas.filter((c) => permitidas.includes(c)))].slice(0, op.maximo);
}

/**
 * Juega un torneo abierto.
 * @param {object} op
 * @param {string} op.tipo clave de TORNEOS_ABIERTOS (el tipo de evento del calendario)
 * @param {object} [op.evento] el evento del calendario (en los Regionales trae la sede)
 * @param {object} op.mundo con jugadores, padrones (otras afiliadas) y torneosAbiertos (estado)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario]
 * @param {object} [op.inscripcionUsuario] { categorias: bases ('sub15', 'maxi40', 'tc'…; una dama, 'sub17@m' para
 *   jugarla en Caballeros), dobles: boolean }; sin
 *   inscripción, el jugador del usuario no juega
 * @param {Set<string>} [op.ocupados] ids de quienes ya jugaron otra competencia esa semana: no se anotan
 * @param {Set<string>} [op.delSelectivo] ids de quienes jugaron un selectivo esa semana: se anotan todos si el torneo va con el selectivo; si no, ninguno
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar (singles)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ tipo, nombre, anio, sede, competencias: Array, inscriptos: number, jugaron: Array<string>, partidos: number }}
 *   competencias: como en el Campeonato Argentino (los dobles con bajas: bajas = parejas dadas de baja);
 *   jugaron: ids de los jugadores del mundo que se anotaron; parejaDelUsuario: ver inscribir; delLugar: ids de los que se crearon para completar las categorías (no quedan en el mundo)
 */
export function jugarTorneoAbierto({ tipo, evento = null, mundo, azar, jugadorUsuario = null, inscripcionUsuario = null, ocupados = new Set(), delSelectivo = new Set(), jugarPartidoDe, decidirAbandono }) {
  const ficha = TORNEOS_ABIERTOS[tipo];
  const estado = mundo.torneosAbiertos[tipo];
  const sede = elegirSede(ficha, estado, mundo.anio, azar, evento);
  const nombre = ficha.sede.fija ? `${ficha.nombre} ${mundo.anio}` : `${ficha.nombre} ${mundo.anio} (sede ${AFILIADAS[sede].sigla})`;
  descansarPadrones(mundo.padrones, ficha.conElSelectivo ? delSelectivo : undefined);
  const { individual, dobles, anotados, parejaDelUsuario, delLugar } = inscribir({ ficha, tipo, sede, mundo, azar, jugadorUsuario, inscripcionUsuario, ocupados: ficha.conElSelectivo ? ocupados : new Set([...ocupados, ...delSelectivo]), seguros: ficha.conElSelectivo ? delSelectivo : new Set() });
  for (const j of anotados) if (afiliadaDelJugador(j) !== sede) sumarCansancio(j, I.cansancioViaje);

  const contexto = { azar, ausencias: new Map(), jugarPartidoDe, decidirAbandono, partidos: 0, singles: [], partidosDeParejas: [] };
  const partidosDelUsuario = []; // los partidos del usuario por competencia (para su historial; ver `torneosDeLaSemana`)
  const semifinalistas = new Set(); // de Sub-11 a Sub-19 individual (regla propia de los Grand Prix y los Challenger)
  const competencias = [];
  const singlesParaRating = [];
  for (const c of ordenDeJuego(ficha, individual, dobles)) {
    let { participantes } = c;
    let bajas = 0;
    if (ficha.semifinalistasSinDoblesTc && c.modalidad === 'dobles' && c.base === 'tc') {
      participantes = participantes.filter((p) => !p.jugadores.some((j) => semifinalistas.has(j.id)));
      bajas = c.participantes.length - participantes.length;
    }
    const base = { modalidad: c.modalidad, clave: c.clave, nombre: c.nombre, inscriptos: participantes.length, ...(bajas ? { bajas } : {}) };
    if (participantes.length < SISTEMA_FATM.minimoInscriptos) {
      competencias.push({ ...base, noSeJugo: true });
      continue;
    }
    const nombreCompleto = `${nombre}, ${c.modalidad === 'individual' ? 'Individual' : 'Dobles'} ${c.nombre}`;
    const desde = contexto.singles.length;
    const marca = marcaDePartidos(contexto);
    const resultado = jugarCompetenciaFatm({
      participantes, jugar: crearJugarDeModalidad(c.modalidad, nombreCompleto, contexto), azar, ...formatoDe(c.modalidad, c.base, participantes.length),
      ...(c.modalidad === 'individual' && c.base === 'tc' ? { puestoMundialDe: puestoMundialDe(mundo), topMundial: I.preclasificadosRankingMundial } : {}),
    });
    if (c.modalidad === 'individual') singlesParaRating.push({ partidos: contexto.singles.slice(desde), todoCompetidor: c.base === 'tc' });
    if (c.bloque === 'menores') for (const p of resultado.posiciones) if (p.llave === 'A' && p.nivel <= 3) semifinalistas.add(p.id);
    competencias.push({ ...base, ...resultado });
    const suyos = jugadorUsuario ? partidosDeUnJugador(contexto, marca, jugadorUsuario.id) : [];
    if (suyos.length) partidosDelUsuario.push({ clave: c.clave, modalidad: c.modalidad, partidos: suyos });
  }

  if (ficha.sumaRating) actualizarRatingFatm(singlesParaRating, new Map(anotados.map((j) => [j.id, j])));
  anotarTitulos(competencias, anotados, tipo);
  estado.ediciones.push({ anio: mundo.anio, sede, inscriptos: anotados.length, titulos: titulosPorAfiliada(competencias) });
  if (estado.ediciones.length > EDICIONES_GUARDADAS) estado.ediciones.shift();
  return {
    tipo, nombre, anio: mundo.anio, sede, competencias, inscriptos: anotados.length,
    jugaron: anotados.filter((j) => !j.afiliada).map((j) => j.id), partidos: contexto.partidos + contexto.singles.length, partidosDelUsuario, parejaDelUsuario, delLugar: delLugar.map((j) => j.id),
  };
}

/** Sede fija, la del evento, o sorteada con los pesos de la ficha sin repetir una sede ya usada ese año. */
function elegirSede(ficha, estado, anio, azar, evento) {
  if (ficha.sede.fija) return ficha.sede.fija;
  if (ficha.sede.delEvento) return evento.sede;
  if (estado.sedesDelAnio.anio !== anio) estado.sedesDelAnio = { anio, usadas: [] };
  const pesos = Object.fromEntries(Object.entries(ficha.sede.sorteo).filter(([a]) => !estado.sedesDelAnio.usadas.includes(a)));
  const sede = azar.elegirPonderado(Object.keys(pesos).length ? pesos : ficha.sede.sorteo);
  estado.sedesDelAnio.usadas.push(sede);
  return sede;
}

function afiliadaDelJugador(j) {
  return j.afiliada ?? AFILIADA_DEL_MUNDO;
}

/** Formato de cada competencia dentro del sistema FATM. */
function formatoDe(modalidad, base, inscriptos) {
  if (modalidad === 'dobles') return {};
  const esTc = base === 'tc';
  return {
    porEtapas: esTc,
    preclasificados: CATEGORIAS[base]?.grupo === 'menores' ? preclasificadosMenores(inscriptos) : 0,
    llaveB: !esTc && !I.sinLlaveB.includes(base),
    mejorDeLlaveA: esTc ? SISTEMA_FATM.mejorDeLlaveATodoCompetidor : 5,
  };
}

/** Bloque del orden de juego de una categoría individual. */
function bloqueIndividual(base) {
  if (base === 'tc' || base === 'sub23') return 'sub23YTodoCompetidor';
  return CATEGORIAS[base].grupo === 'menores' ? 'menores' : 'senior';
}

/** Competencias del torneo en su orden de juego (bloques de la ficha). */
function ordenDeJuego(ficha, individual, dobles) {
  const individuales = categoriasDelNacional().map((c) => ({ modalidad: 'individual', bloque: bloqueIndividual(c.base), ...c, participantes: individual[c.clave] ?? [] }));
  const deDobles = categoriasDeDobles(ficha).map((c) => ({ modalidad: 'dobles', bloque: 'dobles', ...c, participantes: dobles[c.clave] ?? [] }));
  const todas = [...individuales, ...deDobles];
  return ficha.orden.flatMap((bloque) => todas.filter((c) => c.bloque === bloque));
}

/** Clave de una categoría individual (la del Nacional: el Todo Competidor es 'honor' y 'mayores-f'). */
function claveIndividual(base, sexo) {
  if (base === 'tc') return sexo === 'm' ? 'honor' : 'mayores-f';
  return `${base}-${sexo}`;
}

/** Categorías de dobles del torneo: menores y Todo Competidor de cada rama, y Senior por edad si tiene. */
function categoriasDeDobles(ficha) {
  const lista = [];
  if (!ficha.dobles) return lista;
  for (const sexo of ['m', 'f']) {
    for (const base of ficha.dobles.menores) lista.push({ clave: `${base}-${sexo}`, base, nombre: `${CATEGORIAS[base].nombre} ${RAMAS[sexo]}` });
    if (ficha.dobles.todoCompetidor) lista.push({ clave: `tc-${sexo}`, base: 'tc', nombre: `Todo Competidor ${RAMAS[sexo]}` });
    for (const desde of ficha.dobles.senior?.[sexo] ?? []) lista.push({ clave: `senior${desde}-${sexo}`, base: 'senior', nombre: `Senior +${desde} ${RAMAS[sexo]}` });
  }
  return lista;
}

/** Sin lesión, retiro ni viaje: lo mínimo para anotarse a cualquier torneo (también lo usa la presencia del entrenador). */
export const enCondicionesDeJugar = (j) => !j.retirado && !j.estado.lesion && !estaDeViaje(j) && estaEnElPais(j);

/**
 * Inscriptos del individual (clave => jugadores) y de dobles (clave => parejas). Si el usuario juega el dobles y tiene pareja elegida, su compañero va con él
 * cuando puede. `seguros`: los del mundo que se anotan sí o sí (parejaDelUsuario: { companeroId, juntos, motivo } o null; motivo: por qué no jugaron juntos).
 */
function inscribir({ ficha, tipo, sede, mundo, azar, jugadorUsuario, inscripcionUsuario, ocupados, seguros }) {
  const { semana } = mundo;
  // Los del mundo con cansancio o estrés se saltean los torneos menos importantes (los padrones llegan descansados).
  const sano = (j) => enCondicionesDeJugar(j) && (j.afiliada || j === jugadorUsuario || seguros.has(j.id) || juegaTorneo(j, tipo));
  const libre = (j) => sano(j) && !ocupados.has(j.id);
  const individual = {};
  const anotados = [];
  const categoriasDe = new Map();
  const anotar = (j, bases) => {
    if (!bases.length) return;
    for (const base of bases) {
      const [categoria, rama = j.sexo] = base.split('@');
      (individual[claveIndividual(categoria, rama)] ??= []).push(j);
    }
    categoriasDe.set(j, bases);
    anotados.push(j);
  };

  const candidatos = [
    ...mundo.jugadores.filter((j) => libre(j) && juegaFederacion(j)),
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores.filter(libre)),
  ];
  const puesto = puestosEnSuCategoria(candidatos, semana);
  const elegido = ficha.dobles && inscripcionUsuario?.dobles && jugadorUsuario && libre(jugadorUsuario) ? companeroElegido(jugadorUsuario) : null;
  const companero = elegido && candidatos.find((j) => j.id === elegido);
  const local = I.ganasLocal;
  const viaje = ficha.ganasViaje ?? I.ganasViaje;
  for (const j of candidatos) {
    if (j === companero) continue; // va seguro: se anota con el usuario
    const ganas = afiliadaDelJugador(j) === sede
      ? (j.frecuenciaTorneos ?? I.frecuenciaPadron) * (local.minimo + (1 - local.minimo) * puesto.get(j))
      : viaje.maximo * puesto.get(j) ** viaje.exponente;
    if (azar.chance(seguros.has(j.id) ? 1 : ganas)) anotar(j, elegirCategorias(j, semana, ficha, azar, puesto.get(j)));
  }
  if (jugadorUsuario && libre(jugadorUsuario)) anotar(jugadorUsuario, validarInscripcion(jugadorUsuario, semana, inscripcionUsuario?.categorias ?? [], tipo));

  const delLugar = ficha.delLugar ? losDelLugar({ reglas: ficha.delLugar, sede, semana, azar, inscriptos: (base, sexo) => individual[claveIndividual(base, sexo)]?.length ?? 0 }) : [];
  for (const { base, jugadores } of delLugar) for (const j of jugadores) anotar(j, [base]);

  if (!ficha.dobles) return { individual, dobles: {}, anotados, parejaDelUsuario: null, delLugar: delLugar.flatMap(({ jugadores }) => jugadores) };
  const categoriaDe = (j) => categoriaDeDobles(j, { ficha, semana, categorias: categoriasDe.get(j) });
  if (companero) {
    // Juega también el individual, sin las categorías que lo dejarían afuera del dobles; si no le queda ninguna, va solo por el dobles.
    const categorias = elegirCategorias(companero, semana, ficha, azar, puesto.get(companero));
    const conElDobles = categorias.filter((c) => categoriaDeDobles(companero, { ficha, semana, categorias: [c] }) !== null);
    if (conElDobles.length) anotar(companero, conElDobles);
    else anotados.push(companero);
  }
  const juntos = Boolean(companero) && anotados.includes(jugadorUsuario) && categoriaDe(jugadorUsuario) !== null && categoriaDe(jugadorUsuario) === categoriaDe(companero);
  const quierenDobles = anotados.filter((j) => (j === jugadorUsuario ? Boolean(inscripcionUsuario?.dobles) : j === companero ? !juntos : azar.chance(I.chanceDobles)));
  const dobles = armarParejas(juntos ? quierenDobles.filter((j) => j !== jugadorUsuario) : quierenDobles, categoriaDe, azar);
  if (juntos) (dobles[categoriaDe(jugadorUsuario)] ??= []).push(crearPareja(`abierto-${categoriaDe(jugadorUsuario)}-elegida`, [jugadorUsuario, companero]));
  const motivo = juntos || !elegido ? null : companero ? 'otraCategoria' : porQueNoVa(mundo, elegido, { ocupados });
  return { individual, dobles, anotados, parejaDelUsuario: elegido ? { companeroId: elegido, juntos, motivo } : null, delLugar: [] };
}

/** Por qué no puede ir a un torneo alguien de los que se anotan: 'lesion', 'viaje', 'ocupado' o 'cansancio' ('seRetiro' si ya no está). */
function porQueNoVa(mundo, id, { ocupados }) {
  const j = [...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((p) => p.jugadores)].find((x) => x.id === id);
  if (!j || j.retirado) return 'seRetiro';
  if (j.estado.lesion) return 'lesion';
  if (estaDeViaje(j) || !estaEnElPais(j)) return 'viaje';
  return ocupados.has(id) ? 'ocupado' : 'cansancio';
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

/**
 * Categorías de un jugador del mundo: la suya y, con sus chances, la superior o inferior, Sub-23 y Todo Competidor.
 * Algunas de las mejores damas juegan la superior o la inferior en Caballeros.
 * Puede quedar vacía (un adulto sin nivel para el Todo Competidor en un torneo sin Senior): no se anota.
 * @param {number} puesto en su categoría por rating (1 el primero, 0 el último)
 */
function elegirCategorias(j, semana, ficha, azar, puesto) {
  const op = opcionesDeInscripcion(j, semana, ficha);
  const elegidas = op.propia ? [op.propia] : [];
  const { puestoMinimo, chance } = I.damasEnCaballeros;
  const rama = (base) => (j.sexo === 'f' && puesto >= puestoMinimo && azar.chance(chance) ? `${base}${EN_CABALLEROS}` : base);
  if (op.superiores.length && azar.chance(I.chanceCategoriaSuperior)) {
    elegidas.push(rama(op.superiores.length > 1 && azar.chance(I.chanceSub19DesdeSub15) ? op.superiores[1] : op.superiores[0]));
  }
  if (op.inferior && azar.chance(I.chanceSeniorInferior)) elegidas.push(rama(op.inferior));
  const conNivel = nivelGeneral(j) >= (ficha.nivelMinimoTodoCompetidor ?? I.nivelMinimoTodoCompetidor);
  if (op.sub23 && conNivel && azar.chance(I.chanceSub23)) elegidas.push('sub23');
  if (conNivel && (azar.chance(I.chanceTodoCompetidor) || !elegidas.length)) elegidas.push('tc');
  return [...new Set(elegidas)].slice(0, op.maximo);
}

/**
 * Categoría de dobles de un jugador: la de menores si le da la edad (en los Grand Prix y los Challenger, no si juega Sub-23 o Todo
 * Competidor individual); un adulto, la Senior de su edad si el torneo la tiene y no tiene nivel para el Todo
 * Competidor; los demás, Todo Competidor si tienen el nivel. null: no juega dobles.
 * @param {object} op `categorias`: las del individual en las que se anotó
 */
function categoriaDeDobles(j, { ficha, semana, categorias = [] }) {
  const edad = edadDeTemporada(j.edad, semana);
  const juegaTc = categorias.some((c) => c === 'tc' || c === 'sub23');
  const menores = ficha.dobles.menores.find((base) => puedeJugarCategoria(base, edad));
  if (menores && !(ficha.doblesSub13SinTodoCompetidor && juegaTc)) return `${menores}-${j.sexo}`;
  const nivelTc = ficha.dobles.todoCompetidor && nivelGeneral(j) >= I.nivelDoblesTodoCompetidor;
  const senior = (ficha.dobles.senior?.[j.sexo] ?? []).filter((desde) => edad + 1 >= desde).at(-1);
  if (senior && !nivelTc) return `senior${senior}-${j.sexo}`;
  return nivelTc ? `tc-${j.sexo}` : null;
}

/**
 * La categoría de dobles que le toca a un jugador en un torneo según las categorías individuales que elija, o por qué no puede (para la
 * inscripción del usuario; en el torneo juega con su pareja elegida o, si no tiene, con la que le arma `armarParejas`).
 * @returns {{ clave: string|null, nombre: string|null, motivo: string|null }|null} null si el torneo no tiene dobles
 */
export function doblesDelTorneo(jugador, semana, tipo, categorias = []) {
  const ficha = TORNEOS_ABIERTOS[tipo];
  if (!ficha.dobles) return null;
  const clave = categoriaDeDobles(jugador, { ficha, semana, categorias });
  if (clave) return { clave, nombre: categoriasDeDobles(ficha).find((c) => c.clave === clave).nombre, motivo: null };
  const porElTc = ficha.doblesSub13SinTodoCompetidor && categoriaDeDobles(jugador, { ficha, semana });
  return { clave: null, nombre: null, motivo: porElTc ? 'Quien juega dobles de menores acá no puede jugar Sub-23 ni Todo Competidor en individual' : 'Todavía no tenés nivel para el dobles Todo Competidor' };
}

/** Si dos jugadores tienen la misma categoría de dobles en alguno de los torneos abiertos (según su edad y su nivel). */
export function compartenDobles(a, b, semana) {
  return Object.values(TORNEOS_ABIERTOS).some((ficha) => {
    const clave = ficha.dobles && categoriaDeDobles(a, { ficha, semana });
    return clave && clave === categoriaDeDobles(b, { ficha, semana });
  });
}

/** Una pareja del torneo; si son de dos afiliadas, de ninguna. */
function crearPareja(id, pareja) {
  const afiliadas = new Set(pareja.map(afiliadaDelJugador));
  return crearEntidad(id, afiliadas.size === 1 ? afiliadaDelJugador(pareja[0]) : null, pareja);
}

/** Parejas de cada categoría: cada uno con la mejor pareja disponible (rating con ruido), de cualquier afiliada. */
function armarParejas(jugadores, categoriaDe, azar) {
  const porCategoria = {};
  for (const j of jugadores) {
    const clave = categoriaDe(j);
    if (clave) (porCategoria[clave] ??= []).push(j);
  }
  const dobles = {};
  for (const [clave, lista] of Object.entries(porCategoria)) {
    const orden = lista.map((j) => ({ j, valor: j.elo + azar.normal(0, I.ruidoParejas) })).sort((a, b) => b.valor - a.valor).map((x) => x.j);
    for (let i = 0; i + 1 < orden.length; i += 2) {
      (dobles[clave] ??= []).push(crearPareja(`abierto-${clave}-${i / 2 + 1}`, [orden[i], orden[i + 1]]));
    }
  }
  return dobles;
}

/** Cada campeón (jugador o integrante de la pareja) suma un título del torneo (historial.titulosAbiertos[tipo]). */
function anotarTitulos(competencias, anotados, tipo) {
  const porId = new Map(anotados.map((j) => [j.id, j]));
  for (const c of competencias) {
    const campeon = c.podio?.find((p) => p.puesto === 'Campeón');
    for (const id of campeon?.ids ?? []) {
      const { historial } = porId.get(id);
      historial.titulosAbiertos[tipo] = (historial.titulosAbiertos[tipo] ?? 0) + 1;
    }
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
