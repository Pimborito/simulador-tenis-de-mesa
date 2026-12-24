// Técnico de la Selección (v0.34): el entrenador principal dirige una categoría de la Selección Argentina (las dos ramas).
// Estado en partida.entrenador:
//   tecnico: null | { categoria, desde: { anio, semana }, aprobacion (0 a 100), avisado, convocatorias: { clave: [ids] },
//     alineaciones: { clave: [ids] }, viajes: { id del torneo: { anio, ids } }, torneos: [{ anio, clave, nombre, medallas, competencias, puntos, esperados,
//     aprobacion }] } (esperados: los puntos que pedía la federación; null en el circuito, donde no se espera nada)
//   cargosDeTecnico: [{ categoria, desde: { anio }, hasta: { anio } | null, motivo: null | 'renuncia' | 'despido' | 'retiro' }]
//   medallasDeSeleccion: { oro, plata, bronce, olimpicas }   las de todas sus delegaciones (olimpicas: cuántas fueron de los Juegos)
// Qué decide (todo opcional, ver aplicarDecisionesDelTecnico): a quiénes convoca a los selectivos (en los lugares que no son
// del Ranking Nacional), cómo alinea a la delegación en cada torneo continental (el orden define quién es A, las parejas
// de dobles y los mixtos), a quiénes manda a cada torneo del circuito (el Mundial, los Juegos, el Mundial Juvenil y los WTT;
// v0.35) y a quién va a mirar. Lo que ve de cada jugador sale de su Rating FATM y de lo que lo miró
// (las mismas observaciones del scouting). La federación lo evalúa después de cada torneo de su categoría por las medallas,
// contra lo que Argentina viene sacando en ese torneo (loQueEspera, v0.113.0),
// y lo echa si la aprobación cae; los puestos de sus convocados en el Mundial, los Juegos y el Mundial Juvenil también cuentan.
// El mundo lo ejecuta (engine/internacional/seleccion.js, continental.js y mundoExterior.js). Valores en
// data/seleccionTecnica.js.

import { TECNICO } from '../../data/seleccionTecnica.js';
import { SCOUTING, ACCIONES } from '../../data/entrenador.js';
import { CATEGORIAS_SELECCION } from '../../data/internacional/seleccion.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { RATING_FATM } from '../../data/rankingNacional.js';
import { ENTRENADOR } from '../../data/economia.js';
import { nivelGeneral } from '../jugador.js';
import { limitar } from '../util.js';
import { precio } from '../economia/cuenta.js';
import { puedeSerTecnicoDe } from './cursos.js';
import { observar, potencialReal } from './scouting.js';
import {
  claveSeleccion, entraEnCategoria, jugadoresArgentinos, seleccionDe, semanaDeLaConvocatoria, semanaDelSelectivo, categoriaDeSeleccionDeLista,
} from '../internacional/seleccion.js';
import { torneosContinentalesDeLaSemana } from '../internacional/continental.js';
import { torneosDeAfueraDeLaSemana } from '../internacional/mundoExterior.js';
import { MEDALLAS, puntosDeMedallas, resultadoArgentino } from '../internacional/resultadosArgentinos.js';

const RAMAS = ['m', 'f'];
const ARGENTINA = 'argentina';

export function crearMedallasDeSeleccion() {
  return { oro: 0, plata: 0, bronce: 0, olimpicas: 0 };
}

/** Las categorías que puede dirigir hoy: las que pide su curso y su prestigio (solo el principal). */
export function categoriasQuePuedeDirigir(entrenador) {
  if (entrenador.rol !== 'principal') return [];
  return Object.entries(TECNICO.categorias)
    .filter(([, c]) => puedeSerTecnicoDe(entrenador.formacion, c.alcance) && entrenador.prestigio >= c.prestigioMinimo)
    .map(([categoria]) => categoria);
}

/**
 * La oferta de la federación cuando abre el libro de pases (null si no hay): al principal que no dirige ninguna categoría y
 * cumple lo que pide alguna. Sale la de mayor categoría con más chance (la de menor, con menos).
 * @returns {{ categoria }|null}
 */
export function ofertaDeSeleccion(azar, entrenador) {
  if (entrenador.tecnico) return null;
  const posibles = categoriasQuePuedeDirigir(entrenador);
  if (!posibles.length) return null;
  const o = TECNICO.oferta;
  if (!azar.chance(Math.min(o.maximo, o.base + entrenador.prestigio * o.porPrestigio))) return null;
  return { categoria: azar.elegir(posibles) };
}

/** Acepta la oferta pendiente: empieza a dirigir la categoría. */
export function aceptarSeleccion(partida) {
  const { entrenador, mundo } = partida;
  const oferta = partida.ofertasPendientes.seleccion;
  if (!oferta) throw new Error('No hay una oferta de la Selección');
  if (entrenador.tecnico) throw new Error('Ya dirige una categoría');
  if (!categoriasQuePuedeDirigir(entrenador).includes(oferta.categoria)) throw new Error(`No puede dirigir ${CATEGORIAS_SELECCION[oferta.categoria].nombre}`);
  entrenador.tecnico = {
    categoria: oferta.categoria, desde: { anio: mundo.anio, semana: mundo.semana }, aprobacion: TECNICO.aprobacion.inicial, avisado: false,
    convocatorias: {}, alineaciones: {}, viajes: {}, torneos: [],
  };
  entrenador.cargosDeTecnico.push({ categoria: oferta.categoria, desde: { anio: mundo.anio }, hasta: null, motivo: null });
  partida.ofertasPendientes.seleccion = null;
}

/** Rechaza la oferta pendiente. */
export function rechazarSeleccion(partida) {
  partida.ofertasPendientes.seleccion = null;
}

/** Deja el cargo (renuncia, la federación lo echa o se retira). Lo hecho queda en el historial. */
export function dejarSeleccion(partida, motivo = 'renuncia') {
  const { entrenador, mundo } = partida;
  if (!entrenador?.tecnico) return false;
  const cargo = entrenador.cargosDeTecnico.findLast((c) => !c.hasta);
  if (cargo) Object.assign(cargo, { hasta: { anio: mundo.anio }, motivo });
  entrenador.tecnico = null;
  return true;
}

/** Las claves de selección (categoría y rama) de su cargo. */
export function clavesDelTecnico(tecnico) {
  return RAMAS.map((sexo) => claveSeleccion(tecnico.categoria, sexo));
}

/**
 * Lo que ve de un jugador: su nivel (con el error de lo poco que lo miró) y, si lo miró, su potencial. Sin mirarlo, el nivel
 * sale de su Rating FATM, que es público (null si nunca jugó un torneo nacional).
 * @returns {{ id, nombre, edad, sexo, observaciones, nivel: number|null, potencial: [number, number]|null, ratingFatm }}
 */
export function fichaDelJugador(entrenador, jugador) {
  const informe = entrenador.informes[jugador.id];
  const v = TECNICO.vista;
  let nivel = null;
  let potencial = null;
  if (informe) {
    const util = Math.min(Math.max(1, informe.observaciones), v.observacionesMaximasUtiles);
    nivel = nivelGeneral(jugador) + informe.sesgo * (v.errorDeLaPrimeraMirada / SCOUTING.errorInicial) / Math.sqrt(util);
    const errorPotencial = SCOUTING.errorInicial / Math.sqrt(util);
    const centro = potencialReal(jugador) + informe.sesgo * (errorPotencial / SCOUTING.errorInicial);
    potencial = [Math.round(centro - errorPotencial), Math.round(centro + errorPotencial)];
    nivel = Math.round(nivel * 10) / 10;
  } else if (jugador.ratingFatm != null) {
    const { base, porNivel } = RATING_FATM;
    nivel = Math.round((porNivel.nivelDesde + (jugador.ratingFatm - base) / porNivel.puntosPorNivel) * 10) / 10;
  }
  return {
    id: jugador.id, nombre: jugador.nombre, edad: jugador.edad, sexo: jugador.sexo,
    observaciones: informe?.observaciones ?? 0, nivel, potencial, ratingFatm: jugador.ratingFatm ?? null,
  };
}

/** Su valor para convocarlo: el nivel que ve y, en los menores de 19, un poco de lo que ve de potencial. */
function valorParaConvocar(ficha) {
  const nivel = ficha.nivel ?? 0;
  const potencial = ficha.potencial && ficha.edad < 19 ? Math.max(0, (ficha.potencial[0] + ficha.potencial[1]) / 2 - nivel) * 0.3 : 0;
  return nivel + potencial;
}

/**
 * Los jugadores que puede convocar a una selección, con lo que ve de cada uno, de mayor a menor valor para convocar. Con
 * `siguienteAnio`, los que entran en la categoría el año que viene (el selectivo arma la Selección de ese año).
 * @returns {Array<ReturnType<typeof fichaDelJugador>>}
 */
export function candidatosDeLaSeleccion(partida, clave, { siguienteAnio = false } = {}) {
  const { mundo, entrenador } = partida;
  const [categoria, sexo] = clave.split('-');
  const sumar = siguienteAnio ? 1 : 0;
  return jugadoresArgentinos(mundo)
    .filter((j) => j.sexo === sexo && entraEnCategoria(j.edad + sumar, categoria))
    .map((j) => fichaDelJugador(entrenador, j))
    .sort((a, b) => valorParaConvocar(b) - valorParaConvocar(a));
}

/** Los que forman hoy la selección de su categoría en una rama (titulares y suplentes), en el orden de la federación. */
export function integrantesDeSuSeleccion(partida, clave) {
  const { mundo } = partida;
  const [categoria, sexo] = clave.split('-');
  const seleccion = seleccionDe(mundo, mundo.anio, categoria, sexo);
  const porId = new Map(jugadoresArgentinos(mundo).map((j) => [j.id, j]));
  return [...(seleccion?.titulares ?? []), ...(seleccion?.suplentes ?? [])].map((id) => porId.get(id)).filter(Boolean);
}

/**
 * Lo que viene en la semana que se juega (para recordárselo y para que decida): si se cierra la lista de su selectivo (la última en que
 * puede convocar) o se juega, los torneos
 * continentales donde va su categoría y los del circuito (Mundial, Juegos, Mundial Juvenil y WTT) con cuadro de su categoría.
 * @returns {{ convocatoria: boolean, selectivo: boolean, torneos: Array<{ clave, nombre }>, circuito: Array<{ id, nombre, tipo, porSeleccion, rankingMaximo }> }}
 */
export function proximosDeLaSeleccion(partida) {
  const { mundo, entrenador } = partida;
  const t = entrenador.tecnico;
  if (!t) return { convocatoria: false, selectivo: false, torneos: [], circuito: [] };
  return {
    convocatoria: semanaDeLaConvocatoria(t.categoria) === mundo.semana,
    selectivo: semanaDelSelectivo(t.categoria) === mundo.semana,
    torneos: torneosContinentalesDeLaSemana(mundo.anio, mundo.semana)
      .filter((clave) => TORNEOS_CONTINENTALES[clave].categorias.includes(t.categoria))
      .map((clave) => ({ clave, nombre: TORNEOS_CONTINENTALES[clave].nombre })),
    circuito: torneosDeAfueraDeLaSemana(mundo.anio, mundo.semana)
      .filter((x) => x.listas.some((l) => categoriaDeSeleccionDeLista(l) === t.categoria))
      .map(({ id, nombre, tipo, porSeleccion, rankingMaximo }) => ({ id, nombre, tipo, porSeleccion, rankingMaximo })),
  };
}

/** Lo que el mundo necesita de su cargo para jugar la semana de un año (null si no dirige). */
export function contextoDelTecnico(entrenador, anio) {
  const t = entrenador?.tecnico;
  if (!t) return null;
  const viajes = Object.fromEntries(Object.entries(t.viajes).filter(([, v]) => v.anio === anio).map(([id, v]) => [id, v.ids]));
  return { categoria: t.categoria, convocatorias: t.convocatorias, alineaciones: t.alineaciones, viajes };
}

/**
 * Aplica lo que decide esta semana. Cada lista que arma (convocatoria, alineación o quiénes viajan a un torneo del circuito)
 * gasta una acción y cada jugador que va a mirar, dos más y un viaje. La convocatoria y la alineación quedan guardadas hasta
 * que las cambie; la lista de un torneo vale solo para ese torneo de este año.
 * @param {object} decision { convocatoria: { clave: [ids] }, alineacion: { clave: [ids] }, anotar: { id del torneo: [ids] },
 *   mirar: [ids], dejar: true }
 * @param {object} op { hacer (gasta acciones de la semana; false si no alcanza), pagarViaje () => boolean, avisos }
 * @returns {{ convocatorias: Array<string>, alineaciones: Array<string>, viajes: Array<string>, mirados: Array<string>, dejo: boolean }}
 */
export function aplicarDecisionesDelTecnico(partida, decision, { hacer, pagarViaje, avisos }) {
  const hecho = { convocatorias: [], alineaciones: [], viajes: [], mirados: [], dejo: false };
  const { entrenador, mundo, azar } = partida;
  const t = entrenador.tecnico;
  if (!t || !decision) return hecho;
  if (decision.dejar) {
    hecho.dejo = dejarSeleccion(partida, 'renuncia');
    return hecho;
  }
  const claves = clavesDelTecnico(t);
  for (const [campo, destino, lista] of [['convocatoria', t.convocatorias, hecho.convocatorias], ['alineacion', t.alineaciones, hecho.alineaciones]]) {
    for (const [clave, ids] of Object.entries(decision[campo] ?? {})) {
      if (!claves.includes(clave)) { avisos.push(`${clave} no es de su categoría`); continue; }
      if (!hacer(ACCIONES.convocar.costo, campo === 'convocatoria' ? 'armar una convocatoria' : 'armar una alineación')) continue;
      destino[clave] = [...new Set(ids)];
      lista.push(clave);
    }
  }
  for (const [torneoId, viaje] of Object.entries(t.viajes)) if (viaje.anio < mundo.anio) delete t.viajes[torneoId];
  const delCircuito = new Set(torneosDeAfueraDeLaSemana(mundo.anio, mundo.semana).map((x) => x.id));
  for (const [torneoId, ids] of Object.entries(decision.anotar ?? {})) {
    if (!delCircuito.has(torneoId)) { avisos.push(`${torneoId} no se juega esta semana`); continue; }
    if (!hacer(ACCIONES.convocar.costo, 'armar la lista de un torneo')) continue;
    t.viajes[torneoId] = { anio: mundo.anio, ids: [...new Set(ids)] };
    hecho.viajes.push(torneoId);
  }
  const argentinos = new Map(jugadoresArgentinos(mundo).map((j) => [j.id, j]));
  for (const id of decision.mirar ?? []) {
    const j = argentinos.get(id);
    if (!j || !claves.includes(claveSeleccion(t.categoria, j.sexo))) continue;
    if (!pagarViaje() || !hacer(ACCIONES.mirarSeleccionable.costo, 'ir a ver a un jugador')) continue;
    observar(entrenador, j, azar);
    hecho.mirados.push(id);
  }
  return hecho;
}

/** Sueldo de una semana de la federación. */
export function sueldoDeSeleccion(cuenta, entrenador) {
  const t = entrenador.tecnico;
  if (!t) return 0;
  return precio(cuenta, ENTRENADOR.sueldoSemanalBase * TECNICO.sueldo[t.categoria]);
}

/**
 * Lo que la federación espera de una categoría en un torneo continental, en puntos de medalla por competencia: el punto de partida y las últimas
 * ediciones, sin contar la del año `anio` (la que se está evaluando).
 */
export function loQueEspera(mundo, clave, categoria, anio = Infinity) {
  const { esperado, ediciones, pesoDelPuntoDePartida } = TECNICO.aprobacion;
  const anteriores = (mundo.internacional.resultadosArgentinos[clave]?.[categoria] ?? []).filter((e) => e.anio < anio).slice(-ediciones);
  return (esperado[categoria][clave] * pesoDelPuntoDePartida + anteriores.reduce((s, e) => s + e.puntos, 0)) / (pesoDelPuntoDePartida + anteriores.length);
}

/**
 * Después de la semana del mundo: evalúa cada torneo continental jugado de su categoría. Las medallas de su delegación
 * suman prestigio y mueven la aprobación; si cae del piso, lo echan.
 * @param {Array} continentales lo que devolvió avanzarSemanaMundo
 * @returns {Array} frenos: seleccionTorneo, seleccionAviso, seleccionDespido
 */
export function evaluarTorneos(partida, continentales) {
  const { entrenador, mundo } = partida;
  const cfg = TECNICO.aprobacion;
  const frenos = [];
  for (const torneo of continentales) {
    const t = entrenador.tecnico;
    if (!t) break;
    const resultado = resultadoArgentino(torneo, t.categoria);
    if (!resultado) continue;
    const { medallas, competencias, puntos } = resultado;
    const esperados = loQueEspera(mundo, torneo.clave, t.categoria, torneo.anio) * competencias;
    t.aprobacion = limitar(t.aprobacion + Math.min(cfg.maximaDiferencia, (puntos - esperados) / esperados) * cfg.pesoDeLaDiferencia, 0, 100);
    t.aprobacion += (50 - t.aprobacion) * cfg.vueltaAlPromedioPorTorneo;
    for (const m of MEDALLAS) {
      entrenador.medallasDeSeleccion[m] += medallas[m];
      entrenador.prestigio = limitar(entrenador.prestigio + medallas[m] * TECNICO.prestigio.porMedalla[m] * TECNICO.prestigio.porCategoria[t.categoria], 0, 100);
    }
    t.torneos.push({ anio: mundo.anio, clave: torneo.clave, nombre: torneo.nombre, medallas, competencias, puntos, esperados, aprobacion: Math.round(t.aprobacion) });
    if (t.torneos.length > TECNICO.historialDeTorneos) t.torneos.splice(0, t.torneos.length - TECNICO.historialDeTorneos);
    frenos.push({ tipo: 'seleccionTorneo', categoria: t.categoria, torneo: torneo.nombre, medallas, puntos, esperados, aprobacion: Math.round(t.aprobacion) });
    if (t.aprobacion <= cfg.despideDebajoDe) {
      dejarSeleccion(partida, 'despido');
      frenos.push({ tipo: 'seleccionDespido', categoria: t.categoria });
    } else if (t.aprobacion < cfg.avisaDebajoDe && !t.avisado) {
      t.avisado = true;
      frenos.push({ tipo: 'seleccionAviso', categoria: t.categoria, aprobacion: Math.round(t.aprobacion) });
    } else if (t.aprobacion >= cfg.avisaDebajoDe) t.avisado = false;
  }
  return frenos;
}

/**
 * Después de la semana del mundo: evalúa los torneos del circuito con cuadro de su categoría (el Mundial, los Juegos y el
 * Mundial Juvenil). Ahí no se espera nada de Argentina: las medallas de sus convocados suman aprobación y prestigio, y no
 * tener ninguna no resta. Los Juegos valen mucho más que el resto.
 * @param {Array} cuadros lo que devolvió jugarSemanaInternacional (avanzarSemanaMundo: internacional)
 * @returns {Array} frenos: seleccionTorneo
 */
export function evaluarCircuito(partida, cuadros) {
  const { entrenador, mundo } = partida;
  const t = entrenador.tecnico;
  const frenos = [];
  if (!t) return frenos;
  for (const [tipo, cfg] of Object.entries(TECNICO.circuito)) {
    const propios = cuadros.filter((c) => c.tipo === tipo && categoriaDeSeleccionDeLista(c.lista) === t.categoria && c.argentinos.length > 0);
    if (!propios.length) continue;
    const medallas = crearMedallasDeSeleccion();
    for (const c of propios) {
      for (const a of c.argentinos) if (a.ronda != null && a.ronda <= MEDALLAS.length) medallas[MEDALLAS[a.ronda - 1]] += 1;
    }
    const total = MEDALLAS.reduce((s, m) => s + medallas[m], 0);
    if (!total) continue;
    const puntos = puntosDeMedallas(medallas);
    t.aprobacion = limitar(t.aprobacion + puntos * cfg.sube, 0, 100);
    t.avisado = t.aprobacion < TECNICO.aprobacion.avisaDebajoDe && t.avisado;
    for (const m of MEDALLAS) {
      entrenador.medallasDeSeleccion[m] += medallas[m];
      entrenador.prestigio = limitar(entrenador.prestigio + medallas[m] * TECNICO.prestigio.porMedalla[m] * TECNICO.prestigio.porCategoria[t.categoria] * cfg.prestigio, 0, 100);
    }
    if (tipo === 'juegosOlimpicos') entrenador.medallasDeSeleccion.olimpicas += total;
    const nombre = propios[0].nombre.split(',')[0];
    t.torneos.push({ anio: mundo.anio, clave: tipo, nombre, medallas, competencias: propios.length, puntos, esperados: null, aprobacion: Math.round(t.aprobacion) });
    if (t.torneos.length > TECNICO.historialDeTorneos) t.torneos.splice(0, t.torneos.length - TECNICO.historialDeTorneos);
    frenos.push({ tipo: 'seleccionTorneo', categoria: t.categoria, torneo: nombre, medallas, puntos, esperados: null, aprobacion: Math.round(t.aprobacion) });
  }
  return frenos;
}

/** Lo de su cargo para el legado: cuántos cargos tuvo, las medallas de sus delegaciones (y cuántas fueron olímpicas) y si dirigió a Mayores. */
export function resumenDeSeleccion(entrenador) {
  const m = entrenador.medallasDeSeleccion ?? crearMedallasDeSeleccion();
  const cargos = entrenador.cargosDeTecnico ?? [];
  return {
    cargos: cargos.length, medallas: { oro: m.oro, plata: m.plata, bronce: m.bronce }, totalDeMedallas: m.oro + m.plata + m.bronce, olimpicas: m.olimpicas ?? 0,
    mayores: cargos.some((c) => c.categoria === 'mayores') ? 1 : 0,
    categorias: cargos.map((c) => ({ categoria: c.categoria, desde: c.desde.anio, hasta: c.hasta?.anio ?? null, motivo: c.motivo })),
  };
}
