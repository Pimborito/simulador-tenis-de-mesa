// Mundo exterior: las selecciones de América, el resto del mundo, el circuito internacional (WTT, Copa del Mundo,
// Finals, Mundial, Juegos Olímpicos, continentales de los otros continentes y juveniles) y el ranking mundial.
// De Argentina juegan la Selección del año (engine/internacional/seleccion.js), el jugador del usuario y, en los WTT
// juveniles en Argentina, los chicos del Ranking Nacional. Los cuadros se juegan resumidos, salvo los del usuario y
// los WTT juveniles en Argentina, que van partido por partido (engine/internacional/wtt.js). Los continentales de
// América se juegan aparte (engine/internacional/continental.js).
// Al crear el mundo se simula el año anterior (calentamiento), así el ranking arranca lleno.

import { SELECCIONES_AMERICA, PAISES_RESTO, CONTINENTES } from '../../data/internacional/paises.js';
import {
  TIPOS_TORNEO_MAYORES, TIPOS_TORNEO_JUVENILES, CALENDARIO_MAYORES, CALENDARIO_JUVENILES, VIAJE, AUSENCIA_EN_TORNEOS_GRANDES,
  CATEGORIAS_WTT_JUVENILES, PRUEBAS_JUVENILES_COMPLETAS, ANOTADOS_FUERA_DE_LA_SELECCION,
} from '../../data/internacional/circuito.js';
import { PUNTOS_POR_TORNEO } from '../../data/internacional/rankingMundial.js';
import { PESO_CATEGORIA_NACIONAL, PESO_RANKING_JUVENIL } from '../../data/reputacion.js';
import { crearSelecciones, jugadoresDeSelecciones, cerrarAnioSelecciones } from './selecciones.js';
import {
  crearEstadoSeleccion, integrantesDeLaSeleccion, idsDeLaSeleccion, jugadoresArgentinos, claveSeleccion, categoriaDeSeleccionDeLista,
} from './seleccion.js';
import { crearRestoDelMundo, cerrarAnioRestoDelMundo } from './restoDelMundo.js';
import { crearEstadoEuropa, cerrarAnioEuropa } from './ligasEuropa.js';
import { jugarLlaveResumida } from './torneoResumido.js';
import { aplicarEfectosPartidoResumido } from '../partido/efectos.js';
import {
  crearEstadoRankingMundial, registrarResultadoMundial, recalcularRankingMundial, puestoMundial, LISTAS_RANKING,
} from './rankingMundial.js';
import { registrarResultadoInternacional, registrarTriunfo, reputacionPorPuesto } from '../reputacion.js';
import { nivelGeneral, estaDeViaje } from '../jugador.js';
import { SEMANAS_POR_ANIO, semanaDeFecha } from '../../data/calendario.js';
import {
  seJuegaCompleto, capacidadDelCuadroCompleto, argentinosFueraDeLaSeleccion, vistaArgentina, aplicarCupoArgentino,
  jugarSinglesCompleto, jugarMixtoCompleto, registrarSinglesCompleto, crearContextoCompleto, cerrarContextoCompleto, registrarViajes,
  nombreDeRama,
} from './wtt.js';

// Torneos guardados en el historial (los más recientes).
const TORNEOS_GUARDADOS = 300;
// Edad mínima para jugar el circuito de mayores.
const EDAD_MINIMA_MAYORES = 15;
// Rango de edades de cada categoría juvenil: la propia y hasta 3 años menos (cada chico juega su categoría y la de arriba).
const ANIOS_POR_CATEGORIA = 3;
const ARGENTINA_CLAVE = 'argentina';
// Puesto con el que se anotan quienes todavía no están en el ranking.
export const SIN_PUESTO = 9999;

export function crearEstadoInternacional(azar, { anio, semana = 1 }) {
  const resto = crearRestoDelMundo(azar);
  return {
    selecciones: crearSelecciones(azar),
    resto,
    ranking: crearEstadoRankingMundial(),
    torneos: [], // los últimos torneos resumidos (ver resumenDelTorneo)
    seleccion: crearEstadoSeleccion(), // la Selección Argentina (engine/internacional/seleccion.js)
    continentales: [], // los últimos torneos continentales de América (engine/internacional/continental.js)
    resultadosArgentinos: {}, // lo que sacó Argentina en cada torneo continental (engine/internacional/resultadosArgentinos.js)
    clasificadosMundialJuvenil: { anio: null, ids: [] }, // los de América, del Panamericano Juvenil del año
    europa: crearEstadoEuropa(azar, { anio, semana, resto }), // Mirandela y las ligas de Portugal y Francia; sus planteles son jugadores de `resto` (engine/internacional/ligasEuropa.js)
  };
}

/** Simula el año anterior al de la partida, para que el ranking mundial arranque con resultados. */
export function calentarMundoExterior(mundo, azar) {
  const anio = mundo.anio - 1;
  for (let semana = 1; semana <= SEMANAS_POR_ANIO; semana++) jugarSemanaInternacional(mundo, azar, { anio, semana, calentamiento: true });
}

/** Semana absoluta: para comparar fechas de distintos años. */
export function semanaAbsoluta(anio, semana) {
  return anio * SEMANAS_POR_ANIO + semana;
}

// El calendario con la semana de cada torneo (los de fecha real, por su fecha de 2026).
const CALENDARIO = [
  ...CALENDARIO_MAYORES.map((e) => ({ ...e, juvenil: false })),
  ...CALENDARIO_JUVENILES.map((e) => ({ ...e, juvenil: true })),
].map((e) => ({ ...e, semana: e.semana ?? semanaDeFecha(`2026-${e.fecha}`) }));
// Cada torneo tiene un id, el mismo todos los años (para anotarse): su tipo y su semana y, si ya hay otro del mismo tipo esa semana, también el continente.
for (const e of CALENDARIO) {
  const base = `${e.tipo}-${e.semana}`;
  e.id = CALENDARIO.some((otro) => otro.id === base) ? `${base}-${e.sede}` : base;
}

/** Torneos de afuera de una semana: [{ tipo, sede, juvenil, semana, ciudad?, pais?, nombre?, edicion? }]. */
export function torneosInternacionalesDeLaSemana(anio, semana) {
  return CALENDARIO.filter((e) => e.semana === semana && seJuegaElAnio(e, anio));
}

/**
 * Los torneos del año en los que se puede anotar el jugador del usuario (los que no son por selección), para la
 * pantalla: [{ id, nombre, semana, tipo, juvenil, sede, ciudad, pais, rankingMaximo }].
 */
export function torneosParaAnotarse(anio) {
  return CALENDARIO
    .filter((e) => seJuegaElAnio(e, anio))
    .filter((e) => !tipoDe(e).porSeleccion && !tipoDe(e).continental)
    .map((e) => ({ id: e.id, nombre: nombreDelTorneo(tipoDe(e), e, null), semana: e.semana, tipo: e.tipo, juvenil: e.juvenil, sede: e.sede, ciudad: e.ciudad ?? null, pais: e.pais ?? null, rankingMaximo: rankingMaximoDe(tipoDe(e)) }));
}

/** Los torneos de afuera del año por selección (el Mundial, los Juegos y el Mundial Juvenil), sin los continentales: los del calendario, con { nombre, maximoPorPais }. */
export function torneosPorSeleccion(anio) {
  return CALENDARIO
    .filter((e) => seJuegaElAnio(e, anio) && tipoDe(e).porSeleccion && !tipoDe(e).continental)
    .map((e) => ({ ...e, nombre: nombreDelTorneo(tipoDe(e), e, null), maximoPorPais: tipoDe(e).maximoPorPais }));
}

/**
 * Los torneos de afuera de una semana que puede mirar el técnico de una categoría: los que no son continentales (esos se
 * juegan aparte). [{ id, nombre, tipo, juvenil, porSeleccion, rankingMaximo, listas }]; listas: las categorías del torneo.
 */
export function torneosDeAfueraDeLaSemana(anio, semana) {
  return torneosInternacionalesDeLaSemana(anio, semana)
    .filter((e) => !tipoDe(e).continental)
    .map((e) => {
      const tipo = tipoDe(e);
      return {
        id: e.id, nombre: nombreDelTorneo(tipo, e, null), tipo: e.tipo, juvenil: e.juvenil, porSeleccion: Boolean(tipo.porSeleccion), rankingMaximo: rankingMaximoDe(tipo),
        listas: listasDelTorneo(e),
      };
    });
}

/**
 * Hasta qué puesto del ranking mundial se puede jugar un torneo por invitación (WTT Champions, Copa del Mundo y WTT Finals: van solo los primeros),
 * o null si se anota cualquiera o es por selección.
 */
export const rankingMaximoDe = (tipo) => (!tipo.porSeleccion && tipo.fuera === 0 ? tipo.interes[1] : null);

function seJuegaElAnio(e, anio) {
  return !e.cadaAnios || (anio >= e.desde && (anio - e.desde) % e.cadaAnios === 0);
}

/** El torneo del calendario con ese id, o null. */
export const torneoPorId = (id) => CALENDARIO.find((e) => e.id === id) ?? null;

export function tipoDe(torneo) {
  return (torneo.juvenil ? TIPOS_TORNEO_JUVENILES : TIPOS_TORNEO_MAYORES)[torneo.tipo];
}

/**
 * Juega los torneos de afuera de la semana y actualiza el ranking mundial.
 * @param {object} [op.inscripcionUsuario] { torneos: [id] (id del torneo) donde se anotó el usuario, noViaja: true si
 *   no quiere ir con la Selección esta semana }
 * @param {object} [op.tecnico] el usuario como técnico de una categoría (v0.35): { categoria, alineaciones: { clave: [ids] }, viajes:
 *   { id del torneo: [ids] } }; en los cuadros de su categoría, su alineación manda en el cupo y, en los torneos que no son por
 *   selección donde mandó una lista, van solo los que puso
 * @param {Array} [op.enviados] los alumnos que manda el usuario entrenador (v0.98): [{ alumnoId, torneoId }]; ver engine/entrenador/becas.js
 * @returns {Array} el resumen de cada cuadro jugado (ver resumenDelTorneo)
 */
export function jugarSemanaInternacional(mundo, azar, {
  anio = mundo.anio, semana = mundo.semana, calentamiento = false, jugadorUsuario = null, inscripcionUsuario = null, tecnico = null, enviados = [], jugarPartidoDe, decidirAbandono,
} = {}) {
  const estado = mundo.internacional;
  const torneos = torneosInternacionalesDeLaSemana(anio, semana);
  const ahora = semanaAbsoluta(anio, semana);
  const jugados = [];
  if (torneos.length) {
    const usuario = calentamiento ? null : jugadorUsuario;
    const semanaDeJuego = {
      mundo, azar, anio, semana, ahora, calentamiento, jugadorUsuario: usuario, inscripcionUsuario, tecnico: calentamiento ? null : tecnico, enviados, jugarPartidoDe, decidirAbandono,
      vista: participantesDelCircuito(mundo, anio),
      idsSeleccion: idsDeLaSeleccion(mundo, anio),
    };
    for (const torneo of torneos) jugados.push(...jugarTorneo(torneo, semanaDeJuego));
    estado.torneos.push(...jugados.map(({ partidosDelUsuario, enviados: _, ...delMundo }) => delMundo));
    if (estado.torneos.length > TORNEOS_GUARDADOS) estado.torneos.splice(0, estado.torneos.length - TORNEOS_GUARDADOS);
  }
  recalcularRankingMundial(estado.ranking, ahora, datosParaElRanking(mundo, jugadorUsuario));
  return jugados;
}

/**
 * Un torneo de la semana: cada categoría y rama (y continente, en los continentales de los otros) por separado,
 * resumido o partido por partido; después, el mixto de los juveniles completos y los viajes de los argentinos.
 */
function jugarTorneo(torneo, s) {
  const { mundo, azar, anio, semana, ahora, calentamiento, jugadorUsuario, idsSeleccion, tecnico } = s;
  const estado = mundo.internacional;
  const tipo = tipoDe(torneo);
  const completo = !calentamiento && seJuegaCompleto(torneo, tipo);
  const local = torneo.pais === ARGENTINA_CLAVE;
  const listas = listasDelTorneo(torneo);
  // Los continentales de América se juegan aparte, partido por partido (salvo en el año de calentamiento).
  const aparte = calentamiento ? [] : tipo.aparte ?? [];
  const continentes = torneo.sede === 'todos' ? Object.keys(CONTINENTES).filter((c) => !aparte.includes(c)) : [null];
  const entra = puedeEntrarAlTorneo(mundo, tipo, anio);
  const vista = [...s.vista, ...participantesArgentinosExtra(torneo, tipo, s, completo)];
  // Un argentino que ya está de viaje esta semana (otro torneo, un continental) no puede ir.
  const libre = (p) => p.pais !== ARGENTINA_CLAVE || !estaDeViaje(p.jugador);
  let contexto = null; // se arma con el primer cuadro partido por partido
  const contextoCompleto = () => contexto ??= crearContextoCompleto(s);
  const jugados = [];
  const viajeros = new Set();

  for (const lista of listas) {
    const categoria = torneo.juvenil ? CATEGORIAS_WTT_JUVENILES[lista] : null;
    const listaMundial = torneo.juvenil ? categoria.listaMundial : 'mayores';
    const delMixto = {};
    let algunoCompleto = false;
    for (const sexo of ['m', 'f']) {
      for (const continente of continentes) {
        const pool = vista.filter((p) => p.sexo === sexo && entraEnLista(p, lista) && (!continente || p.continente === continente) && entra(p) && libre(p));
        const puestoMundialDe = (p) => (listaMundial ? puestoMundial(estado.ranking, listaMundial, p.id) : null);
        const puestoDe = calentamiento ? puestosProvisionales(pool) : (p) => puestoMundialDe(p) ?? SIN_PUESTO;
        // Si el usuario dirige esta categoría: su alineación ordena el cupo y, donde mandó una lista de viaje, van solo los que puso.
        const delTecnico = tecnico?.categoria === categoriaDeSeleccionDeLista(lista) ? tecnico : null;
        const ordenDelTecnico = delTecnico ? new Map((delTecnico.alineaciones[claveSeleccion(delTecnico.categoria, sexo)] ?? []).map((id, i) => [id, i])) : null;
        const viajan = delTecnico && !tipo.porSeleccion && delTecnico.viajes[torneo.id] ? new Set(delTecnico.viajes[torneo.id]) : null;
        const anotados = inscribir(tipo, torneo, pool, puestoDe, azar, viajan);
        const inscriptos = aplicarCupoArgentino(anotados, { mundo, lista, sexo, local, juvenil: torneo.juvenil, idsSeleccion, puestoMundialDe, ordenDelTecnico });
        const delCuadro = inscriptos.slice(0, capacidadDelCuadroCompleto(tipo, torneo.juvenil));
        const conUsuario = delCuadro.some((p) => p.esUsuario);
        const conEnviado = delCuadro.some((p) => p.enviado);
        const nombre = nombreDelCuadro(tipo, torneo, continente, lista, sexo);
        let resumen = null;
        if (completo || conUsuario || conEnviado) {
          if (delCuadro.length >= 2) {
            const r = jugarSinglesCompleto({ tipo, juvenil: torneo.juvenil, inscriptos: delCuadro, puestoDe, nombre, contexto: contextoCompleto() });
            registrarSinglesCompleto({ ranking: estado.ranking, tipo, lista: listaMundial, inscriptos: delCuadro, rondas: r.rondas, semana: ahora, nombre });
            const porId = new Map(delCuadro.map((p) => [p.id, p]));
            resumen = resumenDelTorneo({ nombre, tipo: torneo.tipo, lista, sexo, inscriptos: delCuadro, rondas: r.rondas, campeon: porId.get(r.campeonId) });
            Object.assign(resumen, { completo: true, partidos: r.partidos });
            // Los partidos del usuario van en el resumen de la semana (para su historial) pero no en lo que el mundo guarda de cada torneo (ver jugarSemanaInternacional).
            const delUsuario = delCuadro.find((p) => p.esUsuario);
            if (delUsuario) resumen.partidosDelUsuario = r.jugados.filter((x) => x.aId === delUsuario.jugador.id || x.bId === delUsuario.jugador.id);
            delMixto[sexo] = delCuadro;
            algunoCompleto = true;
          }
        } else if (listaMundial && inscriptos.length >= 2) {
          // Resumido: solo las categorías con ranking mundial.
          const delResumido = inscriptos.slice(0, tipo.cuadro);
          resumen = jugarCuadro({ estado, tipo, claveTipo: torneo.tipo, lista, sexo, inscriptos: delResumido, puestoDe, azar, semana: ahora, nombre, conEfectos: !calentamiento });
          delMixto[sexo] = delResumido;
        }
        const anotadoElUsuario = pool.some((p) => p.esUsuario);
        if (resumen) {
          resumen.anio = anio;
          resumen.semana = semana;
          if (anotadoElUsuario) resumen.usuario = { torneoId: torneo.id, entro: conUsuario, motivo: conUsuario ? null : motivoDeQuedarAfuera(tipo, anotados, inscriptos, (p) => p.esUsuario) };
          resumen.enviados = pool.filter((p) => p.enviado).map(({ id }) => {
            const entro = delCuadro.some((p) => p.id === id);
            return { id, torneoId: torneo.id, entro, motivo: entro ? null : motivoDeQuedarAfuera(tipo, anotados, inscriptos, (p) => p.id === id), ronda: resumen.argentinos.find((a) => a.id === id)?.ronda ?? null };
          });
          for (const p of delMixto[sexo] ?? []) if (p.pais === ARGENTINA_CLAVE) viajeros.add(p.jugador);
          jugados.push(resumen);
        }
      }
    }
    // Mixto: en los juveniles que se jugaron partido por partido (alguna de las dos ramas).
    if (algunoCompleto && PRUEBAS_JUVENILES_COMPLETAS.mixtoEn.includes(lista) && delMixto.m && delMixto.f) {
      const nombre = `${nombreDelTorneo(tipo, torneo, null)}, Dobles mixto ${categoria.nombre}`;
      const r = jugarMixtoCompleto({ lista, hombres: delMixto.m, mujeres: delMixto.f, nombre, contexto: contextoCompleto(), clave: torneo.id });
      if (r) jugados.push(resumenDelMixto({ nombre, tipo: torneo.tipo, lista, anio, semana, resultado: r }));
    }
  }
  if (contexto) cerrarContextoCompleto(contexto);
  if (!calentamiento && viajeros.size) {
    registrarViajes({ viajeros, torneo, nombre: nombreDelTorneo(tipo, torneo, null), porSeleccion: Boolean(tipo.porSeleccion), idsSeleccion, jugadorUsuario, anio, semana });
  }
  return jugados;
}

/**
 * Por qué uno que se anotó (el usuario o un alumno que él manda) no entró: no lo eligieron (torneos por selección), le falta ranking (torneos por invitación), el cupo de la FATM o el
 * cuadro lleno (su ranking no alcanzó).
 */
function motivoDeQuedarAfuera(tipo, anotados, inscriptos, esEl) {
  if (!anotados.some(esEl)) return tipo.porSeleccion ? 'noLoEligieron' : 'sinRanking';
  return inscriptos.some(esEl) ? 'cuadroLleno' : 'cupoArgentino';
}

/**
 * Los argentinos que se suman al circuito en un torneo: el jugador del usuario (si se anotó, o si la Selección lo
 * lleva a un torneo por selección), los alumnos que manda el usuario entrenador y, en los WTT juveniles en Argentina, los
 * chicos de fuera de la Selección.
 */
function participantesArgentinosExtra(torneo, tipo, s, completo) {
  const { mundo, jugadorUsuario, inscripcionUsuario, idsSeleccion, enviados } = s;
  const van = new Set(enviados.filter((e) => e.torneoId === torneo.id && !idsSeleccion.has(e.alumnoId)).map((e) => e.alumnoId));
  const extra = van.size ? mundo.jugadores.filter((j) => van.has(j.id)).map((j) => vistaArgentina(j, { enviado: true })) : [];
  if (jugadorUsuario && !jugadorUsuario.retirado) {
    const anotado = !tipo.porSeleccion && (inscripcionUsuario?.torneos ?? []).includes(torneo.id);
    const convocado = tipo.porSeleccion && idsSeleccion.has(jugadorUsuario.id) && !inscripcionUsuario?.noViaja;
    if (anotado || convocado) extra.push(vistaArgentina(jugadorUsuario, { esUsuario: true }));
  }
  if (completo) extra.push(...argentinosFueraDeLaSeleccion(mundo, { argentinos: jugadoresArgentinos(mundo), idsSeleccion, jugadorUsuario }).filter((p) => !van.has(p.id)));
  return extra;
}

/** Recalcula el ranking mundial sin jugar nada (por ejemplo, después de los retiros de fin de año). */
export function actualizarRankingMundial(mundo, jugadorUsuario = null) {
  recalcularRankingMundial(mundo.internacional.ranking, semanaAbsoluta(mundo.anio, mundo.semana), datosParaElRanking(mundo, jugadorUsuario));
}

/** Fin de año de afuera: las selecciones y el resto del mundo progresan, se retiran y se renuevan. */
export function cerrarAnioInternacional(mundo, azar) {
  cerrarAnioSelecciones(mundo.internacional.selecciones, azar);
  const retirados = cerrarAnioRestoDelMundo(mundo.internacional.resto, azar);
  cerrarAnioEuropa(mundo, azar, retirados);
}

/** Todos los jugadores de afuera (selecciones de América y resto del mundo). */
export function jugadoresDeAfuera(mundo) {
  return [...jugadoresDeSelecciones(mundo.internacional.selecciones), ...mundo.internacional.resto.jugadores];
}

/**
 * En los torneos donde un continente manda a los clasificados en su continental (el Mundial Juvenil), de ese
 * continente entran solo ellos, si ya se jugó el continental del año.
 */
export function puedeEntrarAlTorneo(mundo, tipo, anio) {
  const clasificados = mundo.internacional.clasificadosMundialJuvenil;
  if (!tipo.clasificanEnElContinental || clasificados.anio !== anio) return () => true;
  const ids = new Set(clasificados.ids);
  return (p) => !tipo.clasificanEnElContinental.includes(p.continente) || ids.has(p.id);
}

/**
 * Quienes juegan el circuito, como los ve el circuito: { jugador, id, sexo, edad, nivel, pais, continente, actividad }.
 * Los argentinos son los de la Selección del año.
 */
export function participantesDelCircuito(mundo, anio = mundo.anio) {
  const vista = [];
  for (const j of mundo.internacional.resto.jugadores) {
    const pais = PAISES_RESTO[j.pais];
    vista.push({ jugador: j, id: j.id, sexo: j.sexo, edad: j.edad, nivel: j.nivel, pais: j.pais, continente: pais.continente, actividad: pais.actividad });
  }
  for (const j of jugadoresDeSelecciones(mundo.internacional.selecciones)) {
    vista.push({ jugador: j, id: j.id, sexo: j.sexo, edad: j.edad, nivel: nivelGeneral(j), pais: j.pais, continente: 'america', actividad: SELECCIONES_AMERICA[j.pais].actividad });
  }
  for (const j of integrantesDeLaSeleccion(mundo, anio)) {
    vista.push(vistaArgentina(j));
  }
  return vista;
}

/** Las categorías de un torneo: 'mayores' o las juveniles que tenga. */
export const listasDelTorneo = (torneo) => (torneo.juvenil ? tipoDe(torneo).categorias ?? Object.keys(CATEGORIAS_WTT_JUVENILES) : ['mayores']);

export function entraEnLista(p, lista) {
  if (lista === 'mayores') return p.edad >= EDAD_MINIMA_MAYORES;
  const { edadMaxima } = CATEGORIAS_WTT_JUVENILES[lista];
  return p.edad <= edadMaxima && p.edad >= edadMaxima - ANIOS_POR_CATEGORIA;
}

/** En el calentamiento todavía no hay ranking: el puesto sale del nivel. */
function puestosProvisionales(pool) {
  const orden = new Map([...pool].sort((a, b) => b.nivel - a.nivel).map((p, i) => [p.id, i + 1]));
  return (p) => orden.get(p.id);
}

/**
 * Quiénes se anotan en un cuadro, ordenados por ranking (sin cortar al tamaño del cuadro). Por selección: los mejores
 * de cada país; si no, cada uno según su interés (el usuario, si se anotó, siempre). Con `viajan` (los ids que mandó el técnico
 * del usuario), los argentinos de la Selección van solo si están ahí.
 */
function inscribir(tipo, torneo, pool, puestoDe, azar, viajan = null) {
  const porPuesto = (a, b) => puestoDe(a) - puestoDe(b) || b.nivel - a.nivel;
  if (tipo.porSeleccion) return inscribirPorSeleccion(tipo, [...pool].sort(porPuesto), azar);
  const leDaElRanking = (p) => puestoDe(p) <= (rankingMaximoDe(tipo) ?? Infinity);
  const anotados = pool.filter((p) => {
    if (p.esUsuario || p.enviado) return leDaElRanking(p);
    if (viajan && p.pais === ARGENTINA_CLAVE && !p.fueraDeLaSeleccion) return viajan.has(p.id) && leDaElRanking(p);
    return azar.chance(chanceDeAnotarse(tipo, torneo, p, puestoDe(p)));
  });
  return anotados.sort(porPuesto);
}

/** Con qué chance se anota a un torneo un jugador del circuito, según su puesto y dónde se juega. */
export function chanceDeAnotarse(tipo, torneo, p, puesto) {
  if (p.fueraDeLaSeleccion) return ANOTADOS_FUERA_DE_LA_SELECCION.chance;
  const [desde, hasta, interes] = tipo.interes;
  let chance = (puesto >= desde && puesto <= hasta ? interes : tipo.fuera) * p.actividad;
  if (torneo.sede === p.continente) chance *= VIAJE.mismoContinente;
  else if (!VIAJE.sinRecorte.includes(torneo.tipo)) {
    const { desdeAmerica, haciaAmerica, otros } = VIAJE.afuera;
    chance *= p.continente === 'america' ? desdeAmerica : torneo.sede === 'america' ? haciaAmerica : otros;
  }
  return Math.min(VIAJE.chanceMaxima, chance);
}

/** Por selección: cupos de cada continente primero (si los hay) y después los mejores, con tope por país. */
function inscribirPorSeleccion(tipo, ordenados, azar) {
  const presentes = ordenados.filter((p) => p.esUsuario || !azar.chance(AUSENCIA_EN_TORNEOS_GRANDES));
  const porPais = new Map();
  const elegidos = new Set();
  const elegir = (p) => {
    if (elegidos.size >= tipo.cuadro || elegidos.has(p) || (porPais.get(p.pais) ?? 0) >= tipo.maximoPorPais) return;
    elegidos.add(p);
    porPais.set(p.pais, (porPais.get(p.pais) ?? 0) + 1);
  };
  for (const [continente, cupos] of Object.entries(tipo.cuposContinentales ?? {})) {
    const antes = elegidos.size;
    for (const p of presentes) {
      if (elegidos.size - antes >= cupos) break;
      if (p.continente === continente) elegir(p);
    }
  }
  for (const p of presentes) elegir(p);
  return presentes.filter((p) => elegidos.has(p));
}

/**
 * Juega un cuadro: puntos del ranking mundial, fama por los resultados y por los triunfos sobre famosos y, a los
 * jugadores completos, los efectos de cada partido (aplicarEfectosPartidoResumido).
 * @param {boolean} conEfectos si los partidos cansan y cuentan para el ELO y la experiencia (no en el calentamiento)
 */
function jugarCuadro({ estado, tipo, claveTipo, lista, sexo, inscriptos, puestoDe, azar, semana, nombre, conEfectos }) {
  const ordenados = [...inscriptos].sort((a, b) => puestoDe(a) - puestoDe(b) || b.nivel - a.nivel);
  const { rondas, partidos, campeonId } = jugarLlaveResumida(ordenados.map((p) => ({ id: p.id, nivel: p.nivel })), azar);
  const tabla = PUNTOS_POR_TORNEO[tipo.puntos];
  const porId = new Map(inscriptos.map((p) => [p.id, p]));
  for (const p of inscriptos) {
    const ronda = rondas.get(p.id);
    const puntos = tabla[ronda - 1] ?? 0;
    registrarResultadoMundial(estado.ranking, lista, p.id, { puntos, semana, continental: Boolean(tipo.continental), evento: nombre });
    registrarResultadoInternacional(p.jugador, { puntos, tipoPuntos: tipo.puntos, puesto: ronda });
  }
  for (const { ganadorId, perdedorId } of partidos) {
    const [ganador, perdedor] = [porId.get(ganadorId), porId.get(perdedorId)];
    registrarTriunfo(ganador.jugador, perdedor.jugador, 'internacional');
    if (conEfectos) aplicarEfectosPartidoResumido(ganador, perdedor);
  }
  return resumenDelTorneo({ nombre, tipo: claveTipo, lista, sexo, inscriptos, rondas, campeon: porId.get(campeonId) });
}

/** Nombre de un torneo: con su ciudad si es de sede real (y la edición, si hay dos en el año); si no, el continente. */
function nombreDelTorneo(tipo, torneo, continente) {
  if (torneo.ciudad) return `${torneo.nombre ?? `${tipo.nombre} ${torneo.ciudad}`}${torneo.edicion ? ` ${torneo.edicion}` : ''}`;
  const lugar = CONTINENTES[continente ?? torneo.sede]?.nombre;
  return lugar ? `${tipo.nombre} (${lugar})` : tipo.nombre;
}

/** Nombre de un cuadro: el torneo, la categoría (juveniles) y la rama. */
function nombreDelCuadro(tipo, torneo, continente, lista, sexo) {
  const categoria = torneo.juvenil ? `${CATEGORIAS_WTT_JUVENILES[lista].nombre} ` : '';
  return `${nombreDelTorneo(tipo, torneo, continente)}, ${categoria}${nombreDeRama(sexo)}`;
}

/** Lo que queda de cada cuadro: campeón y cómo les fue a los argentinos (ronda null: quedó en la clasificación). */
function resumenDelTorneo({ nombre, tipo, lista, sexo, inscriptos, rondas, campeon }) {
  const ronda = (id) => { const r = rondas.get(id); return r == null || r > 90 ? null : r; };
  return {
    nombre, tipo, lista, sexo, inscriptos: inscriptos.length, completo: false,
    campeon: { id: campeon.id, nombre: campeon.jugador.nombre, pais: campeon.pais },
    argentinos: inscriptos.filter((p) => p.pais === ARGENTINA_CLAVE).map((p) => ({ id: p.id, nombre: p.jugador.nombre, ronda: ronda(p.id) })),
  };
}

/** Lo que queda de un mixto: el podio y las parejas argentinas. */
function resumenDelMixto({ nombre, tipo, lista, anio, semana, resultado }) {
  return {
    nombre, tipo, lista, sexo: null, prueba: 'mixto', anio, semana, completo: true, inscriptos: resultado.inscriptos, partidos: resultado.partidos,
    podio: resultado.podio, ...(resultado.partidosDelUsuario && { partidosDelUsuario: resultado.partidosDelUsuario }),
    argentinos: resultado.posiciones.filter((p) => p.afiliada === ARGENTINA_CLAVE).map((p) => ({ ids: p.ids, ronda: p.llave === 'A' ? p.nivel : null })),
  };
}

/**
 * Sexo y edad de cada jugador que puede figurar en el ranking mundial (los retirados ya no): los de afuera, los
 * argentinos (aunque hayan dejado la federación: sus puntos siguen hasta vencer) y el jugador del usuario.
 */
function datosParaElRanking(mundo, jugadorUsuario) {
  const datos = new Map();
  const argentinos = [
    ...mundo.jugadores.filter((j) => !j.retirado),
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores.filter((j) => !j.retirado)),
    ...(jugadorUsuario && !jugadorUsuario.retirado ? [jugadorUsuario] : []),
  ];
  for (const j of [...argentinos, ...jugadoresDeAfuera(mundo)]) datos.set(j.id, { sexo: j.sexo, edad: j.edad });
  return (id) => datos.get(id) ?? null;
}

/**
 * Lo que da hoy el ranking de cada ámbito a cada jugador, para la reputación (engine/reputacion.js): FeTeMBA (local),
 * Ranking Nacional (nacional, la categoría que más le da) y ranking mundial (internacional: mayores, o lo mejor de
 * las juveniles con su peso).
 * @returns {function(jugador): { local, nacional, internacional }}
 */
export function componentesDeRanking(mundo) {
  const nacional = new Map();
  for (const [categoria, tabla] of Object.entries(mundo.rankingNacional.tablas)) {
    const peso = PESO_CATEGORIA_NACIONAL.find(([prefijo]) => categoria.startsWith(prefijo))?.[1];
    if (!peso) continue;
    tabla.forEach((fila, i) => {
      const valor = peso * reputacionPorPuesto('nacional', i + 1);
      if (valor > (nacional.get(fila.participante) ?? 0)) nacional.set(fila.participante, valor);
    });
  }
  const ranking = mundo.internacional.ranking;
  const juveniles = LISTAS_RANKING.filter((l) => l !== 'mayores');
  return (j) => {
    const mayor = reputacionPorPuesto('internacional', puestoMundial(ranking, 'mayores', j.id));
    const juvenil = Math.max(0, ...juveniles.map((l) => reputacionPorPuesto('internacional', puestoMundial(ranking, l, j.id)))) * PESO_RANKING_JUVENIL;
    return {
      local: reputacionPorPuesto('local', j.federacion?.posicion),
      nacional: nacional.get(j.id) ?? 0,
      internacional: Math.max(mayor, juvenil),
    };
  };
}
