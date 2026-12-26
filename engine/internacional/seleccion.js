// Selección Argentina (v0.21; registro del proyecto: Decisiones, 11/12/2026). Reglamento FATM de Selectivos 2026:
// - Categorías Sub-11, Sub-13, Sub-15, Sub-19 y Mayores, por rama, con sus plazas (data/internacional/seleccion.js).
// - Cada categoría juega sus selectivos en su fecha y arma la Selección del año siguiente: pases directos (oro o
//   plata individual en el Sudamericano o el Panamericano del año), 8 convocados (los primeros del Ranking Nacional y los
//   que elige el cuerpo técnico; la lista se cierra unas semanas antes, con sus reservas para los que no puedan ir: v0.109.0)
//   y hasta 3 selectivos por eliminación simple, partido por partido. El que gana clasifica; los puntos acumulados dan la última plaza y los suplentes.
// - Un jugador puede ir a los selectivos de varias categorías y quedar en varias selecciones. Si dos categorías
//   juegan el mismo torneo, el cuerpo técnico decide en cuál juega (el jugador del usuario elige él).
// - La Selección es la que sale al circuito, al Mundial y a los Juegos Olímpicos (engine/internacional/mundoExterior.js)
//   y a los torneos continentales (engine/internacional/continental.js).
// Al crear el mundo no hubo selectivos: el cuerpo técnico arma la Selección de ese año y la del anterior.

import { CATEGORIAS_SELECCION, SELECTIVOS, CUERPO_TECNICO } from '../../data/internacional/seleccion.js';
import { RATING_FATM } from '../../data/rankingNacional.js';
import { semanaDeFecha } from '../../data/calendario.js';
import { nivelGeneral, estaDeViaje } from '../jugador.js';
import { crearFuncionJugar, jugarLlave } from '../torneos.js';
import { ratingParaSembrar } from '../nacional/ratingFatm.js';
import { tablaDelRanking } from '../nacional/rankingNacional.js';
import { juegaFederacion } from '../tmt.js';
import { ordenDeSiembra } from './torneoResumido.js';

export const CATEGORIAS = Object.keys(CATEGORIAS_SELECCION);
const RAMAS = ['m', 'f'];
const NOMBRE_RAMA = { m: 'Caballeros', f: 'Damas' };
// Años de Selección y de pases directos que se guardan, y selectivos del historial.
const ANIOS_GUARDADOS = 3;
const SELECTIVOS_GUARDADOS = 40;

/** Semana del selectivo de cada categoría (las fechas se repiten cada año). */
const SEMANA_DEL_SELECTIVO = Object.fromEntries(CATEGORIAS.map((c) => [c, semanaDeFecha(`2026-${CATEGORIAS_SELECCION[c].fecha}`)]));

/** La categoría de la Selección que juega una lista de un torneo del circuito (el Sub-17 juega en la Sub-19). */
export function categoriaDeSeleccionDeLista(lista) {
  return lista === 'sub17' ? 'sub19' : lista;
}

/** Semana del selectivo de una categoría (se repite cada año). */
export function semanaDelSelectivo(categoria) {
  return SEMANA_DEL_SELECTIVO[categoria];
}

export function crearEstadoSeleccion() {
  return {
    porAnio: {}, // año → clave (ver claveSeleccion) → { titulares: [ids], suplentes: [ids], directos: [ids] }
    pasesDirectos: {}, // año → clave → [ids]: oro o plata individual ese año (para la Selección del siguiente)
    convocatorias: {}, // clave → la lista de su último selectivo (ver cerrarConvocatoria)
    selectivos: [], // los últimos jugados (ver jugarSelectivo)
  };
}

/** Clave de una selección: categoría y rama ('sub15-m'). */
export function claveSeleccion(categoria, sexo) {
  return `${categoria}-${sexo}`;
}

/** Si alguien con esa edad (la del año de los eventos) entra en la categoría. */
export function entraEnCategoria(edadDelAnio, categoria) {
  const maxima = CATEGORIAS_SELECCION[categoria].edadMaxima;
  return maxima === null || edadDelAnio <= maxima;
}

/**
 * Jugadores argentinos que pueden ser de la Selección: federados del mundo del juego, los de los padrones de las
 * otras afiliadas y el del usuario (si se pasa).
 */
export function jugadoresArgentinos(mundo, jugadorUsuario = null) {
  return [
    ...mundo.jugadores.filter((j) => !j.retirado && j.esNpc && juegaFederacion(j)),
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores.filter((j) => !j.retirado)),
    ...(jugadorUsuario && !jugadorUsuario.retirado ? [jugadorUsuario] : []),
  ];
}

/** La selección de una categoría y rama en un año (null si no hay). */
export function seleccionDe(mundo, anio, categoria, sexo) {
  return mundo.internacional.seleccion.porAnio[anio]?.[claveSeleccion(categoria, sexo)] ?? null;
}

/** Los titulares de todas las selecciones de un año (cada uno una vez), sin el jugador del usuario. */
export function integrantesDeLaSeleccion(mundo, anio) {
  const ids = idsDeLaSeleccion(mundo, anio);
  return jugadoresArgentinos(mundo).filter((j) => ids.has(j.id));
}

/** Los ids de los titulares de la Selección de un año, en todas las categorías (el jugador del usuario incluido). */
export function idsDeLaSeleccion(mundo, anio) {
  const porAnio = mundo.internacional.seleccion.porAnio[anio] ?? {};
  return new Set(Object.values(porAnio).flatMap((s) => s.titulares));
}

/**
 * Arma la Selección de un año sin selectivos (al crear el mundo, o si a una categoría le falta): el cuerpo técnico
 * elige titulares y suplentes entre los que entran en la categoría ese año.
 */
export function armarSeleccionSinSelectivos(mundo, anio, azar) {
  const estado = mundo.internacional.seleccion;
  const delAnio = (estado.porAnio[anio] ??= {});
  const pool = jugadoresArgentinos(mundo);
  for (const categoria of CATEGORIAS) {
    for (const sexo of RAMAS) {
      const clave = claveSeleccion(categoria, sexo);
      if (delAnio[clave]) continue;
      const edadEn = (j) => j.edad + (anio - mundo.anio);
      const elegidos = pool.filter((j) => j.sexo === sexo && entraEnCategoria(edadEn(j), categoria))
        .map((j) => ({ j, valor: valorParaElCuerpoTecnico(j, azar, { conPotencial: false }) }))
        .sort((a, b) => b.valor - a.valor)
        .map(({ j }) => j.id);
      const plazas = SELECTIVOS.plazas[categoria];
      delAnio[clave] = { titulares: elegidos.slice(0, plazas), suplentes: elegidos.slice(plazas, plazas + SELECTIVOS.suplentes), directos: [] };
    }
  }
}

/** Semana en que se cierra la lista de convocados al selectivo de una categoría (la que decide el técnico). */
export const semanaDeLaConvocatoria = (categoria) => SEMANA_DEL_SELECTIVO[categoria] - SELECTIVOS.semanasDeAnticipacion;

/** La lista de convocados al selectivo de este año, o null si todavía no se cerró. */
export function convocatoriaDe(mundo, categoria, sexo) {
  const convocatoria = mundo.internacional.seleccion.convocatorias?.[claveSeleccion(categoria, sexo)];
  return convocatoria?.anio === mundo.anio ? convocatoria : null;
}

/** Los que pueden jugar el selectivo de una categoría (arma la Selección del año que viene). */
const elegiblesParaElSelectivo = (mundo, categoria, sexo, jugadorUsuario) => jugadoresArgentinos(mundo, jugadorUsuario).filter((j) => j.sexo === sexo && entraEnCategoria(j.edad + 1, categoria));

/** El Ranking Nacional que convoca al selectivo de una categoría: los ids de los que pueden jugarlo, del primero al último (los que el año que viene se pasan de edad no cuentan). */
export function rankingQueConvoca(mundo, categoria, sexo, jugadorUsuario = null) {
  const elegibles = new Set(elegiblesParaElSelectivo(mundo, categoria, sexo, jugadorUsuario).map((j) => j.id));
  return tablaDelRanking(mundo.rankingNacional, `${CATEGORIAS_SELECCION[categoria].rankingNacional}-${sexo}`).map((f) => f.participante).filter((id) => elegibles.has(id));
}

/** Los que ya tienen su lugar por un oro o una plata del año, entre los elegibles. */
function pasesDirectosDe(mundo, categoria, sexo, porId) {
  const ids = mundo.internacional.seleccion.pasesDirectos[mundo.anio]?.[claveSeleccion(categoria, sexo)] ?? [];
  return ids.filter((id) => porId.has(id)).slice(0, SELECTIVOS.plazas[categoria]);
}

/**
 * Cierra las listas de los selectivos que se juegan dentro de unas semanas (llamar cada semana, antes de los torneos).
 * @param {object} [op.tecnico] ver jugarSelectivosDeLaSemana
 * @returns {Array<{ categoria, sexo }>} las que se cerraron
 */
export function cerrarConvocatoriasDeLaSemana(mundo, azar, { jugadorUsuario = null, tecnico = null } = {}) {
  const cerradas = CATEGORIAS.filter((c) => semanaDeLaConvocatoria(c) === mundo.semana).flatMap((categoria) => RAMAS.map((sexo) => ({ categoria, sexo })));
  for (const { categoria, sexo } of cerradas) cerrarConvocatoria({ mundo, categoria, sexo, azar, jugadorUsuario, tecnico });
  return cerradas;
}

/**
 * La lista de un selectivo: los primeros del Ranking Nacional y los que elige el cuerpo técnico, sin los pases directos ni los que
 * van a seguir lesionados. Queda guardada con las reservas, en orden, para cubrir a los que al final no puedan ir.
 * @returns {{ anio, ranking: Array<string>, directos: Array<string>, convocados: Array<string>, porRanking: number (cuántos entraron por
 *   el ranking: son los primeros), delTecnico: Array<string> (los que puso el usuario), reservas: Array<string> }}
 */
function cerrarConvocatoria({ mundo, categoria, sexo, azar, jugadorUsuario, tecnico }) {
  const clave = claveSeleccion(categoria, sexo);
  const elegibles = elegiblesParaElSelectivo(mundo, categoria, sexo, jugadorUsuario);
  const porId = new Map(elegibles.map((j) => [j.id, j]));
  const directos = pasesDirectosDe(mundo, categoria, sexo, porId);
  const ranking = rankingQueConvoca(mundo, categoria, sexo, jugadorUsuario);
  const vaALlegar = (j) => j && !directos.includes(j.id) && !((j.estado.lesion?.semanasRestantes ?? 0) > SELECTIVOS.semanasDeAnticipacion);
  const convocados = ranking.filter((id) => vaALlegar(porId.get(id))).slice(0, SELECTIVOS.porRanking);
  const porRanking = convocados.length;
  // Si el técnico es el usuario, elige primero a los suyos (los que puede convocar); lo que falte lo completa el cuerpo técnico.
  const pedidos = tecnico?.categoria === categoria ? tecnico.convocatorias[clave] ?? [] : [];
  const delTecnico = [...new Set(pedidos)].filter((id) => vaALlegar(porId.get(id)) && !convocados.includes(id)).slice(0, SELECTIVOS.convocados - porRanking);
  convocados.push(...delTecnico);
  const elCuerpoTecnico = comoLosVeElCuerpoTecnico(elegibles.filter((j) => vaALlegar(j) && !convocados.includes(j.id)), azar).map((j) => j.id);
  const faltan = SELECTIVOS.convocados - convocados.length;
  convocados.push(...elCuerpoTecnico.slice(0, faltan));
  const convocatoria = { anio: mundo.anio, ranking, directos, convocados, porRanking, delTecnico, reservas: elCuerpoTecnico.slice(faltan, faltan + SELECTIVOS.reservas) };
  (mundo.internacional.seleccion.convocatorias ??= {})[clave] = convocatoria;
  return convocatoria;
}

/** Un oro o plata individual de un argentino en un torneo con pase directo (para la Selección del año siguiente). */
export function registrarPaseDirecto(mundo, anio, categoria, sexo, id) {
  const pases = (mundo.internacional.seleccion.pasesDirectos[anio] ??= {});
  const lista = (pases[claveSeleccion(categoria, sexo)] ??= []);
  if (!lista.includes(id)) lista.push(id);
}

/** Si el usuario avisó que no va al selectivo de esa categoría. */
export const avisoQueNoVa = (inscripcion, categoria) => inscripcion?.noVa === true || Boolean(inscripcion?.noVa?.includes(categoria));

/**
 * Juega los selectivos de la semana (todas las categorías con fecha esta semana, en las dos ramas).
 * @param {object} [op.inscripcionUsuario] { noVa: [categorías] } a cuáles no quiere ir el jugador del usuario (`true`: a ninguno)
 * @param {object} [op.tecnico] el usuario como técnico de una categoría (v0.34): { categoria, convocatorias: { clave: [ids] } };
 *   en esa categoría elige a quiénes convoca en los lugares que no son del Ranking Nacional (al cerrar la lista)
 * @returns {Array} lo que devolvió cada selectivo (ver jugarSelectivo)
 */
export function jugarSelectivosDeLaSemana(mundo, azar, { jugadorUsuario = null, inscripcionUsuario = null, tecnico = null, jugarPartidoDe, decidirAbandono } = {}) {
  const resultados = [];
  for (const categoria of CATEGORIAS) {
    if (SEMANA_DEL_SELECTIVO[categoria] !== mundo.semana) continue;
    for (const sexo of RAMAS) {
      resultados.push(jugarSelectivo({ mundo, categoria, sexo, azar, jugadorUsuario, inscripcionUsuario, tecnico, jugarPartidoDe, decidirAbandono }));
    }
  }
  const estado = mundo.internacional.seleccion;
  // Los partidos del usuario van en el resultado de la semana (para su historial) pero no en lo que el mundo guarda de cada selectivo.
  estado.selectivos.push(...resultados.map(({ partidosDelUsuario, ...delMundo }) => delMundo));
  if (estado.selectivos.length > SELECTIVOS_GUARDADOS) estado.selectivos.splice(0, estado.selectivos.length - SELECTIVOS_GUARDADOS);
  return resultados;
}

/**
 * Selectivo de una categoría y rama: arma la selección del año siguiente.
 * @returns {{ categoria, sexo, anio, nombre, directos, convocados, delTecnico (los que puso el usuario), selectivos: Array<{ campeonId, resultados }>,
 *   puntos: Array<{ id, puntos }>, titulares, suplentes, jugaron: Array<string>, partidosDelUsuario: Array }}
 *   anio: el de la selección que arma; jugaron: ids de quienes jugaron algún partido; partidosDelUsuario: los de él, si jugó (no se guardan en el mundo)
 */
function jugarSelectivo({ mundo, categoria, sexo, azar, jugadorUsuario, inscripcionUsuario, tecnico, jugarPartidoDe, decidirAbandono }) {
  const estado = mundo.internacional.seleccion;
  const anio = mundo.anio + 1;
  const clave = claveSeleccion(categoria, sexo);
  const nombre = `Selectivo ${CATEGORIAS_SELECCION[categoria].nombre} ${NOMBRE_RAMA[sexo]} ${mundo.anio}`;
  const elegibles = elegiblesParaElSelectivo(mundo, categoria, sexo, jugadorUsuario);
  const porId = new Map(elegibles.map((j) => [j.id, j]));
  const directos = pasesDirectosDe(mundo, categoria, sexo, porId);
  const plazas = SELECTIVOS.plazas[categoria] - directos.length;

  // Van los de la lista que se cerró unas semanas antes; en lugar de los que ahora no pueden (o ya tienen su pase), las reservas.
  const convocatoria = convocatoriaDe(mundo, categoria, sexo) ?? cerrarConvocatoria({ mundo, categoria, sexo, azar, jugadorUsuario, tecnico });
  const puestoEnRanking = new Map(convocatoria.ranking.map((id, i) => [id, i + 1]));
  const puede = (j) => j && !directos.includes(j.id) && !j.estado.lesion && !estaDeViaje(j) && !(j === jugadorUsuario && avisoQueNoVa(inscripcionUsuario, categoria));
  const convocados = plazas > 0 ? [...convocatoria.convocados, ...convocatoria.reservas].map((id) => porId.get(id)).filter(puede).slice(0, SELECTIVOS.convocados) : [];
  // En las categorías con pocos chicos las reservas pueden no alcanzar: el cuerpo técnico completa con los que haya.
  const lugares = plazas > 0 ? SELECTIVOS.convocados - convocados.length : 0;
  if (lugares > 0) convocados.push(...comoLosVeElCuerpoTecnico(elegibles.filter((j) => puede(j) && !convocados.includes(j)), azar).slice(0, lugares));
  const delTecnico = convocatoria.delTecnico.filter((id) => convocados.some((j) => j.id === id));

  // Selectivos: con una plaza se juega uno; con más, uno menos que las plazas (hasta 3) y el resto por puntos.
  const cantidad = Math.min(plazas <= 1 ? plazas : plazas - 1, SELECTIVOS.maximoSelectivos);
  const puntos = new Map(convocados.map((j) => [j.id, 0]));
  const partidos = [];
  const clasificados = [];
  const jugados = [];
  const ordenar = (lista) => ordenarPorPuntos(lista, puntos, puestoEnRanking, partidos);
  for (let n = 0; n < cantidad; n++) {
    const quedan = convocados.filter((j) => !clasificados.includes(j));
    if (quedan.length === 0) break;
    if (quedan.length === 1) { clasificados.push(quedan[0]); break; }
    const sembrados = n === 0 ? [...quedan].sort((a, b) => ratingParaSembrar(b) - ratingParaSembrar(a)) : ordenar(quedan);
    const tamanio = 2 ** Math.ceil(Math.log2(sembrados.length));
    const entrantes = ordenDeSiembra(tamanio).map((s) => sembrados[s - 1] ?? null);
    const jugar = crearFuncionJugar({
      azar, nombre: `${nombre}, ${n + 1}º selectivo`, partidos, importante: true, jugarPartidoDe, decidirAbandono, ambito: 'nacional',
    });
    const llave = jugarLlave(entrantes, jugar, { mejorDeSegun: () => SELECTIVOS.mejorDe });
    clasificados.push(llave.campeon);
    for (const r of llave.resultados) puntos.set(r.id, puntos.get(r.id) + (SELECTIVOS.puntosPorRonda[r.nivel] ?? 0));
    jugados.push({ campeonId: llave.campeon.id, resultados: llave.resultados });
  }

  const restantes = ordenar(convocados.filter((j) => !clasificados.includes(j)));
  const porPuntos = Math.max(0, plazas - clasificados.length);
  const titulares = [...directos, ...clasificados.map((j) => j.id), ...restantes.slice(0, porPuntos).map((j) => j.id)];
  const suplentes = restantes.slice(porPuntos, porPuntos + SELECTIVOS.suplentes).map((j) => j.id);
  (estado.porAnio[anio] ??= {})[clave] = { titulares, suplentes, directos };
  limpiarAniosViejos(estado, anio);

  return {
    categoria, sexo, anio, nombre, directos, convocados: convocados.map((j) => j.id), delTecnico, selectivos: jugados,
    puntos: convocados.map((j) => ({ id: j.id, puntos: puntos.get(j.id) })).sort((a, b) => b.puntos - a.puntos),
    titulares, suplentes, jugaron: [...new Set(partidos.flatMap((p) => [p.aId, p.bId]))],
    partidosDelUsuario: jugadorUsuario ? partidos.filter((p) => p.aId === jugadorUsuario.id || p.bId === jugadorUsuario.id) : [],
  };
}

/**
 * Orden por puntos acumulados en los selectivos, con los desempates del reglamento: entre dos empatados, el partido
 * entre ellos (el último) y después el Ranking Nacional; entre tres o más, el Ranking Nacional. Sin ranking, el Rating
 * FATM.
 */
function ordenarPorPuntos(lista, puntos, puestoEnRanking, partidos) {
  const puesto = (j) => puestoEnRanking.get(j.id) ?? Infinity;
  const ordenados = [...lista].sort((a, b) => puntos.get(b.id) - puntos.get(a.id) || puesto(a) - puesto(b) || ratingParaSembrar(b) - ratingParaSembrar(a));
  for (let i = 0; i < ordenados.length; i++) {
    const empatados = ordenados.filter((j) => puntos.get(j.id) === puntos.get(ordenados[i].id));
    if (empatados.length !== 2 || empatados[0] !== ordenados[i]) continue;
    const [a, b] = empatados;
    const entreEllos = partidos.findLast((p) => [p.aId, p.bId].includes(a.id) && [p.aId, p.bId].includes(b.id) && !p.wo);
    if (entreEllos?.ganadorId === b.id) [ordenados[i], ordenados[i + 1]] = [b, a];
  }
  return ordenados;
}

function limpiarAniosViejos(estado, anio) {
  for (const registro of [estado.porAnio, estado.pasesDirectos]) {
    for (const a of Object.keys(registro)) if (Number(a) <= anio - ANIOS_GUARDADOS) delete registro[a];
  }
}

/** Los jugadores como los convocaría el cuerpo técnico, del mejor al peor. */
function comoLosVeElCuerpoTecnico(jugadores, azar) {
  return jugadores.map((j) => ({ j, valor: valorParaElCuerpoTecnico(j, azar, { conPotencial: true }) })).sort((a, b) => b.valor - a.valor).map(({ j }) => j);
}

/**
 * Lo que ve el cuerpo técnico de un jugador: su nivel, mezclado con su Rating FATM (pasado a niveles), el potencial de
 * los menores de 19 (techo por encima del nivel) y algo de criterio propio.
 */
function valorParaElCuerpoTecnico(j, azar, { conPotencial }) {
  const { pesoPotencial, pesoRating, ruido } = CUERPO_TECNICO;
  const nivel = nivelGeneral(j);
  const { base, porNivel } = RATING_FATM;
  // Sin Rating FATM (nunca jugó un torneo nacional), solo el nivel.
  const nivelPorRating = j.ratingFatm == null ? nivel : porNivel.nivelDesde + (j.ratingFatm - base) / porNivel.puntosPorNivel;
  const techos = Object.values(j.techos);
  const techo = techos.reduce((s, t) => s + t, 0) / techos.length;
  const potencial = conPotencial && j.edad < 19 ? Math.max(0, techo - nivel) * pesoPotencial : 0;
  return (1 - pesoRating) * nivel + pesoRating * nivelPorRating + potencial + azar.normal(0, ruido);
}

/**
 * Quiénes viajan a un torneo, por categoría y rama: los titulares disponibles y, en lugar de los que faltan, los
 * suplentes. Faltan los lesionados y quien está en dos categorías del mismo torneo en la que no juega: el cuerpo
 * técnico lo pone donde está más arriba en el orden (si empata, en la categoría más grande); el jugador del usuario
 * elige él (inscripcionUsuario.categoria) o no viaja (inscripcionUsuario.noViaja).
 * Si el usuario es el técnico de una categoría (v0.34: tecnico = { categoria, alineaciones: { clave: [ids] } }), la alineación
 * que armó manda en esa categoría: de titulares y suplentes disponibles, viajan los que puso, en su orden (el orden define
 * quién es A, las parejas de dobles y los mixtos); lo que falte lo completa el cuerpo técnico.
 * @returns {Object<string, Array>} clave → jugadores, en el orden de la selección
 */
export function delegacionParaElTorneo(mundo, { anio, categorias, jugadorUsuario = null, inscripcionUsuario = null, tecnico = null }) {
  const porId = new Map(jugadoresArgentinos(mundo, jugadorUsuario).map((j) => [j.id, j]));
  const disponible = (j) => j && !j.estado.lesion && !(j === jugadorUsuario && inscripcionUsuario?.noViaja);
  const claves = categorias.flatMap((c) => RAMAS.map((sexo) => ({ categoria: c, sexo, clave: claveSeleccion(c, sexo) })));
  const selecciones = new Map(claves.map(({ categoria, sexo, clave }) => [clave, seleccionDe(mundo, anio, categoria, sexo) ?? { titulares: [], suplentes: [] }]));

  // Dónde juega quien está en más de una categoría del torneo.
  const dondeJuega = new Map();
  for (const { categoria, clave } of claves) {
    const titulares = selecciones.get(clave).titulares;
    titulares.forEach((id, i) => {
      const lugar = i / Math.max(1, titulares.length);
      const actual = dondeJuega.get(id);
      const elegida = porId.get(id) === jugadorUsuario && inscripcionUsuario?.categoria;
      const mejor = !actual || (elegida ? elegida === categoria : lugar <= actual.lugar);
      if (mejor && !(elegida && actual?.categoria === elegida)) dondeJuega.set(id, { clave, categoria, lugar });
    });
  }

  const delegacion = {};
  const usados = new Set();
  for (const { categoria, clave } of claves) {
    const { titulares, suplentes } = selecciones.get(clave);
    const plazas = titulares.length;
    const lista = titulares.filter((id) => dondeJuega.get(id)?.clave === clave).map((id) => porId.get(id)).filter(disponible);
    for (const id of suplentes) {
      if (lista.length >= plazas) break;
      const j = porId.get(id);
      if (disponible(j) && !dondeJuega.has(id) && !usados.has(id)) lista.push(j);
    }
    const alineacion = tecnico?.categoria === categoria ? tecnico.alineaciones[clave] : null;
    const final = alineacion ? alinearComoPideElTecnico({ alineacion, lista, plazas, pool: [...titulares, ...suplentes], porId, disponible, juegaAca: (id) => !dondeJuega.has(id) || dondeJuega.get(id).clave === clave, usados }) : lista;
    final.forEach((j) => usados.add(j.id));
    delegacion[clave] = final;
  }
  return delegacion;
}

/** La alineación del técnico: los que puso (si pueden viajar y juegan en esta categoría) en su orden y, después, los que ya iban. */
function alinearComoPideElTecnico({ alineacion, lista, plazas, pool, porId, disponible, juegaAca, usados }) {
  const elegidos = [];
  for (const id of alineacion) {
    const j = porId.get(id);
    if (elegidos.length >= plazas) break;
    if (j && pool.includes(id) && disponible(j) && juegaAca(id) && !usados.has(id) && !elegidos.includes(j)) elegidos.push(j);
  }
  for (const j of lista) if (elegidos.length < plazas && !elegidos.includes(j)) elegidos.push(j);
  return elegidos;
}
