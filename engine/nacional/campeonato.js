// Campeonato Argentino (reglamento FATM 2026): una semana de julio con todas las categorías en individual,
// dobles, mixto y equipos, y la Copa Challenger entre afiliadas. La sede rota cada año y tiene doble cupo.
// - Formato: el sistema FATM (sistemaFatm.js), sin etapas ni preclasificados por inscriptos; en el Todo Competidor,
//   los del top 400 del ranking mundial entran directo a la llave A (6.3.4). En individual, el 3º
//   y el 4º de grupo juegan la llave B (salvo Sub-17, Sub-19, Sub-23 y Todo Competidor), y la llave A del Todo
//   Competidor se juega al mejor de 7. Con menos de 3 inscriptos no se juega.
// - Se juegan primero los equipos, después dobles y mixtos, y al final el individual: el cansancio se acumula.
//   Quien abandona lesionado da W.O. en lo que le queda del campeonato.
// - No suma al ranking de FeTeMBA. Se siembra por Rating FATM, que se actualiza al terminar con los singles; el
//   rating interno (elo) se mueve en cada single. Sus fases suman al Ranking Nacional (lo registra
//   engine/mundo.js). Las otras afiliadas llegan descansadas y sanas de su circuito provincial.

import { CAMPEONATO_ARGENTINO as CA, SISTEMA_FATM, COPA_CHALLENGER, AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { armarDelegacion, categoriasDelNacional } from './delegaciones.js';
import { jugarCompetenciaFatm, crearJugarDeModalidad, puestoMundialDe, equipoDeUnJugador, marcaDePartidos, partidosDeUnJugador } from './sistemaFatm.js';
import { estaDeViaje } from '../jugador.js';
import { descansarPadrones } from './padrones.js';
import { actualizarRatingFatm } from './ratingFatm.js';
import { juegaFederacion } from '../tmt.js';
import { sumarCansancio } from '../carga.js';

const MODALIDADES = ['equipos', 'dobles', 'mixto', 'individual'];
const NOMBRE_MODALIDAD = { equipos: 'Equipos', dobles: 'Dobles', mixto: 'Dobles mixto', individual: 'Individual' };
// Ediciones que se guardan en el mundo (el resto se descarta para que la partida no crezca).
const EDICIONES_GUARDADAS = 5;

export function crearEstadoNacional() {
  return { sedeAnterior: null, podiosAnteriores: {}, ediciones: [] };
}

/** Los lugares extra de una afiliada en una categoría: por su campeón y su subcampeón de la edición anterior. */
export const lugaresExtra = (estado, afiliada, clave) => (estado.podiosAnteriores[clave] ?? []).filter((a) => a === afiliada).length * CA.cupoExtraPorPodio;

/**
 * Juega el Campeonato Argentino del año.
 * @param {object} op
 * @param {object} op.mundo con padrones (otras afiliadas), carrerasCerradas y nacional (estado)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario] viaja si FeTeMBA lo elige
 * @param {{ jugador, respuestas }} [op.pedidoDeDobles] ver jugarSerie
 * @param {object} [op.inscripcionUsuario] { noViaja: true } si el usuario no quiere ir
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar (singles)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ edicion, sede, competencias: Array, copaChallenger: Array<{ afiliada, puntos }>, jugaron: Array<string>,
 *   viajaron: Array<string>, partidos: number }}
 *   competencias: { modalidad, clave, nombre, inscriptos, podio: [{ puesto, ids, afiliada }], posiciones } o
 *   { …, noSeJugo: true }; jugaron: ids de los de FeTeMBA que viajaron; viajaron: los de todas las afiliadas
 */
export function jugarCampeonatoArgentino({ mundo, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null }) {
  const estado = mundo.nacional;
  const edicion = mundo.anio - CA.primeraEdicion;
  const sede = sortearSede(estado.sedeAnterior, azar);
  descansarPadrones(mundo.padrones);

  const delegaciones = Object.keys(AFILIADAS).map((afiliada) => armarDelegacion({
    afiliada,
    disponibles: disponiblesDe(afiliada, mundo, jugadorUsuario, inscripcionUsuario),
    esSede: afiliada === sede,
    cupoExtra: (clave) => lugaresExtra(estado, afiliada, clave),
    ordenCarrera: afiliada === AFILIADA_DEL_MUNDO ? mundo.carrerasCerradas.at(-1)?.categorias ?? {} : null,
    azar,
  }));
  for (const d of delegaciones) prepararViaje(d, d.afiliada === sede);

  const ausencias = new Map(); // los que abandonaron lesionados: W.O. en lo que les queda
  const contexto = { azar, ausencias, jugarPartidoDe, decidirAbandono, pedidoDeDobles, partidos: 0, singles: [], singlesDeEquipos: [], partidosDeParejas: [], series: [] };
  const competencias = [];
  const partidosDelUsuario = []; // los partidos del usuario por competencia (para su historial; ver `torneosDeLaSemana`)
  const singlesParaRating = [];
  for (const modalidad of MODALIDADES) {
    for (const { clave, base, nombre, llaveB, participantes } of inscriptosDe(modalidad, delegaciones)) {
      const nombreCompleto = `${edicion}º Campeonato Argentino, ${NOMBRE_MODALIDAD[modalidad]} ${nombre}`;
      if (participantes.length < SISTEMA_FATM.minimoInscriptos) {
        competencias.push({ modalidad, clave, nombre, inscriptos: participantes.length, noSeJugo: true });
        continue;
      }
      const individual = modalidad === 'individual';
      const desde = contexto.singles.length;
      const marca = marcaDePartidos(contexto);
      const resultado = jugarCompetenciaFatm({
        participantes, jugar: crearJugarDeModalidad(modalidad, nombreCompleto, contexto), azar,
        llaveB: individual && llaveB, mejorDeLlaveA: individual && base === 'tc' ? SISTEMA_FATM.mejorDeLlaveATodoCompetidor : 5,
        ...(individual && base === 'tc' ? { puestoMundialDe: puestoMundialDe(mundo), topMundial: CA.preclasificadosRankingMundial } : {}),
      });
      if (individual) singlesParaRating.push({ partidos: contexto.singles.slice(desde), todoCompetidor: base === 'tc' });
      competencias.push({ modalidad, clave, nombre, inscriptos: participantes.length, ...resultado });
      const suyos = jugadorUsuario ? partidosDeUnJugador(contexto, marca, jugadorUsuario.id) : [];
      const equipo = jugadorUsuario && modalidad === 'equipos' ? equipoDeUnJugador(contexto, marca, jugadorUsuario.id) : null;
      if (suyos.length || equipo) partidosDelUsuario.push({ clave, modalidad, partidos: suyos, ...(equipo ? { equipo } : {}) });
    }
  }

  actualizarRatingFatm(singlesParaRating, new Map(delegaciones.flatMap((d) => d.integrantes).map((j) => [j.id, j])));
  anotarTitulos(competencias, delegaciones);
  const copaChallenger = calcularCopaChallenger(competencias);
  estado.sedeAnterior = sede;
  estado.podiosAnteriores = podiosIndividuales(competencias);
  estado.ediciones.push({ anio: mundo.anio, edicion, sede, copaChallenger: copaChallenger.slice(0, 3), titulos: titulosPorAfiliada(competencias) });
  if (estado.ediciones.length > EDICIONES_GUARDADAS) estado.ediciones.shift();

  const delMundo = delegaciones.find((d) => d.afiliada === AFILIADA_DEL_MUNDO);
  const partidos = contexto.partidos + contexto.singles.length;
  const viajaron = delegaciones.flatMap((d) => d.integrantes.map((j) => j.id));
  return { edicion, sede, competencias, copaChallenger, jugaron: delMundo.integrantes.map((j) => j.id), viajaron, partidos, partidosDelUsuario };
}

/** Sede del año: cualquier afiliada menos la del año anterior. */
function sortearSede(anterior, azar) {
  return azar.elegir(Object.keys(AFILIADAS).filter((a) => a !== anterior));
}

/**
 * Quiénes pueden viajar: activos, sanos y no de viaje con la Selección; en FeTeMBA, federados (y el jugador del
 * usuario si quiere ir).
 */
function disponiblesDe(afiliada, mundo, jugadorUsuario, inscripcionUsuario) {
  const sano = (j) => !j.retirado && !j.estado.lesion && !estaDeViaje(j);
  if (afiliada !== AFILIADA_DEL_MUNDO) return mundo.padrones[afiliada].jugadores.filter(sano);
  const lista = mundo.jugadores.filter((j) => sano(j) && juegaFederacion(j));
  if (jugadorUsuario && sano(jugadorUsuario) && !inscripcionUsuario?.noViaja) lista.push(jugadorUsuario);
  return lista;
}

/** Las delegaciones que no son sede suman el cansancio del viaje. */
function prepararViaje(delegacion, esSede) {
  if (esSede) return;
  for (const j of delegacion.integrantes) sumarCansancio(j, CA.cansancioViaje);
}

/** Inscriptos de cada competencia de una modalidad, sumando las delegaciones. */
function inscriptosDe(modalidad, delegaciones) {
  const categorias = categoriasDelNacional();
  if (modalidad === 'mixto') {
    const bases = [...new Set(categorias.map((c) => c.base))];
    return bases.map((base) => ({
      clave: base,
      nombre: categorias.find((c) => c.base === base && c.sexo === 'm')?.nombre.replace(' Caballeros', '') ?? base,
      participantes: delegaciones.flatMap((d) => d.mixtos[base] ?? []),
    }));
  }
  const campo = { equipos: 'equipos', dobles: 'dobles', individual: 'individual' }[modalidad];
  return categorias.map((c) => ({ ...c, participantes: delegaciones.flatMap((d) => d[campo][c.clave] ?? []) }));
}

/** Cada campeón (jugador, pareja o integrante del equipo) suma un título nacional. */
function anotarTitulos(competencias, delegaciones) {
  const porId = new Map(delegaciones.flatMap((d) => d.integrantes).map((j) => [j.id, j]));
  for (const c of competencias) {
    const campeon = c.podio?.find((p) => p.puesto === 'Campeón');
    for (const id of campeon?.ids ?? []) porId.get(id).historial.titulosNacionales += 1;
  }
}

/**
 * Copa Challenger: puntos por posición en la llave A (o el grupo único). En individual cuentan los 2 mejores
 * de cada afiliada por categoría; en equipos y dobles, el mejor.
 */
function calcularCopaChallenger(competencias) {
  const puntos = Object.fromEntries(Object.keys(AFILIADAS).map((a) => [a, 0]));
  for (const c of competencias) {
    if (c.noSeJugo) continue;
    const tabla = COPA_CHALLENGER.puntos[c.modalidad === 'mixto' ? 'dobles' : c.modalidad];
    const cuentan = c.modalidad === 'individual' ? COPA_CHALLENGER.cuentanEnIndividual : 1;
    const contados = {};
    for (const p of c.posiciones) {
      if (p.llave !== 'A' || p.nivel > tabla.length) continue;
      if ((contados[p.afiliada] ?? 0) >= cuentan) continue;
      contados[p.afiliada] = (contados[p.afiliada] ?? 0) + 1;
      puntos[p.afiliada] += tabla[p.nivel - 1];
    }
  }
  return Object.entries(puntos).map(([afiliada, pts]) => ({ afiliada, puntos: pts })).sort((a, b) => b.puntos - a.puntos);
}

/** Campeón y subcampeón de cada categoría individual: dan cupo extra a su afiliada el año siguiente (5.5.2). */
function podiosIndividuales(competencias) {
  const podios = {};
  for (const c of competencias) {
    if (c.modalidad !== 'individual' || c.noSeJugo) continue;
    podios[c.clave] = c.podio.filter((p) => p.puesto !== 'Tercero').map((p) => p.afiliada);
  }
  return podios;
}

/** Títulos de cada afiliada en la edición (todas las modalidades). */
function titulosPorAfiliada(competencias) {
  const titulos = {};
  for (const c of competencias) {
    const campeon = c.podio?.find((p) => p.puesto === 'Campeón');
    if (campeon) titulos[campeon.afiliada] = (titulos[campeon.afiliada] ?? 0) + 1;
  }
  return titulos;
}
