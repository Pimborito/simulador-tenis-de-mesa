// Campeonato Argentino (reglamento FATM 2026): una semana de julio con todas las categorías en individual,
// dobles, mixto y equipos, y la Copa Challenger entre afiliadas. La sede rota cada año y tiene doble cupo.
// - Formato (6.2 y 6.3): hasta 5 inscriptos, grupo único todos contra todos; desde 6, grupos de 3 o 4 sin
//   repetir afiliada si se puede; el 1º y el 2º van a la llave A. En individual, el 3º y el 4º juegan la
//   llave B (salvo Sub-17, Sub-19, Sub-23 y Todo Competidor). Con menos de 3 inscriptos no se juega.
// - Se juegan primero los equipos, después dobles y mixtos, y al final el individual: el cansancio se acumula.
//   Quien abandona lesionado da W.O. en lo que le queda del campeonato.
// - No suma al ranking de FeTeMBA. El rating de cada jugador (elo) se mueve en cada single: es el rating
//   nacional con el que se siembra.

import { CAMPEONATO_ARGENTINO as CA, COPA_CHALLENGER, AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { armarDelegacion, categoriasDelNacional } from './delegaciones.js';
import { armarZonas, jugarZona, jugarLlave, cruzarParaLlave, crearFuncionJugar } from '../torneos.js';
import { jugarSerie } from '../equipos/serie.js';
import { jugarPartidoDobles } from '../partido/partido.js';
import { aplicarEfectosPartidoDobles } from '../partido/efectos.js';
import { registrarPartidoDeDobles } from '../dobles.js';
import { juegaFederacion } from '../tmt.js';
import { limitar } from '../util.js';

const MODALIDADES = ['equipos', 'dobles', 'mixto', 'individual'];
const NOMBRE_MODALIDAD = { equipos: 'Equipos', dobles: 'Dobles', mixto: 'Dobles mixto', individual: 'Individual' };
// Ediciones que se guardan en el mundo (el resto se descarta para que la partida no crezca).
const EDICIONES_GUARDADAS = 5;

export function crearEstadoNacional() {
  return { sedeAnterior: null, podiosAnteriores: {}, ediciones: [] };
}

/**
 * Juega el Campeonato Argentino del año.
 * @param {object} op
 * @param {object} op.mundo con padrones (otras afiliadas), carrerasCerradas y nacional (estado)
 * @param {object} op.azar
 * @param {object} [op.jugadorUsuario] viaja si FeTeMBA lo elige
 * @param {object} [op.inscripcionUsuario] { noViaja: true } si el usuario no quiere ir
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar (singles)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ edicion, sede, competencias: Array, copaChallenger: Array<{ afiliada, puntos }>, jugaron: Array<string>,
 *   partidos: number }}
 *   competencias: { modalidad, clave, nombre, inscriptos, podio: [{ puesto, ids, afiliada }], posiciones } o
 *   { …, noSeJugo: true }; jugaron: ids de los de FeTeMBA que viajaron
 */
export function jugarCampeonatoArgentino({ mundo, azar, jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono }) {
  const estado = mundo.nacional;
  const edicion = mundo.anio - CA.primeraEdicion;
  const sede = sortearSede(estado.sedeAnterior, azar);
  const cupoExtra = (afiliada) => (clave) => (estado.podiosAnteriores[clave] ?? []).filter((a) => a === afiliada).length * CA.cupoExtraPorPodio;

  const delegaciones = Object.keys(AFILIADAS).map((afiliada) => armarDelegacion({
    afiliada,
    disponibles: disponiblesDe(afiliada, mundo, jugadorUsuario, inscripcionUsuario),
    esSede: afiliada === sede,
    cupoExtra: cupoExtra(afiliada),
    ordenCarrera: afiliada === AFILIADA_DEL_MUNDO ? mundo.carrerasCerradas.at(-1)?.categorias ?? {} : null,
    azar,
  }));
  for (const d of delegaciones) prepararViaje(d, d.afiliada === sede);

  const ausencias = new Map(); // los que abandonaron lesionados: W.O. en lo que les queda
  const contexto = { azar, ausencias, jugarPartidoDe, decidirAbandono, partidos: 0, singles: [] };
  const competencias = [];
  for (const modalidad of MODALIDADES) {
    for (const { clave, nombre, llaveB, participantes } of inscriptosDe(modalidad, delegaciones)) {
      const nombreCompleto = `${edicion}º Campeonato Argentino, ${NOMBRE_MODALIDAD[modalidad]} ${nombre}`;
      if (participantes.length < CA.minimoInscriptos) {
        competencias.push({ modalidad, clave, nombre, inscriptos: participantes.length, noSeJugo: true });
        continue;
      }
      const jugar = funcionJugar(modalidad, nombreCompleto, contexto);
      const resultado = jugarCompetencia({ participantes, jugar, llaveB: modalidad === 'individual' && llaveB, valor: valorSiembra(modalidad) });
      competencias.push({ modalidad, clave, nombre, inscriptos: participantes.length, ...resultado });
    }
  }

  anotarTitulos(competencias, delegaciones);
  const copaChallenger = calcularCopaChallenger(competencias);
  estado.sedeAnterior = sede;
  estado.podiosAnteriores = podiosIndividuales(competencias);
  estado.ediciones.push({ anio: mundo.anio, edicion, sede, copaChallenger: copaChallenger.slice(0, 3), titulos: titulosPorAfiliada(competencias) });
  if (estado.ediciones.length > EDICIONES_GUARDADAS) estado.ediciones.shift();

  const delMundo = delegaciones.find((d) => d.afiliada === AFILIADA_DEL_MUNDO);
  const partidos = contexto.partidos + contexto.singles.length;
  return { edicion, sede, competencias, copaChallenger, jugaron: delMundo.integrantes.map((j) => j.id), partidos };
}

/** Sede del año: cualquier afiliada menos la del año anterior. */
function sortearSede(anterior, azar) {
  return azar.elegir(Object.keys(AFILIADAS).filter((a) => a !== anterior));
}

/** Quiénes pueden viajar: activos y sanos; en FeTeMBA, federados (y el jugador del usuario si quiere ir). */
function disponiblesDe(afiliada, mundo, jugadorUsuario, inscripcionUsuario) {
  const sano = (j) => !j.retirado && !j.estado.lesion;
  if (afiliada !== AFILIADA_DEL_MUNDO) return mundo.padrones[afiliada].jugadores.filter(sano);
  const lista = mundo.jugadores.filter((j) => sano(j) && juegaFederacion(j));
  if (jugadorUsuario && sano(jugadorUsuario) && !inscripcionUsuario?.noViaja) lista.push(jugadorUsuario);
  return lista;
}

/** Las delegaciones que no son sede suman el cansancio del viaje. */
function prepararViaje(delegacion, esSede) {
  if (esSede) return;
  for (const j of delegacion.integrantes) j.estado.cansancio = limitar(j.estado.cansancio + CA.cansancioViaje);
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

function valorSiembra(modalidad) {
  return modalidad === 'individual' ? (j) => j.elo : (e) => e.siembra;
}

/** De qué afiliada es un participante (jugador, pareja o equipo): los jugadores del mundo son de FeTeMBA. */
function afiliadaDe(participante) {
  return participante.afiliada ?? AFILIADA_DEL_MUNDO;
}

/**
 * Grupo único o grupos con llave A (y llave B en individual).
 * @returns {{ campeonId, podio: Array, posiciones: Array<{ id, nivel, llave }> }}
 *   posiciones: nivel 1 campeón, 2 final, 3 semifinal, 4 cuartos… (en el grupo único, el puesto)
 */
function jugarCompetencia({ participantes, jugar, llaveB, valor }) {
  const sembrados = [...participantes].sort((a, b) => valor(b) - valor(a));
  const porId = new Map(participantes.map((p) => [p.id, p]));
  let posiciones;
  if (sembrados.length <= CA.grupoUnicoHasta) {
    const orden = jugarZona(sembrados, jugar, 'Grupo único', valor, { pasan: sembrados.length });
    posiciones = orden.map((p, i) => ({ id: p.id, nivel: i + 1, llave: 'A' }));
  } else {
    const grupos = armarZonas(sembrados, Math.ceil(sembrados.length / 4), { grupoDe: afiliadaDe });
    const ordenados = grupos.map((g, i) => jugarZona(g, jugar, `Grupo ${i + 1}`, valor));
    const llaveA = jugarLlave(cruzarParaLlave(ordenados.map((g) => g[0]), ordenados.map((g) => g[1])), jugar);
    posiciones = llaveA.resultados.map((r) => ({ id: r.id, nivel: r.nivel, llave: 'A' }));
    const terceros = ordenados.map((g) => g[2]).filter(Boolean);
    const cuartos = ordenados.map((g) => g[3]).filter(Boolean);
    if (llaveB && terceros.length + cuartos.length >= 2) {
      const b = jugarLlave(cruzarParaLlave(terceros, cuartos), jugar, { sufijo: ' (llave B)' });
      posiciones.push(...b.resultados.map((r) => ({ id: r.id, nivel: r.nivel, llave: 'B' })));
    } else {
      posiciones.push(...[...terceros, ...cuartos].map((p, i) => ({ id: p.id, nivel: llaveA.rondas + 2 + (i >= terceros.length ? 1 : 0), llave: null })));
    }
  }
  posiciones.sort((a, b) => a.nivel - b.nivel);
  const llaveA = posiciones.filter((p) => p.llave === 'A');
  const podio = llaveA.filter((p) => p.nivel <= 3).map((p) => {
    const participante = porId.get(p.id);
    return { puesto: p.nivel === 1 ? 'Campeón' : p.nivel === 2 ? 'Subcampeón' : 'Tercero', ids: idsDe(participante), afiliada: afiliadaDe(participante) };
  });
  return { campeonId: llaveA[0]?.id ?? null, podio, posiciones: posiciones.map((p) => ({ ...p, afiliada: afiliadaDe(porId.get(p.id)) })) };
}

function idsDe(participante) {
  return participante.jugadores ? participante.jugadores.map((j) => j.id) : [participante.id];
}

/** Función de partido de cada modalidad: singles, parejas o series de equipos. */
function funcionJugar(modalidad, nombre, contexto) {
  const { azar, ausencias, jugarPartidoDe, decidirAbandono } = contexto;
  const afuera = (j) => (ausencias.get(j.id)?.partidos ?? 0) > 0;
  const retirar = (id) => ausencias.set(id, { motivo: 'lesion', certificado: true, partidos: 99, porAbandono: true });

  if (modalidad === 'individual') {
    return crearFuncionJugar({ azar, nombre, partidos: contexto.singles, importante: true, jugarPartidoDe, ausencias, decidirAbandono });
  }
  if (modalidad === 'equipos') {
    return (a, b, ronda) => {
      const presentes = [a, b].map((e) => e.jugadores.filter((j) => !afuera(j)));
      const serie = jugarSerie({
        equipos: [a, b], presentes, sistema: 'argentino', azar, playoff: !ronda.startsWith('Grupo'), cortaAlDefinir: true,
        sumaAlRanking: false, nombre, jugarPartidoDe, decidirAbandono,
      });
      contexto.partidos += serie.detalle.length;
      serie.abandonos.forEach(retirar);
      return serie.ganador === 1 ? b : a;
    };
  }
  // Dobles y mixto: una pareja con alguien afuera pierde por W.O.
  return (a, b, ronda, { mejorDe = 5 } = {}) => {
    const fuera = [a, b].map((p) => p.jugadores.some(afuera));
    if (fuera[0] || fuera[1]) return fuera[0] && !fuera[1] ? b : a;
    const r = jugarPartidoDobles({ parejaA: a.jugadores, parejaB: b.jugadores, azar, mejorDe, decidirAbandono });
    aplicarEfectosPartidoDobles(r, a.jugadores, b.jugadores, { importante: true });
    for (const p of [a, b]) registrarPartidoDeDobles(p.jugadores);
    contexto.partidos += 1;
    if (r.abandono) retirar(r.abandono.jugadorId);
    return r.ganador === 0 ? a : b;
  };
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
