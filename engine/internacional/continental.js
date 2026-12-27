// Torneos continentales de América (v0.21; data/internacional/continentales.js): Sudamericanos, Panamericanos y los
// Juegos, partido por partido con el motor real.
// - Juegan la Selección Argentina (delegacionParaElTorneo en engine/internacional/seleccion.js) y las selecciones de
//   América de la región, cada una con sus mejores de la edad (y algunos países no van).
// - Pruebas: equipos (sistema olímpico), dobles, mixto e individual, en ese orden, con el sistema de grupos y llave
//   de la FATM (engine/nacional/sistemaFatm.js) sin cruces entre jugadores del mismo país de entrada. Siembra: el
//   ranking mundial de la categoría (si tiene) y, si no, el nivel.
// - Suman puntos al ranking mundial (individual), medallas (fama, historial), pase directo a la Selección del año
//   siguiente y lugares en el Mundial Juvenil. Los argentinos cargan el cansancio del viaje y esa semana no juegan
//   lo demás (salirDeViaje); los de afuera llegan descansados.

import { TORNEOS_CONTINENTALES, CUPOS, SISTEMA_EQUIPOS, ASISTENCIA, CANSANCIO_VIAJE } from '../../data/internacional/continentales.js';
import { CATEGORIAS_SELECCION } from '../../data/internacional/seleccion.js';
import { SELECCIONES_AMERICA, ARGENTINA as DATOS_DE_ARGENTINA } from '../../data/internacional/paises.js';
import { PUNTOS_POR_TORNEO } from '../../data/internacional/rankingMundial.js';
import { PARTE_MEDALLA_POR_PRUEBA } from '../../data/reputacion.js';
import { semanaDeFecha } from '../../data/calendario.js';
import { nivelGeneral, salirDeViaje } from '../jugador.js';
import { jugarCompetenciaFatm, crearJugarDeModalidad, equipoDeUnJugador, marcaDePartidos, partidosDeUnJugador } from '../nacional/sistemaFatm.js';
import { descansarPadrones } from '../nacional/padrones.js';
import { registrarResultadoInternacional } from '../reputacion.js';
import { registrarResultadoMundial, puestoMundial } from './rankingMundial.js';
import { delegacionParaElTorneo, claveSeleccion, entraEnCategoria, registrarPaseDirecto } from './seleccion.js';
import { semanaAbsoluta } from './mundoExterior.js';
import { anotarResultados } from './resultadosArgentinos.js';

const ARGENTINA = 'argentina';
const RAMAS = ['m', 'f'];
const NOMBRE_RAMA = { m: 'Caballeros', f: 'Damas' };
const NOMBRE_PRUEBA = { equipos: 'Equipos', dobles: 'Dobles', mixto: 'Dobles mixto', individual: 'Individual' };
const MEDALLAS = ['oro', 'plata', 'bronce'];
// Torneos guardados en el historial.
const TORNEOS_GUARDADOS = 20;
// Edad mínima para la categoría Mayores de las selecciones de afuera (sus chicos juegan sus categorías).
const EDAD_MINIMA_MAYORES = 15;

const SEMANA_DEL_TORNEO = Object.fromEntries(Object.entries(TORNEOS_CONTINENTALES).map(([clave, t]) => [clave, semanaDeFecha(`2026-${t.fecha}`)]));

/** Torneos continentales de una semana: [clave]. */
export function torneosContinentalesDeLaSemana(anio, semana) {
  return torneosContinentalesDelAnio(anio).filter((t) => t.semana === semana).map((t) => t.clave);
}

/** Los torneos continentales de un año: [{ clave, semana }]. */
export function torneosContinentalesDelAnio(anio) {
  return Object.entries(TORNEOS_CONTINENTALES)
    .filter(([, t]) => !t.cadaAnios || (anio >= t.desde && (anio - t.desde) % t.cadaAnios === 0))
    .map(([clave]) => ({ clave, semana: SEMANA_DEL_TORNEO[clave] }));
}

/**
 * Juega un torneo continental completo.
 * @param {object} op
 * @param {string} op.clave de TORNEOS_CONTINENTALES
 * @param {{ jugador, respuestas }} [op.pedidoDeDobles] ver jugarSerie
 * @param {object} [op.inscripcionUsuario] { noViaja: true } o { categoria } si está en dos categorías del torneo
 * @param {object} [op.tecnico] el usuario como técnico de una categoría (v0.34): { categoria, alineaciones: { clave: [ids] } }; en esa
 *   categoría la delegación va como la alineó, y en equipos juega con su orden (A, la pareja del 2º y el 3º)
 * @returns {{ clave, nombre, anio, competencias: Array, medallero: Array<{ pais, oro, plata, bronce }>, viajaron: Array<string>,
 *   partidos: number }}
 *   competencias: { prueba, categoria, sexo (null en el mixto), nombre, inscriptos, podio, argentinos: [{ ids, nivel }] };
 *   viajaron: ids de los argentinos de la delegación
 */
export function jugarTorneoContinental({ mundo, clave, azar, jugadorUsuario = null, inscripcionUsuario = null, tecnico = null, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null }) {
  const torneo = TORNEOS_CONTINENTALES[clave];
  const anio = mundo.anio;
  const nombreTorneo = `${torneo.nombre} ${anio}`;
  const cupos = CUPOS[torneo.cupos];

  // Delegaciones: la argentina (con su viaje) y las de los países de la región que van, que llegan descansados.
  const argentinos = delegacionParaElTorneo(mundo, { anio, categorias: torneo.categorias, jugadorUsuario, inscripcionUsuario, tecnico });
  const viajaron = [...new Set(Object.values(argentinos).flat())];
  for (const j of viajaron) salirDeViaje(j, { evento: nombreTorneo, conLaSeleccion: true, cansancio: CANSANCIO_VIAJE.continental });
  descansarPadrones(mundo.internacional.selecciones);
  const paises = Object.entries(SELECCIONES_AMERICA)
    .filter(([, p]) => (torneo.region === 'america' || p.region === torneo.region) && azar.chance(ASISTENCIA.base + ASISTENCIA.porActividad * p.actividad))
    .map(([pais]) => pais);

  const contexto = { azar, ausencias: new Map(), jugarPartidoDe, decidirAbandono, pedidoDeDobles, partidos: 0, singles: [], singlesDeEquipos: [], partidosDeParejas: [], series: [], ambito: 'internacional', sistemaEquipos: SISTEMA_EQUIPOS };
  const competencias = [];
  const partidosDelUsuario = []; // los partidos del usuario por competencia (para su historial; no se guardan en el mundo)
  const medallero = new Map();
  const porId = new Map();
  const listas = {}; // categoría → rama → país → jugadores en su orden
  for (const categoria of torneo.categorias) {
    listas[categoria] = {};
    for (const sexo of RAMAS) {
      const porPais = { [ARGENTINA]: argentinos[claveSeleccion(categoria, sexo)] ?? [] };
      for (const pais of paises) porPais[pais] = mejoresDelPais(mundo, pais, categoria, sexo);
      for (const lista of Object.values(porPais)) for (const j of lista) porId.set(j.id, j);
      listas[categoria][sexo] = porPais;
    }
  }

  for (const prueba of torneo.pruebas) {
    for (const categoria of torneo.categorias) {
      const ramas = prueba === 'mixto' ? [null] : RAMAS;
      for (const sexo of ramas) {
        const participantes = inscriptos(prueba, listas[categoria], sexo, cupos, categoria, clave, tecnico?.categoria === categoria);
        const nombre = `${nombreTorneo}, ${NOMBRE_PRUEBA[prueba]} ${CATEGORIAS_SELECCION[categoria].nombre}${sexo ? ` ${NOMBRE_RAMA[sexo]}` : ''}`;
        if (participantes.length < 2) continue;
        const valor = valorDeSiembra(mundo, categoria);
        const marca = marcaDePartidos(contexto);
        const resultado = jugarCompetenciaFatm({
          participantes, jugar: crearJugarDeModalidad(prueba, nombre, contexto), azar, valor, grupoDe: paisDe,
        });
        const competencia = { prueba, categoria, sexo, nombre, inscriptos: participantes.length, ...resultado };
        registrarResultados({ mundo, torneo, competencia, porId, medallero, anio, nombre });
        if (jugadorUsuario) {
          const suyos = partidosDeUnJugador(contexto, marca, jugadorUsuario.id);
          const equipo = prueba === 'equipos' ? equipoDeUnJugador(contexto, marca, jugadorUsuario.id) : null;
          if (suyos.length || equipo) partidosDelUsuario.push({ nombre, partidos: suyos, ...(equipo ? { equipo } : {}) });
        }
        competencias.push({
          prueba, categoria, sexo, nombre, inscriptos: participantes.length, podio: resultado.podio,
          argentinos: resultado.posiciones.filter((p) => p.afiliada === ARGENTINA).map((p) => ({ ids: p.ids, nivel: p.nivel, llave: p.llave })),
        });
      }
    }
  }

  const resumen = {
    clave, nombre: nombreTorneo, anio, competencias,
    medallero: [...medallero].map(([pais, m]) => ({ pais, ...m })).sort((a, b) => b.oro - a.oro || b.plata - a.plata || b.bronce - a.bronce),
    viajaron: viajaron.map((j) => j.id), partidosDelUsuario,
    partidos: contexto.partidos + contexto.singles.length,
  };
  const historial = mundo.internacional.continentales;
  historial.push({ clave, nombre: nombreTorneo, anio, medallero: resumen.medallero, competencias });
  if (historial.length > TORNEOS_GUARDADOS) historial.splice(0, historial.length - TORNEOS_GUARDADOS);
  anotarResultados(mundo.internacional.resultadosArgentinos, resumen);
  return resumen;
}

/** Los mejores de un país de afuera para una categoría y rama (por nivel; su federación los conoce). */
function mejoresDelPais(mundo, pais, categoria, sexo) {
  const entra = (j) => j.sexo === sexo && !j.retirado && entraEnCategoria(j.edad, categoria) && (categoria !== 'mayores' || j.edad >= EDAD_MINIMA_MAYORES);
  return mundo.internacional.selecciones[pais].jugadores.filter(entra).sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
}

/** País de un jugador, pareja o equipo. */
function paisDe(participante) {
  if (participante.jugadores) return participante.pais;
  return participante.pais ?? ARGENTINA;
}

/**
 * Inscriptos de una prueba: los primeros de cada país (individual), sus parejas (el 1º con el 2º, el 3º con el 4º),
 * los mixtos (el 1º con la 1ª…) o su equipo (mínimo 3, el del sistema olímpico). Con técnico (el usuario), el equipo argentino
 * juega en el orden de la delegación (ordenDelTecnico).
 */
function inscriptos(prueba, porRama, sexo, cupos, categoria, clave, conTecnico) {
  if (prueba === 'mixto') {
    const paises = Object.keys(porRama.m);
    return paises.flatMap((pais) => {
      const [hombres, mujeres] = [porRama.m[pais] ?? [], porRama.f[pais] ?? []];
      return Array.from({ length: Math.min(cupos.mixtos, hombres.length, mujeres.length) }, (_, i) => entidad(`${clave}-${categoria}-mx-${pais}-${i}`, pais, [hombres[i], mujeres[i]]));
    });
  }
  const porPais = porRama[sexo];
  if (prueba === 'individual') return Object.values(porPais).flatMap((lista) => lista.slice(0, cupos.individual));
  if (prueba === 'dobles') {
    return Object.entries(porPais).flatMap(([pais, lista]) => Array.from(
      { length: Math.min(cupos.parejas, Math.floor(lista.length / 2)) },
      (_, i) => entidad(`${clave}-${categoria}-${sexo}-d-${pais}-${i}`, pais, lista.slice(i * 2, i * 2 + 2)),
    ));
  }
  return Object.entries(porPais)
    .filter(([, lista]) => lista.length >= 3)
    .map(([pais, lista]) => ({ ...entidad(`${clave}-${categoria}-${sexo}-e-${pais}`, pais, lista.slice(0, cupos.equipo)), nombre: (SELECCIONES_AMERICA[pais] ?? DATOS_DE_ARGENTINA).nombre, ordenDelTecnico: conTecnico && pais === ARGENTINA }));
}

/** Pareja o equipo de un país. Siembra: el nivel de sus 2 mejores. */
function entidad(id, pais, jugadores) {
  const niveles = jugadores.map(nivelGeneral).sort((a, b) => b - a);
  return { id, pais, afiliada: pais, jugadores, siembra: niveles[0] + (niveles[1] ?? 0) };
}

/**
 * Siembra: el ranking mundial de la categoría (los rankeados primero, por puesto) y, sin ranking, el nivel. Parejas
 * y equipos, por su siembra.
 */
function valorDeSiembra(mundo, categoria) {
  const lista = CATEGORIAS_SELECCION[categoria].listaMundial;
  return (p) => {
    if (p.jugadores) return p.siembra;
    const puesto = lista ? puestoMundial(mundo.internacional.ranking, lista, p.id) : null;
    return puesto ? 1e6 - puesto : nivelGeneral(p);
  };
}

/**
 * Lo que deja una competencia: puntos del ranking mundial y fama (individual), medallas (historial y fama, con la parte
 * de la prueba), pase directo (oro o plata individual de un argentino) y clasificados al Mundial Juvenil.
 */
function registrarResultados({ mundo, torneo, competencia, porId, medallero, anio, nombre }) {
  const { prueba, categoria, sexo, posiciones } = competencia;
  const lista = CATEGORIAS_SELECCION[categoria].listaMundial;
  const tabla = torneo.puntos && lista && prueba === 'individual' ? PUNTOS_POR_TORNEO[torneo.puntos] : null;
  const semana = semanaAbsoluta(anio, mundo.semana);
  const clasificados = mundo.internacional.clasificadosMundialJuvenil;
  if (torneo.clasificaMundialJuvenil && clasificados.anio !== anio) Object.assign(clasificados, { anio, ids: [] });

  for (const p of posiciones) {
    const enLlave = p.llave === 'A';
    const medalla = enLlave && p.nivel <= 3 ? MEDALLAS[p.nivel - 1] : null;
    if (medalla) {
      const conteo = medallero.get(p.afiliada) ?? { oro: 0, plata: 0, bronce: 0 };
      conteo[medalla] += 1;
      medallero.set(p.afiliada, conteo);
    }
    for (const id of p.ids) {
      const j = porId.get(id);
      if (!j) continue;
      const puntos = tabla ? tabla[p.nivel - 1] ?? 0 : 0;
      if (puntos > 0) registrarResultadoMundial(mundo.internacional.ranking, lista, id, { puntos, semana, continental: Boolean(torneo.continental), evento: nombre });
      if (medalla) j.historial.medallasInternacionales[medalla] += 1;
      registrarResultadoInternacional(j, { puntos, tipoPuntos: torneo.medallas, puesto: enLlave ? p.nivel : 99, parteMedalla: PARTE_MEDALLA_POR_PRUEBA[prueba] });
    }
    if (prueba !== 'individual' || !enLlave) continue;
    if (torneo.paseDirecto && p.nivel <= 2 && p.afiliada === ARGENTINA) registrarPaseDirecto(mundo, anio, categoria, sexo, p.id);
    if (torneo.clasificaMundialJuvenil && p.nivel <= torneo.clasificaMundialJuvenil) clasificados.ids.push(p.id);
  }
}
