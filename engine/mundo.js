// Mundo vivo: clubes con profes, unos 800 jugadores que entrenan, crecen, compiten y se retiran.
// (diseño aprobado el 10/12/2026: Diseño del juego > Motor > Mundo vivo; Clubes, profes y geografía)

import { CLUBES, ESPECIALIDADES_PROFE, CARACTERES_PROFE, REPARTO_POR_NIVEL } from '../data/clubes.js';
import { NOMBRES, APELLIDOS } from '../data/nombres.js';
import { crearJugador, estaDeViaje, estaEnElPais, nivelGeneral, probabilidadRetiro, viajaConLaSeleccion } from './jugador.js';
import { crearPerfilTactico } from './partido/ia.js';
import { simularSemana, plantillaTipica } from './semana.js';
import { semanaDelJugador, revisarQuemarse, revisarFacultad } from './cuidado.js';
import { CHANCES_WO } from '../data/wo.js';
import { jugarFecha, frecuenciaTorneosInicial } from './circuito.js';
import { jugarGrandSlam } from './grandSlam.js';
import {
  asignarPerfilesIniciales, asignarPerfilNuevo, juegaFederacion, prepararTorneosTmt, jugarFinDeSemanaTmt, revisarPasesAFetemba,
} from './tmt.js';
import { crearCarreraCampeones, sumarTorneo, ordenFinal } from './carreraCampeones.js';
import { crearEstadoLiga, jugarFechaLiga } from './liga/liga.js';
import { crearEstadoCopa, jugarFechaCopa } from './copa/copa.js';
import { FOGUEO } from '../data/copa.js';
import { crearPadrones, cerrarAnioPadrones } from './nacional/padrones.js';
import { crearEstadoNacional, jugarCampeonatoArgentino } from './nacional/campeonato.js';
import { crearEstadoTorneosAbiertos, jugarTorneoAbierto } from './nacional/torneoAbierto.js';
import { TORNEOS_ABIERTOS } from '../data/torneosAbiertos.js';
import { SUPER_SERIES_REGIONALES } from '../data/rankingNacional.js';
import { asignarRatingsIniciales } from './nacional/ratingFatm.js';
import {
  crearEstadoRankingNacional, registrarEventoEnRanking, cerrarAnioRanking, competenciasFatmParaRanking, competenciasSuperSerieParaRanking,
} from './nacional/rankingNacional.js';
import {
  crearEstadoInternacional, calentarMundoExterior, jugarSemanaInternacional, cerrarAnioInternacional, jugadoresDeAfuera,
  componentesDeRanking, actualizarRankingMundial,
} from './internacional/mundoExterior.js';
import {
  armarSeleccionSinSelectivos, cerrarConvocatoriasDeLaSemana, jugarSelectivosDeLaSemana, jugadoresArgentinos,
} from './internacional/seleccion.js';
import { torneosContinentalesDeLaSemana, jugarTorneoContinental } from './internacional/continental.js';
import { prepararSemanaEuropa, entrenarEnMirandela, jugarSemanaEuropa, volverAEuropa } from './internacional/europa.js';
import { colocarResidentesIniciales } from './internacional/mercadoEuropa.js';
import { AFILIADA_DEL_MUNDO } from '../data/nacional.js';
import { actualizarReputaciones, iniciarReputaciones, registrarPodio, registrarPodioDeEquipos } from './reputacion.js';
import { EVENTOS_CALENDARIO, TIPOS_EVENTO, SEMANAS_POR_ANIO, SEMANA_INICIO_TEMPORADA, nombreTemporada } from '../data/calendario.js';
import { recalcularRanking, asignarPuntajesIniciales } from './federacion.js';
import { EDADES_INICIALES, CHANCE_ENTRA_ADULTO, EDADES_ADULTO_QUE_EMPIEZA, parteDamas } from '../data/poblacion.js';
import { limitar } from './util.js';
import { cerrarAnioDeLosClubes } from './vidaDeClubes.js';
import { profeDelJugador, pedidoDelMundo, resolverPedido, puestoEnElClub, relacionInicialDelMundo } from './carrera/profe.js';
import { abrirLibroDePases, actualizarNivelDeLosClubes, anotarDiferenciaInicialDeLosClubes } from './carrera/pases.js';
import { contarElLugar } from './club/lugar.js';
import { abrirLaSemanaDelCentro, entrenarEnAltoRendimiento } from './club/entrenarEnAltoRendimiento.js';
import { jugarInterescuelas } from './carrera/interescuelas.js';
import { recategorizacionesDelMundo } from './carrera/recategorizacion.js';
import { CLASES_PARTICULARES } from '../data/carrera.js';

// Jugadores del mundo (decisión del 10/12/2026): 800, para que haya más de 400 rankeados con el tope de
// 48 por cuadro, dejando margen para el circuito internacional. Cada mundo guarda la suya: se puede crear
// más grande o más chico (por ejemplo, para medir el rendimiento en el celular).
export const POBLACION_OBJETIVO = 800;

/** Crea el mundo inicial. */
export function crearMundo({ azar, cantidadJugadores = POBLACION_OBJETIVO, anioInicial = 2027 }) {
  // perfilFormador (0 a 1): cuánto apuesta el club por sus chicos (ver FOGUEO).
  const clubes = CLUBES.map((c) => ({ ...c, profes: crearProfes(c, azar), reputacion: c.nivel, perfilFormador: Math.round(azar.entre(...FOGUEO.perfilFormador) * 100) / 100 }));
  const mundo = {
    anio: anioInicial, anioInicial, semana: 1, clubes, jugadores: [], torneosJugados: [],
    poblacionObjetivo: cantidadJugadores,
    carreraCampeones: crearCarreraCampeones(nombreTemporada(anioInicial, 1)),
    carrerasCerradas: [], // por temporada: { temporada, categorias: { clave: [ids en el orden final] } }
    tmt: { proximos: [] }, // torneos TMT del próximo fin de semana (ver prepararTorneosTmt)
    liga: crearEstadoLiga(), // Liga de Equipos del semestre (ver engine/liga/liga.js)
    copa: crearEstadoCopa(), // Copa de Clubes del año (ver engine/copa/copa.js)
    padrones: crearPadrones(azar), // jugadores de las otras afiliadas (ver engine/nacional/padrones.js)
    nacional: crearEstadoNacional(), // Campeonato Argentino (ver engine/nacional/campeonato.js)
    torneosAbiertos: crearEstadoTorneosAbiertos(), // Abierto, Grand Prix, Challenger y Regionales (ver engine/nacional/torneoAbierto.js)
    rankingNacional: crearEstadoRankingNacional(), // Ranking Nacional de la FATM (ver engine/nacional/rankingNacional.js)
    internacional: crearEstadoInternacional(azar, { anio: anioInicial }), // selecciones de América, resto del mundo, ranking mundial y Europa (ver engine/internacional/)
  };

  for (let i = 0; i < cantidadJugadores; i++) {
    const edad = azar.elegirPonderado(EDADES_INICIALES);
    agregarJugadorNuevo(mundo, azar, Number(edad) + azar.entero(0, 1));
  }
  repartirPorNivelDeClub(mundo, azar);
  anotarDiferenciaInicialDeLosClubes(mundo);
  // Quién juega el TMT: chicos que todavía no pasaron a FeTeMBA, adultos que solo juegan TMT y federados
  // que también lo juegan. Los que ya compiten en FeTeMBA (10 años o más) arrancan rankeados con la forma
  // del ranking real; los más chicos esperan con el puntaje de entrada hasta su primera fecha.
  asignarPerfilesIniciales(mundo.jugadores, azar);
  asignarPuntajesIniciales(mundo.jugadores.filter((j) => j.edad >= 10 && juegaFederacion(j)), nivelGeneral, azar);
  recalcularRanking(mundo.jugadores);
  // Rating FATM: los federados de FeTeMBA (10 años o más) y los padrones de las otras afiliadas ya compiten a nivel
  // nacional; arrancan con el rating de su nivel. El Ranking Nacional arranca vacío y se llena con el año.
  asignarRatingsIniciales([
    ...mundo.jugadores.filter((j) => j.edad >= 10 && juegaFederacion(j)),
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores),
  ]);
  mundo.tmt.proximos = prepararTorneosTmt(mundo.clubes, azar);
  // La Selección del año anterior y la de este año, sin selectivos: la elige el cuerpo técnico.
  armarSeleccionSinSelectivos(mundo, anioInicial - 1, azar);
  armarSeleccionSinSelectivos(mundo, anioInicial, azar);
  // El año anterior del circuito de afuera, para que el ranking mundial arranque lleno; con eso, la reputación de
  // cada uno arranca con lo que dicen los rankings.
  calentarMundoExterior(mundo, azar);
  // Los que ya viven en Europa (base en Mirandela).
  colocarResidentesIniciales(mundo, azar);
  iniciarReputaciones(todosLosJugadores(mundo), componentesDeRanking(mundo));
  return mundo;
}

/**
 * Todos los jugadores que existen: los del mundo, los padrones de las otras afiliadas, los de afuera y el del usuario.
 * Los retirados de afuera ya no están.
 */
export function todosLosJugadores(mundo, jugadorUsuario = null) {
  return [
    ...mundo.jugadores,
    ...Object.values(mundo.padrones).flatMap((p) => p.jugadores),
    ...jugadoresDeAfuera(mundo),
    ...(jugadorUsuario ? [jugadorUsuario] : []),
  ];
}

function crearProfes(club, azar) {
  const cantidad = club.mesas >= 7 ? 2 : 1;
  return Array.from({ length: cantidad }, () => crearProfe(club, azar));
}

/** Un profe nuevo para un club (también cubre el lugar del que se fue). */
export function crearProfe(club, azar) {
  return {
    id: azar.nuevoId('p'),
    nombre: `${azar.elegir(NOMBRES[azar.chance(0.7) ? 'm' : 'f'])} ${azar.elegir(APELLIDOS)}`,
    edad: azar.entero(28, 62),
    nivel: Math.round(limitar(club.nivel + azar.normal(0, 10), 20, 95)),
    especialidad: azar.elegir(Object.keys(ESPECIALIDADES_PROFE)),
    caracter: azar.elegir(Object.keys(CARACTERES_PROFE)),
    estiloQueForma: azar.elegirPonderado({ atacante: 5, allround: 3, defensor: 1 }),
    cupo: club.mesas * 4,
  };
}

/**
 * Agrega un jugador generado al mundo, en un club elegido (más chances en clubes grandes y, con `lugar`, en los que no están llenos).
 * Un principiante adulto arranca de cero y con menos techo que un chico.
 * El sexo sale de la parte de damas de su edad, que entre los chicos crece con los años de juego.
 * @param {{ principianteAdulto?: boolean, club?: object, lugar?: object, techoMedio?: number }} [op] con `club`, entra en ese; `lugar`: de contarElLugar (lo deja al día); con `techoMedio`, su potencial no sale al azar
 */
export function agregarJugadorNuevo(mundo, azar, edad, { principianteAdulto = false, club: elegido = null, lugar = null, techoMedio } = {}) {
  const club = elegido ?? mundo.clubes[Number(azar.elegirPonderado(Object.fromEntries(mundo.clubes.map((c, i) => [i, c.cerrado ? 0 : c.mesas * (c.entrada ?? 1) * (lugar?.atrae(c) ?? 1)]))))];
  const inicio = principianteAdulto ? { nivelBase: limitar(azar.normal(14, 4), 5, 25), techoMedio: limitar(azar.normal(45, 10), 25, 75), puedeSerFenomeno: false } : { techoMedio };
  const sexo = azar.chance(parteDamas(edad, mundo.anio - mundo.anioInicial)) ? 'f' : 'm';
  const j = crearJugador({ azar, edad, sexo, clubId: club.id, zona: club.zona, ...inicio });
  j.perfilTactico = crearPerfilTactico(j, azar);
  j.dedicacion = Number(azar.elegirPonderado({ 2: 3, 3: 4, 4: 3, 5: 1 }));
  j.frecuenciaTorneos = frecuenciaTorneosInicial(j.dedicacion, azar);
  j.relacionProfe = relacionInicialDelMundo(azar); // con el profe de su club (ver engine/carrera/profe.js)
  j.tomaClases = azar.chance(CLASES_PARTICULARES.mundo.chance); // una clase particular por semana, si le da la dedicación
  j.esNpc = true;
  mundo.jugadores.push(j);
  lugar?.entra(club.id);
  return j;
}

/**
 * Reparto inicial por nivel (ver REPARTO_POR_NIVEL): los jugadores formados se vuelven a repartir entre los
 * clubes para que la fuerza de cada club siga su nivel real, con margen para sorpresas.
 */
function repartirPorNivelDeClub(mundo, azar) {
  const { edadMinima, intensidad, nivelMinimo, nivelMaximo } = REPARTO_POR_NIVEL;
  const formados = mundo.jugadores.filter((j) => j.edad >= edadMinima).sort((a, b) => nivelGeneral(a) - nivelGeneral(b));
  const fuerza = (club) => limitar((club.nivel - nivelMinimo) / (nivelMaximo - nivelMinimo), 0, 1) - 0.5;
  formados.forEach((j, i) => {
    const percentil = formados.length > 1 ? i / (formados.length - 1) - 0.5 : 0;
    const pesos = Object.fromEntries(mundo.clubes.map((c, k) => [k, c.mesas * Math.exp(intensidad * percentil * fuerza(c))]));
    const club = mundo.clubes[Number(azar.elegirPonderado(pesos))];
    j.clubId = club.id;
    j.zona = club.zona;
  });
}

export function clubDe(mundo, jugador) {
  return mundo.clubes.find((c) => c.id === jugador.clubId) ?? null;
}

/** Nivel medio del grupo de un club (sirve de sparring). */
export function nivelGrupoClub(mundo, clubId) {
  const del = mundo.jugadores.filter((j) => j.clubId === clubId && !j.retirado);
  if (!del.length) return 30;
  return del.reduce((s, j) => s + nivelGeneral(j), 0) / del.length;
}

/**
 * Avanza el mundo una semana: entrenan todos los jugadores del mundo (no el del usuario, que usa su
 * plantilla), eventos del calendario (Súper Series y Grand Slam, con su Carrera de Campeones; Liga de
 * Equipos; Copa de Clubes; Campeonato Argentino; Abierto de la República, Grand Prix, Challenger y Regionales,
 * que suman al Ranking Nacional), torneos TMT del fin de semana y pases de arranque a FeTeMBA, cierre de temporada
 * en junio, y a fin de año cumpleaños, retiros y jugadores nuevos.
 * @param {object} [op.jugadorUsuario] el jugador del usuario (tiene ficha de federación propia)
 * @param {object} [op.inscripcionesUsuario] por tipo de evento de esta semana, su inscripción (ver jugarFecha;
 *   en el Grand Slam alcanza con true); en tmt: { torneoId (de mundo.tmt.proximos), divisiones, ausencia? };
 *   en ligaEquipos: ver jugarFechaLiga; en copaClubes: ver jugarFechaCopa; en campeonatoArgentino: ver
 *   jugarCampeonatoArgentino; en abiertoRepublica, grandPrix, challenger y regionalAbierto: ver jugarTorneoAbierto (no
 *   se juega si el jugador ya jugó la Liga o la Copa esa semana)
 * @param {object} [op.tecnico] el usuario como técnico de una categoría de la Selección (v0.34): { categoria, convocatorias,
 *   alineaciones } (ver engine/entrenador/seleccionTecnica.js)
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @param {function} [op.decidirAbandono] (jugador, lesion) => true si abandona, para cuando el jugador del
 *   usuario se lesiona en pleno partido (ver jugarPartido); sin esto decide la IA
 * Antes que lo de acá, lo de afuera: los torneos continentales de América (partido por partido), los selectivos de la
 * Selección y el circuito resumido. Quien viaja con la Selección no juega lo de acá esa semana (y recibe los puntos
 * promedio del Ranking Nacional). Al final, la reputación de todos.
 * inscripcionesUsuario.continental: { noViaja } o { categoria } (ver delegacionParaElTorneo);
 * inscripcionesUsuario.selectivo: { noVa: [categorías] } (ver jugarSelectivosDeLaSemana).
 * inscripcionesUsuario.internacional: { torneos: [id] (torneosParaAnotarse en engine/internacional/mundoExterior.js),
 *   noViaja } (ver jugarSemanaInternacional).
 * Europa (v0.23): antes de entrenar, el mercado de pases y la concentración de la semana; quienes están en Mirandela
 * (los que viven allá y los concentrados) entrenan allá; después de los torneos de afuera, las ligas de Portugal y
 * Francia. Quien vive en Europa no juega lo de FeTeMBA; si vino al Campeonato Argentino o a un selectivo, vuelve.
 * inscripcionesUsuario.europa: { mercado: { acepta: ofertaId } o { vuelve },
 *   jornada: { ausencia } } (ver engine/internacional/europa.js).
 * @param {{ jugador, respuestas }} [op.pedidoDeDobles] le pide el dobles al capitán en cada serie de equipos de la semana (ver jugarSerie)
 * @param {function} [op.alAbrirEvento] (evento|null) => void, antes de jugar cada evento del calendario de la semana (y con null al terminar el calendario); lo que se juega fuera
 *   del calendario se avisa solo con su `tipo` (v0.85.0): 'continental', 'selectivo', 'internacional' o 'ligaEuropa' (el entrenador marca ahí
 *   en qué competencias está presente, ver engine/entrenador/presencia.js)
 * @param {function} [op.alEntrenarUnJugador] (jugador, resumen) => void, con lo que devolvió `simularSemana` de cada jugador del mundo (v0.70.0: el entrenador mira así a sus
 *   alumnos, ver engine/entrenador/entrenamientoDeAlumnos.js); solo mira, no debe cambiar nada
 * @returns {{ torneos: Array, cortes: Array|null, eventos: Array, fechasJugadas: Array, liga: object|null,
 *   copa: object|null, nacional: object|null, torneosAbiertos: Array, tmt: object, pasesAFetemba: Array,
 *   internacional: Array, continentales: Array, convocatorias: Array, selectivos: Array, europa: object }}
 *   eventos: todos los de la semana, jugados o no; fechasJugadas: lo que devolvió cada fecha, con su tipo;
 *   liga: lo que devolvió jugarFechaLiga (null si no hubo Liga); copa: lo que devolvió jugarFechaCopa (null
 *   si no hubo Copa); nacional: lo que devolvió jugarCampeonatoArgentino (null si no hubo); torneosAbiertos: lo que
 *   devolvió jugarTorneoAbierto en cada uno (Abierto, Grand Prix, Challenger o Regional; puede haber dos
 *   Regionales la misma semana); tmt: lo que
 *   devolvió jugarFinDeSemanaTmt; pasesAFetemba: ver revisarPasesAFetemba; internacional: los cuadros de afuera
 *   de la semana (ver jugarSemanaInternacional); convocatorias: los selectivos cuya lista se cerró; europa: { mercado, concentracion, enMirandela, ligas, concentrados,
 *   volvieronAEuropa } (ver engine/internacional/europa.js)
 */
export function avanzarSemanaMundo(mundo, azar, { jugadorUsuario = null, inscripcionesUsuario = {}, tecnico = null, enviados = [], jugarPartidoDe, decidirAbandono, alAbrirEvento = null, conPuntosPromedio = [], alEntrenarUnJugador = null, pedidoDeDobles = null } = {}) {
  const sparringPorClub = new Map(mundo.clubes.map((c) => [c.id, nivelGrupoClub(mundo, c.id)]));
  const inscripcionEuropa = inscripcionesUsuario.europa ?? {};
  // Europa: mercado de pases y concentración de la semana; los que están en Mirandela entrenan allá.
  const europaAntes = prepararSemanaEuropa(mundo, azar, { jugadorUsuario, inscripcion: inscripcionEuropa });

  // Quien se lesionó esta semana con la inscripción ya cerrada: puede jugar lesionado o dar W.O.
  const lesionadosRecientes = new Set();
  const entrenaronAfuera = entrenarEnMirandela(mundo, azar, europaAntes.enMirandela, {
    jugadorUsuario, lesionadosRecientes, chanceLesionTrasInscripcion: CHANCES_WO.lesionTrasInscripcion,
  });
  const grupos = gruposDeLosClubes(mundo);
  const centro = abrirLaSemanaDelCentro(mundo);
  for (const j of mundo.jugadores) {
    if (j.retirado || !j.esNpc || entrenaronAfuera.has(j.id)) continue;
    if (!j.plantilla || mundo.semana % 6 === 1) {
      j.plantilla = plantillaTipica({ edad: j.edad, dedicacion: j.dedicacion, estilo: j.estilo, hobby: j.hobbyFavorito, clase: tomaClases(j), azar });
    }
    const club = clubDe(mundo, j);
    // Su profe arma las sesiones; si forma otro estilo, le pide el ejercicio del suyo (ver engine/carrera/profe.js).
    const profe = profeDelJugador(club, j, grupos.alumnosPorProfe);
    j.pedidoAlProfe = pedidoDelMundo(j, profe);
    if (j.pedidoAlProfe) resolverPedido(j, profe, puestoEnElClub(j, grupos.porClub.get(j.clubId) ?? []), azar);
    // Su semana de siempre, o la del centro de alto rendimiento si le toca (v0.129.0), cambiada según cómo está (estrés, cansancio, vuelta de una lesión, parate).
    const contexto = { azar, club, profe, nivelSparring: sparringPorClub.get(j.clubId) };
    const resumen = centro?.ids.has(j.id) ? entrenarEnAltoRendimiento(j, centro.club, contexto) : simularSemana(j, semanaDelJugador(j, j.plantilla), contexto);
    alEntrenarUnJugador?.(j, resumen);
    if (resumen.lesion && azar.chance(CHANCES_WO.lesionTrasInscripcion)) lesionadosRecientes.add(j.id);
  }

  // Afuera: continentales, selectivos y circuito resumido.
  const convocatorias = cerrarConvocatoriasDeLaSemana(mundo, azar, { jugadorUsuario, tecnico });
  alAbrirEvento?.({ tipo: 'continental' });
  const continentales = torneosContinentalesDeLaSemana(mundo.anio, mundo.semana).map((clave) => jugarTorneoContinental({
    mundo, clave, azar, jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.continental ?? null, tecnico, jugarPartidoDe, decidirAbandono, pedidoDeDobles,
  }));
  alAbrirEvento?.({ tipo: 'selectivo' });
  const selectivos = jugarSelectivosDeLaSemana(mundo, azar, {
    jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.selectivo ?? null, tecnico, jugarPartidoDe, decidirAbandono,
  });
  alAbrirEvento?.({ tipo: 'internacional' });
  const internacional = jugarSemanaInternacional(mundo, azar, {
    jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.internacional ?? null, tecnico, enviados, jugarPartidoDe, decidirAbandono,
  });
  // Las ligas de Europa y los concentrados en Mirandela (quedan de viaje con la Selección para lo de acá).
  alAbrirEvento?.({ tipo: 'ligaEuropa' });
  const europaSemana = jugarSemanaEuropa(mundo, azar, { jugadorUsuario, inscripcion: inscripcionEuropa, jugarPartidoDe, decidirAbandono, pedidoDeDobles });

  const torneos = [];
  const fechasJugadas = [];
  let cortes = null;
  const eventos = eventosDeLaSemana(mundo);
  let liga = null;
  let copa = null;
  let nacional = null;
  const torneosAbiertos = [];
  let libroDePases = null;
  const interescuelas = [];
  // Puntos promedio para los que están afuera con la Selección (no para los que viajan por su cuenta); en los
  // Regionales, solo los de la afiliada sede.
  const argentinos = jugadoresArgentinos(mundo, jugadorUsuario);
  const afiliadaDe = new Map(argentinos.map((j) => [j.id, j.afiliada ?? AFILIADA_DEL_MUNDO]));
  // Con los que van con la Selección, quien está de licencia (la jugadora embarazada, v0.177.0).
  const conLaSeleccion = [...argentinos.filter(viajaConLaSeleccion).map((j) => j.id), ...conPuntosPromedio];
  const conPromedio = (sede = null) => conLaSeleccion.filter((id) => !sede || afiliadaDe.get(id) === sede);
  const registrarEnRanking = (tipo, evento, competencias, sede = null) => registrarEventoEnRanking(mundo.rankingNacional, {
    tipo, id: idDeEventoParaRanking(evento), anio: mundo.anio, semana: mundo.semana, competencias, conPromedio: conPromedio(sede),
  });
  // Quienes ya jugaron una competencia el fin de semana: no se anotan en un torneo abierto de la misma semana y
  // los de ritmo no juegan TMT. La Copa entre semana no cuenta. Los que jugaron un selectivo, tampoco, salvo el
  // Abierto de la República, que se juega con el selectivo.
  const jugaronFederacion = new Set();
  // El usuario que está de viaje o vive afuera no llega a lo de acá: su inscripción no corre (un jugador del mundo ya anotado da W.O.; ver ausenciasDeLaFecha).
  const inscripciones = jugadorUsuario && (estaDeViaje(jugadorUsuario) || !estaEnElPais(jugadorUsuario)) ? {} : inscripcionesUsuario;
  const sumarJugaron = (ids) => { for (const id of ids) jugaronFederacion.add(id); };
  const delSelectivo = new Set(selectivos.flatMap((s) => s.jugaron));
  for (const evento of ordenDeLaSemana(eventos)) {
    if (!TIPOS_EVENTO[evento.tipo].implementado) continue;
    alAbrirEvento?.(evento);
    // Los cursos y las capacitaciones de entrenadores no mueven al mundo: los hace el usuario (engine/entrenador/).
    if (evento.tipo === 'cursoEntrenadores' || evento.tipo === 'capacitacion') continue;
    if (evento.tipo === 'libroPases') {
      libroDePases = abrirLibroDePases(mundo, azar, { jugadorUsuario });
      continue;
    }
    if (evento.tipo === 'interescuelas') {
      interescuelas.push(...jugarInterescuelas({
        mundo, azar, nombreFecha: fechaLegible(evento, mundo.anio), jugadorUsuario, anotaUsuario: Boolean(inscripciones.interescuelas),
        jugarPartidoDe, decidirAbandono, lesionadosRecientes,
      }).torneos);
      continue;
    }
    if (evento.tipo === 'ligaEquipos') {
      liga = jugarFechaLiga({ mundo, evento, azar, jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.ligaEquipos ?? null, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
      sumarJugaron(liga.jugaron);
      continue;
    }
    if (evento.tipo === 'copaClubes') {
      copa = jugarFechaCopa({ mundo, evento, azar, jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.copaClubes ?? null, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
      if (!evento.entreSemana) sumarJugaron(copa.jugaron);
      continue;
    }
    if (evento.tipo === 'campeonatoArgentino') {
      nacional = jugarCampeonatoArgentino({ mundo, azar, jugadorUsuario, inscripcionUsuario: inscripcionesUsuario.campeonatoArgentino ?? null, jugarPartidoDe, decidirAbandono, pedidoDeDobles });
      sumarJugaron(nacional.jugaron);
      registrarEnRanking('campeonatoArgentino', evento, competenciasFatmParaRanking(nacional.competencias));
      continue;
    }
    if (TORNEOS_ABIERTOS[evento.tipo]) {
      const torneoAbierto = jugarTorneoAbierto({
        tipo: evento.tipo, evento, mundo, azar, jugadorUsuario, inscripcionUsuario: inscripcionParaElEvento(inscripciones, evento),
        ocupados: new Set(jugaronFederacion), delSelectivo, jugarPartidoDe, decidirAbandono,
      });
      torneosAbiertos.push(torneoAbierto);
      sumarJugaron(torneoAbierto.jugaron);
      registrarEnRanking(evento.tipo, evento, competenciasFatmParaRanking(torneoAbierto.competencias, torneoAbierto.delLugar), evento.tipo === 'regionalAbierto' ? torneoAbierto.sede : null);
      continue;
    }
    const jugarEvento = evento.tipo === 'grandSlam' ? jugarGrandSlam : jugarFecha;
    const fecha = jugarEvento({
      tipo: evento.tipo, jugadores: mundo.jugadores, azar, semana: mundo.semana, jugadorUsuario, jugarPartidoDe,
      lesionadosRecientes, decidirAbandono,
      inscripcionUsuario: inscripcionParaElEvento(inscripciones, evento),
      nombreFecha: `${TIPOS_EVENTO[evento.tipo].nombre} ${fechaLegible(evento, mundo.anio)}`,
    });
    torneos.push(...fecha.torneos);
    fechasJugadas.push({ tipo: evento.tipo, ...fecha });
    if (SUPER_SERIES_REGIONALES.fechas.includes(evento.fecha)) {
      const sexoDe = sexoPorId(mundo, jugadorUsuario);
      registrarEnRanking('regionalAbierto', evento, competenciasSuperSerieParaRanking(fecha.torneos, (id) => sexoDe.get(id)), AFILIADA_DEL_MUNDO);
    }
    cortes = fecha.cortes;
    for (const t of fecha.torneos) {
      sumarTorneo(mundo.carreraCampeones, t);
      mundo.torneosJugados.push({ nombre: t.nombre, campeonId: t.campeonId, anio: mundo.anio, semana: mundo.semana });
      for (const p of t.posiciones) if (!p.wo) jugaronFederacion.add(p.id);
    }
  }
  alAbrirEvento?.(null); // el calendario terminó: lo que sigue (los TMT, lo internacional) ya no es de un evento de la semana
  sumarJugaron(delSelectivo);
  const tmt = jugarFinDeSemanaTmt({
    jugadores: mundo.jugadores, torneos: mundo.tmt.proximos, azar, jugaronFederacion, lesionadosRecientes,
    jugadorUsuario, inscripcionUsuario: inscripciones.tmt ?? null, jugarPartidoDe, decidirAbandono,
  });
  const pasesAFetemba = revisarPasesAFetemba(mundo.jugadores, azar, SEMANAS_POR_ANIO);
  // Los que viven en Europa y vinieron al Campeonato Argentino o a un selectivo, vuelven.
  const vinieron = new Set([...(nacional?.viajaron ?? []), ...delSelectivo]);
  const volvieronAEuropa = volverAEuropa(mundo, vinieron, { jugadorUsuario, evento: nacional ? 'Campeonato Argentino' : 'Selectivo' });
  const europa = { ...europaAntes, ...europaSemana, volvieronAEuropa };
  mundo.tmt.proximos = prepararTorneosTmt(mundo.clubes, azar);

  // Reputación por los podios de la semana: los torneos de FeTeMBA y del TMT cuentan en lo local; los de la FATM, en
  // lo nacional. Después, los torneos de afuera, y al final la reputación de todos con los rankings de hoy.
  const porId = new Map(todosLosJugadores(mundo, jugadorUsuario).map((j) => [j.id, j]));
  for (const t of torneos) registrarPodioDeCuadro(t.posiciones.filter((p) => !p.wo), 'local', t.granSlam ? 'grandSlam' : 'superSerie', porId);
  for (const t of tmt.torneos) registrarPodioDeCuadro(t.posiciones.filter((p) => !p.wo), 'local', 'tmt', porId);
  for (const t of interescuelas) registrarPodioDeCuadro(t.posiciones, 'local', 'interescuelas', porId);
  const eventosFatm = [...(nacional ? [{ tipo: 'campeonatoArgentino', ...nacional }] : []), ...torneosAbiertos];
  for (const evento of eventosFatm) {
    for (const c of evento.competencias) {
      if (c.noSeJugo) continue;
      const llaveA = c.posiciones.filter((p) => p.llave === 'A');
      if (c.modalidad === 'individual') registrarPodioDeCuadro(llaveA, 'nacional', evento.tipo, porId);
      else registrarPodioDeGrupos(llaveA.filter((p) => p.nivel <= 3).sort((a, b) => a.nivel - b.nivel).map((p) => p.ids), 'nacional', evento.tipo, porId);
    }
  }
  // Los títulos de la Liga y de la Copa (el plantel que jugó el play-off), en lo local.
  for (const c of liga?.campeones ?? []) registrarPodioDeGrupos(c.podio, 'local', 'ligaEquipos', porId);
  for (const c of copa?.campeones ?? []) registrarPodioDeGrupos(c.podio, 'local', 'copaClubes', porId);
  actualizarReputaciones(todosLosJugadores(mundo, jugadorUsuario), componentesDeRanking(mundo));
  for (const j of jugadoresArgentinos(mundo, jugadorUsuario)) j.estado.deViaje = null;
  // Con la semana terminada, los del mundo ven cómo vienen de estrés: parate o, pocas veces, dejar.
  for (const j of mundo.jugadores) if (j.esNpc && !j.retirado) revisarQuemarse(j, azar);

  // Se guarda solo el historial reciente para que la partida no crezca sin límite.
  if (mundo.torneosJugados.length > 600) mundo.torneosJugados.splice(0, mundo.torneosJugados.length - 600);

  mundo.semana += 1;
  if (mundo.semana === SEMANA_INICIO_TEMPORADA) cerrarTemporada(mundo);
  const vidaDeClubes = mundo.semana > SEMANAS_POR_ANIO ? cerrarAnio(mundo, azar, jugadorUsuario) : null;
  return { vidaDeClubes, torneos, cortes, eventos, fechasJugadas, liga, copa, nacional, torneosAbiertos, tmt, pasesAFetemba, internacional, continentales, convocatorias, selectivos, europa, libroDePases, interescuelas };
}

/** Si un jugador del mundo toma una clase particular por semana: si quiere y le dan la edad y la dedicación. */
function tomaClases(j) {
  const c = CLASES_PARTICULARES.mundo;
  return Boolean(j.tomaClases) && (j.dedicacion ?? 3) >= c.dedicacionMinima && j.edad >= c.edadMinima && j.edad <= c.edadMaxima;
}

/** Los jugadores de cada club (para el puesto en el grupo) y cuántos alumnos tiene cada profe (para repartir). */
function gruposDeLosClubes(mundo) {
  const porClub = new Map();
  const alumnosPorProfe = new Map();
  for (const j of mundo.jugadores) {
    if (j.retirado) continue;
    if (!porClub.has(j.clubId)) porClub.set(j.clubId, []);
    porClub.get(j.clubId).push(j);
    if (j.profeId) alumnosPorProfe.set(j.profeId, (alumnosPorProfe.get(j.profeId) ?? 0) + 1);
  }
  return { porClub, alumnosPorProfe };
}

// Cuántos de arriba de un cuadro miden su fuerza para la reputación (el nivel medio de los mejores).
const MEJORES_PARA_FUERZA_DEL_CUADRO = 4;

/**
 * Reputación por el podio de un cuadro (campeón, finalista y semifinalistas), según la fuerza del cuadro.
 * @param {Array<{ id, nivel }>} posiciones nivel: 1 campeón, 2 final, 3 semifinal…
 * @param {string} tipo clave de IMPORTANCIA_DEL_TORNEO (data/reputacion.js)
 */
function registrarPodioDeCuadro(posiciones, ambito, tipo, porId) {
  const ordenadas = [...posiciones].sort((a, b) => a.nivel - b.nivel);
  const jugadores = ordenadas.map((p) => porId.get(p.id)).filter(Boolean);
  if (jugadores.length < 2) return;
  const fuertes = jugadores.slice(0, MEJORES_PARA_FUERZA_DEL_CUADRO);
  const fuerza = fuertes.reduce((suma, j) => suma + nivelGeneral(j), 0) / fuertes.length;
  const podio = ordenadas.filter((p) => p.nivel <= 3).map((p) => porId.get(p.id));
  registrarPodio(podio, ambito, fuerza, tipo);
}

/**
 * Reputación por el podio de una competencia de equipos o de dobles: la mitad de la de un individual, para cada
 * integrante; la fuerza, el nivel medio de los mejores del podio.
 * @param {Array<Array<string>>} grupos ids de cada equipo o pareja, del campeón para abajo
 */
function registrarPodioDeGrupos(grupos, ambito, tipo, porId) {
  const equipos = (grupos ?? []).map((ids) => (ids ?? []).map((id) => porId.get(id)).filter(Boolean));
  const fuertes = equipos.flat().sort((a, b) => nivelGeneral(b) - nivelGeneral(a)).slice(0, MEJORES_PARA_FUERZA_DEL_CUADRO);
  if (!fuertes.length) return;
  const fuerza = fuertes.reduce((suma, j) => suma + nivelGeneral(j), 0) / fuertes.length;
  registrarPodioDeEquipos(equipos, ambito, fuerza, tipo);
}

/** Identificador de un evento del calendario para el Ranking Nacional: el mismo en cada edición. */
function idDeEventoParaRanking(evento) {
  return [evento.tipo, evento.fecha, evento.sede].filter(Boolean).join('-');
}

function sexoPorId(mundo, jugadorUsuario) {
  const lista = jugadorUsuario ? [...mundo.jugadores, jugadorUsuario] : mundo.jugadores;
  return new Map(lista.map((j) => [j.id, j.sexo]));
}

/** Eventos del calendario de la semana actual (jugables o no todavía). */
export function eventosDeLaSemana(mundo) {
  return EVENTOS_CALENDARIO.filter((e) => e.semana === mundo.semana);
}

// Compromisos con el club: se juegan antes que el resto de la semana, y quien los juega se pierde un torneo
// abierto que caiga el mismo fin de semana.
const COMPROMISOS_DE_CLUB = ['ligaEquipos', 'copaClubes'];

/** La inscripción del usuario que le toca a un evento, o null: con `sede`, solo la del torneo que se juega ahí (puede haber dos Regionales la misma semana). */
function inscripcionParaElEvento(inscripciones, evento) {
  const suya = inscripciones[evento.tipo] ?? null;
  return suya?.sede && suya.sede !== evento.sede ? null : suya;
}

/** Eventos de la semana en el orden en que se resuelven: primero los compromisos con el club. */
function ordenDeLaSemana(eventos) {
  const prioridad = (e) => (COMPROMISOS_DE_CLUB.includes(e.tipo) ? 0 : 1);
  return [...eventos].sort((a, b) => prioridad(a) - prioridad(b));
}

function fechaLegible(evento, anio) {
  const [mes, dia] = evento.fecha.split('-');
  return `${Number(dia)}/${Number(mes)}/${anio}`;
}

/** Fin de temporada (junio): cierre de la Carrera de Campeones, de donde salen los clasificados al Nacional. */
function cerrarTemporada(mundo) {
  mundo.carrerasCerradas.push({ temporada: mundo.carreraCampeones.temporada, categorias: ordenFinal(mundo.carreraCampeones) });
  if (mundo.carrerasCerradas.length > 5) mundo.carrerasCerradas.shift();
  mundo.carreraCampeones = crearCarreraCampeones(nombreTemporada(mundo.anio, mundo.semana));
}

/**
 * Fin de año: Ranking Nacional (quedan los torneos del año; el Senior vuelve a 0), el año de afuera (selecciones de
 * América y resto del mundo), cumpleaños, retiros, jugadores nuevos, profes que envejecen y el año de las otras
 * afiliadas, y la vida de los clubes (engine/vidaDeClubes.js: cierran, nacen). Devuelve lo que pasó con los clubes.
 */
function cerrarAnio(mundo, azar, jugadorUsuario) {
  cerrarAnioRanking(mundo.rankingNacional, mundo.anio);
  cerrarAnioInternacional(mundo, azar);
  mundo.semana = 1;
  mundo.anio += 1;
  cerrarAnioPadrones(mundo.padrones, azar, { jugadoresDelMundo: mundo.jugadores, aniosDeJuego: mundo.anio - mundo.anioInicial, anio: mundo.anio });
  for (const j of mundo.jugadores) {
    if (j.retirado) continue;
    j.edad += 1;
    if (!j.esNpc) continue;
    if (azar.chance(probabilidadRetiro(j))) j.retirado = true;
    else revisarFacultad(j, azar);
  }
  if (jugadorUsuario) jugadorUsuario.edad += 1;
  // Por si a alguna categoría no le quedó Selección para el año nuevo.
  armarSeleccionSinSelectivos(mundo, mundo.anio, azar);

  // Reposición: entran chicos nuevos y algunos adultos para mantener la población.
  const activos = mundo.jugadores.filter((j) => !j.retirado).length;
  const lugar = contarElLugar(mundo);
  for (let i = activos; i < mundo.poblacionObjetivo; i++) {
    const adulto = azar.chance(CHANCE_ENTRA_ADULTO);
    const j = adulto
      ? agregarJugadorNuevo(mundo, azar, azar.entero(...EDADES_ADULTO_QUE_EMPIEZA), { principianteAdulto: true, lugar })
      : agregarJugadorNuevo(mundo, azar, azar.entero(8, 11), { lugar });
    asignarPerfilNuevo(j, { adulto }, azar);
  }

  // Los retirados viejos se quitan para que la partida no crezca sin límite (se conserva un resumen).
  mundo.jugadores = mundo.jugadores.filter((j) => !j.retirado || mundo.anio - (j.anioRetiro ?? mundo.anio) < 3);
  for (const j of mundo.jugadores) if (j.retirado && !j.anioRetiro) j.anioRetiro = mundo.anio;

  recalcularRanking(jugadorUsuario ? [...mundo.jugadores, jugadorUsuario] : mundo.jugadores);
  // Con el ranking recién publicado, los inactivos de muchos años que quedaron muy arriba piden la recategorización.
  recategorizacionesDelMundo(mundo.jugadores, azar);
  actualizarRankingMundial(mundo, jugadorUsuario); // sin los que se retiraron
  actualizarNivelDeLosClubes(mundo);
  const vidaDeClubes = cerrarAnioDeLosClubes(mundo, azar, { jugadorUsuario });

  for (const club of mundo.clubes) {
    for (const profe of club.profes) {
      profe.edad += 1;
      if (!profe.usuario && profe.edad > 68 && azar.chance(0.3)) Object.assign(profe, crearProfe(club, azar));
    }
  }
  return vidaDeClubes;
}

export { SEMANAS_POR_ANIO };
