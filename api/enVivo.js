// Los partidos en vivo (v0.49): el usuario juega punto a punto los partidos importantes de su semana (jugador: plan, saque,
// recepción, tercera bola y abandono por lesión; entrenador: time-out y coucheo desde el banco).
//
// El motor juega la semana de corrido y no se puede detener a la mitad (no hay Workers que esperen ni memoria compartida en
// GitHub Pages). Así que la semana se juega por repetición determinista:
//
//   1. Antes de jugar se guarda una foto de la partida (`empaquetar`).
//   2. Se juega la semana. Al llegar a un partido en vivo, o a una pausa del banco, se corta con una `PausaDeLaSemana`.
//   3. La partida vuelve a la foto y la interfaz recibe un freno `partidoEnVivo` con lo que hay que decidir.
//   4. Cada respuesta se anota. Los partidos del jugador se avanzan sobre copias de los dos jugadores y del azar ("sondeo":
//      milisegundos, la semana no se toca); las pausas del banco, rehaciendo la semana.
//   5. Cuando el partido está decidido entero, se rehace la semana desde la foto con las respuestas anotadas: sale idéntico
//      a lo que se vio y la semana sigue hasta el próximo partido en vivo o hasta el final.
//
// Sin decidir nada (`simular`), el partido sigue de corrido con la IA. Con el modo `ninguno` (ver `ajustes`) nada de esto corre.

import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { jugarPartido, jugarPartidoPorPasos } from '../engine/partido/partido.js';
import { esPuntoImportante } from '../engine/partido/presion.js';
import { manoDe, ladoEnLaMesa, caraDelGolpe } from '../engine/partido/mesa.js';
import { crearDecisorIA, crearPerfilTactico, tendenciasDescubiertas } from '../engine/partido/ia.js';
import { restaurarAzar } from '../engine/azar.js';
import { empaquetar, desempaquetar } from '../guardado/formato.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from '../engine/partido/efectividad.js';
import { descubiertoPorZona, ajusteDeRango, rangoDeGolpe } from '../engine/partido/posicion.js';
import { FAMILIA_DE_GOLPE, SAQUES_DETALLADOS as SAQUES, RECEPCIONES_DETALLADAS as RECEPCIONES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, PELOTEO_DETALLADO as GOLPES_PELOTEO, ZONAS, PLANES_TACTICOS } from '../data/golpes.js';
import { PRESENCIA } from '../data/entrenador.js';
import { TIPOS_EVENTO } from '../data/calendario.js';
import { PARTIDO_EN_VIVO } from '../data/partidoEnVivo.js';
import { CONSEJOS } from '../data/consejos.js';
import { consejoDePartido, ajusteDeSet } from '../engine/carrera/consejos.js';
import { cambiarRelacion } from '../engine/carrera/profe.js';
import { vistaDeUnEntrenamiento } from './vistas/jugador.js';

/** Corta la semana en una decisión del usuario. */
class PausaDeLaSemana extends Error {
  constructor(decision, ubicacion) {
    super('pausa');
    this.decision = decision;
    this.ubicacion = ubicacion;
  }
}

/** Corta un partido (en el sondeo o al repetirlo) cuando falta una respuesta. */
class PausaDelPartido extends Error {
  constructor(decision) {
    super('pausa del partido');
    this.decision = decision;
  }
}

const SIMULAR = { clave: 'simular', texto: 'Simular el resto del partido' };
const NADA = { clave: 'nada', texto: 'No hacer nada' };
const nombreDeZona = (z) => PARTIDO_EN_VIVO.zonas[z] ?? z;
const planes = () => Object.entries(PLANES_TACTICOS).map(([clave, p]) => ({ clave, nombre: p.nombre }));

// --- Los golpes de un punto, vistos desde el usuario (v0.59) -------------------------------------------------------------

const GOLPES_POR_FASE = { saque: SAQUES, recepcion: RECEPCIONES, tercera: TERCERAS_BOLAS, peloteo: GOLPES_PELOTEO };
const MOTIVOS_DEL_PUNTO = { ganador: 'Pelota ganadora', error: 'Error no forzado', errorSaque: 'Error de saque', resistencia: 'Punto larguísimo' };
const redondear = (n) => Math.round(n * 100) / 100;

/** Los golpes del punto en orden: quién pega (`usuario` o `rival`), la fase, el golpe, la zona a la que va (y `ladoEnLaMesa`, `cara` y `cambioDeLado`, v0.77) y si salió bien (con su calidad) o fue error. `manos`: `{ usuario, rival }`. */
function golpesDelUsuario(golpes, sacaElUsuario, manos) {
  return golpes.map((g, i) => {
    const pegaElUsuario = (g.quien === 0) === sacaElUsuario;
    return {
      quien: pegaElUsuario ? 'usuario' : 'rival',
      fase: g.fase, golpe: g.golpe, nombre: GOLPES_POR_FASE[g.fase][g.golpe].nombre, familia: FAMILIA_DE_GOLPE[g.golpe],
      ...(g.zona ? { zona: g.zona, zonaTexto: nombreDeZona(g.zona), ladoEnLaMesa: ladoEnLaMesa(g.zona, pegaElUsuario ? manos.rival : manos.usuario, !pegaElUsuario) } : {}), // v0.77: dónde cae la pelota en la mesa (la recibe el otro)
      ...caraDelGolpe(golpes, i), // v0.77: la cara con la que pega (la zona de la pelota que le llegó) y si fue un cambio de lado
      resultado: g.resultado === 'error' ? 'error' : 'bien',
      ...(g.calidad !== undefined ? { calidad: redondear(g.calidad) } : {}),
      ...(g.pelota ? { pelota: g.pelota } : {}), // v0.62: cómo salió la pelota (ver engine/partido/pelota.js)
      ...(g.tipoDeError ? { tipoDeError: g.tipoDeError } : {}), // v0.62.3: cómo falló (`red`, `largo` o `ancho`; solo una etiqueta para animar)
      ...(g.posicion ? { posicion: g.posicion, posicionRival: g.posicionRival } : {}), // v0.63.0: dónde estaba el que pega al golpear y dónde el rival (ver engine/partido/posicion.js)
    };
  });
}

/** Cómo terminó el punto: el motivo del motor y quién falló (`null` si no falló nadie: lo definió la resistencia en un punto larguísimo). */
function cierreDelPunto(final, golpes) {
  const ultimo = golpes.at(-1);
  const falla = ultimo.resultado === 'error' ? ultimo.quien : null;
  const motivo = falla ? final : 'resistencia';
  return { motivo, motivoTexto: MOTIVOS_DEL_PUNTO[motivo], falla };
}

/** Lo que ya se mostraba de cada punto antes de la v0.59 (`ultimosPuntos` no cambia de forma). */
const puntoSinGolpes = ({ set, marcador, ganoElUsuario, sacaElUsuario }) => ({ set, marcador, ganoElUsuario, sacaElUsuario });

/** Un punto del partido con su identificador (`partido.punto`, estable dentro de la semana). */
const puntoPublico = (numeroDePartido, punto) => ({ id: `${numeroDePartido}.${punto.numero}`, ...punto });

// --- Lo que se decide ---------------------------------------------------------------------------------------------------

/** El partido visto desde el lado del usuario. */
function situacionDelPartido(sit, lado) {
  return {
    set: sit.setNumero,
    marcador: [sit.marcador[lado], sit.marcador[1 - lado]],
    sets: [sit.setsGanados[lado], sit.setsGanados[1 - lado]],
    puntoClave: sit.puntoClave,
    sacaElUsuario: sit.sacadorIndice === lado,
  };
}

const tendenciasDelRival = (sit) => tendenciasDescubiertas(sit.propio, sit.ctxRival.observaciones).slice(0, PARTIDO_EN_VIVO.tendenciasMaximas);

/** Qué tan bien le sale un golpe la pelota que llega: `buena`, `normal` o `mala` (los cortes están en PARTIDO_EN_VIVO.condicionDeUso). */
function condicionDeUso(afinidad) {
  const c = PARTIDO_EN_VIVO.condicionDeUso;
  return afinidad >= c.buena ? 'buena' : afinidad <= c.mala ? 'mala' : 'normal';
}
/** La afinidad con la pelota que llega de cada golpe, o `null` si no llega ninguna (el saque). Recepción y golpes usan reglas distintas. */
const afinidadesDe = (tipo, sit) => (!sit.pelotaQueLlega ? null : (clave) => (tipo === 'recepcion'
  ? efectividadDeRecepcion(clave, sit.pelotaQueLlega)
  : efectividadDeGolpe(clave, sit.pelotaQueLlega) + (sit.posicion ? ajusteDeRango(clave, sit.posicion) : 0))); // v0.63.3: fuera de su rango de distancia, el golpe cuesta
/** Si el golpe está dentro de su rango de distancia a la mesa (v0.63.3, rango suave: igual se puede elegir). Recepción y saque no tienen rango. */
const rangosDe = (tipo, sit) => (tipo === 'recepcion' || !sit.posicion ? null : (clave) => {
  const r = rangoDeGolpe(clave, sit.posicion);
  return { enRango: r.enRango, ...(r.enRango ? {} : { motivo: r.motivo }) };
});

/** Las doce (o nueve) combinaciones de golpe y zona, con la clave `golpe:zona` (y la condición de uso del golpe, v0.62.3). */
const combinaciones = (golpes, afinidad = null) => Object.entries(golpes).flatMap(([clave, g]) => ZONAS.map((zona) => ({
  clave: `${clave}:${zona}`, texto: `${g.nombre} · ${nombreDeZona(zona)}`, ...(afinidad ? { condicion: condicionDeUso(afinidad(clave)) } : {}),
})));
/** `posRival`: dónde está parado el rival; si viene, cada zona trae `descubierto` (de 0 a 1: qué tan expuesto queda si la pelota va ahí). */
const elecciones = (golpes, afinidad = null, posRival = null, rango = null) => {
  const descubierto = posRival ? descubiertoPorZona(posRival) : null;
  return {
  golpes: Object.entries(golpes).map(([clave, g]) => ({
    clave, nombre: g.nombre, riesgo: g.riesgo, familia: FAMILIA_DE_GOLPE[clave],
    ...(afinidad ? { condicion: condicionDeUso(afinidad(clave)), afinidad: redondear(afinidad(clave)) } : {}),
    ...(rango ? rango(clave) : {}),
  })),
  zonas: ZONAS.map((clave) => ({ clave, nombre: nombreDeZona(clave), ...(descubierto ? { descubierto: descubierto[clave] } : {}) })),
  };
};

/** Lo que el profe le dice antes de salir (engine/carrera/consejos.js), con las claves de lo que sugiere; null si no hay profe. */
function consejoDelPlan(consejo) {
  if (!consejo) return null;
  const nombre = (grupo, clave) => ({ clave, nombre: grupo[clave].nombre });
  return {
    texto: consejo.texto, seguridad: consejo.seguridad, opcionSugerida: `plan:${consejo.plan}`,
    plan: nombre(PLANES_TACTICOS, consejo.plan), saque: nombre(SAQUES, consejo.saque), tercera: nombre(TERCERAS_BOLAS, consejo.tercera),
  };
}

/** Entre sets (en el primer punto de cada set desde el segundo) el profe ajusta la recepción según el saque que más repite el rival. */
function ajusteDelProfe(sit, tendencias) {
  if (sit.setNumero < 2 || sit.marcador[0] !== 0 || sit.marcador[1] !== 0) return null;
  const ajuste = ajusteDeSet(tendencias, sit.propio);
  return ajuste && { texto: ajuste.texto, saque: ajuste.saque, recepcion: { clave: ajuste.recepcion, nombre: RECEPCIONES[ajuste.recepcion].nombre } };
}

/** Arma la decisión que se le muestra al usuario. */
function armarDecision(tipo, sit, lado, consejo = null) {
  if (tipo === 'plan') {
    return { tipo, titulo: 'Plan del partido', texto: 'Cómo querés jugar este partido.', situacion: {}, elecciones: { planes: planes() },
      opciones: planes().map((p) => ({ clave: `plan:${p.clave}`, texto: p.nombre })), consejoDelProfe: consejoDelPlan(consejo) };
  }
  if (tipo === 'abandono') {
    return { tipo, titulo: 'Te lesionaste en el partido', texto: 'Podés seguir jugando con la lesión o abandonar.', situacion: { ...situacionDelPartido(sit.situacion, lado), lesion: sit.lesion },
      elecciones: {}, opciones: [{ clave: 'seguir', texto: 'Seguir jugando' }, { clave: 'abandonar', texto: 'Abandonar' }] };
  }
  const tendencias = tendenciasDelRival(sit);
  const manos = { usuario: manoDe(sit.propio), rival: manoDe(sit.rival) };
  const puntoEnCurso = golpesDelUsuario(sit.golpesDelPunto ?? [], sit.sacadorIndice === lado, manos);
  const base = { situacion: { ...situacionDelPartido(sit, lado), manos, tendenciasDelRival: tendencias, puntoEnCurso, ...(sit.posicion ? { posicion: sit.posicion, posicionRival: sit.posicionRival } : {}) }, consejoDelProfe: ajusteDelProfe(sit, tendencias) };
  if (tipo === 'saque') {
    return { tipo, titulo: 'Tu saque', texto: 'Elegí el saque y a dónde lo mandás.', ...base, elecciones: elecciones(SAQUES, null, sit.posicionRival), opciones: combinaciones(SAQUES) };
  }
  if (tipo === 'recepcion') {
    const saque = { tipo: sit.saque.tipo, nombre: SAQUES[sit.saque.tipo].nombre, zona: sit.saque.zona };
    return { tipo, titulo: 'Tu recepción', texto: 'Elegí cómo recibís y a dónde.', ...base, situacion: { ...base.situacion, saque }, elecciones: elecciones(RECEPCIONES, afinidadesDe('recepcion', sit), sit.posicionRival), opciones: combinaciones(RECEPCIONES, afinidadesDe('recepcion', sit)) };
  }
  const llega = { dificultad: redondear(sit.dificultad), zonaQueLlega: sit.zonaQueLlega };
  if (tipo === 'peloteo') {
    return {
      tipo, titulo: 'Tu golpe', texto: 'Elegí cómo seguís el punto y a dónde.',
      ...base, situacion: { ...base.situacion, ...llega, golpeNumero: sit.golpeNumero, pelotaCortada: sit.pelotaCortada },
      elecciones: elecciones(GOLPES_PELOTEO, afinidadesDe('peloteo', sit), sit.posicionRival, rangosDe('peloteo', sit)), opciones: combinaciones(GOLPES_PELOTEO, afinidadesDe('peloteo', sit)),
    };
  }
  return {
    tipo: 'tercera', titulo: 'Tercera bola', texto: 'Elegí cómo jugás la tercera bola y a dónde.',
    ...base, situacion: { ...base.situacion, ...llega },
    elecciones: elecciones(TERCERAS_BOLAS, afinidadesDe('tercera', sit), sit.posicionRival, rangosDe('tercera', sit)), opciones: combinaciones(TERCERAS_BOLAS, afinidadesDe('tercera', sit)),
  };
}

/** Traduce la clave que elige la interfaz a lo que entiende el motor. */
function traducirRespuesta(decision, clave) {
  if (clave === 'simular') return { simular: true };
  if (!decision.opciones.some((o) => o.clave === clave)) return null;
  if (decision.tipo === 'plan') return { plan: clave.split(':')[1] };
  if (decision.tipo === 'abandono') return { abandonar: clave === 'abandonar' };
  const [tipo, zona] = clave.split(':');
  return { tipo, zona };
}

// --- Un partido del usuario ---------------------------------------------------------------------------------------------

/**
 * Juega el partido del usuario con sus respuestas anotadas. Si falta una, tira PausaDelPartido (con los puntos que ya se jugaron
 * en `puntos`). Cuáles golpes decide el usuario lo dice su `intervencion` (ver `PARTIDO_EN_VIVO.intervenciones`); con `simular` las toma toda la IA.
 */
function jugarConRespuestas({ a, b, lado, azar, info, respuestas, puntos, consejo = null, intervencion = PARTIDO_EN_VIVO.intervencionPorDefecto, lecturaDeLaIA = 1 }) {
  const jugador = lado === 0 ? a : b;
  const nivel = PARTIDO_EN_VIVO.intervenciones[intervencion] ?? PARTIDO_EN_VIVO.intervenciones[PARTIDO_EN_VIVO.intervencionPorDefecto];
  const cursor = { n: 0, simular: false };

  /** La siguiente respuesta anotada, o corta el partido para pedirla. */
  const pedir = (tipo, sit, porIA) => {
    if (cursor.simular) return porIA();
    if (cursor.n >= PARTIDO_EN_VIVO.decisionesMaximas) return porIA();
    const n = cursor.n++;
    if (n >= respuestas.length) throw new PausaDelPartido(armarDecision(tipo, sit, lado, consejo));
    const r = respuestas[n];
    if (r.simular) { cursor.simular = true; return porIA(); }
    return r;
  };

  /** Si en este golpe le toca decidir al usuario según su nivel de intervención. Depende solo del partido, así la repetición pide lo mismo. */
  const pideDecidir = (fase, sit) => nivel.fases.includes(fase) && (!nivel.soloImportantes || esPuntoImportante(sit));

  const elegido = pedir('plan', null, () => ({ plan: 'equilibrado' }));
  const planId = elegido.plan && PLANES_TACTICOS[elegido.plan] ? elegido.plan : 'equilibrado';
  // Jugar el plan que le armó el profe le suma relación (en el sondeo el jugador es una copia: no cambia nada).
  if (consejo && elegido.plan === consejo.plan) cambiarRelacion(jugador, CONSEJOS.seguimiento.relacionSiSigueElPlan);
  if (!jugador.perfilTactico) jugador.perfilTactico = crearPerfilTactico(jugador, azar);
  const ia = crearDecisorIA(jugador, jugador.perfilTactico, planId, azar);
  const decisor = {
    tipo: 'usuario',
    cambiarPlan: ia.cambiarPlan,
    planActual: ia.planActual,
    elegirSaque: (sit) => (pideDecidir('saque', sit) ? pedir('saque', sit, () => ia.elegirSaque(sit)) : ia.elegirSaque(sit)),
    elegirRecepcion: (sit) => (pideDecidir('recepcion', sit) ? pedir('recepcion', sit, () => ia.elegirRecepcion(sit)) : ia.elegirRecepcion(sit)),
    elegirTercera: (sit) => (pideDecidir('tercera', sit) ? pedir('tercera', sit, () => ia.elegirTercera(sit)) : ia.elegirTercera(sit)),
    elegirPeloteo: (sit) => (pideDecidir('peloteo', sit) ? pedir('peloteo', sit, () => ia.elegirPeloteo(sit)) : ia.elegirPeloteo(sit)),
  };
  const decidirAbandono = (quien, lesion) => {
    if (quien !== jugador) return null;
    const r = pedir('abandono', { situacion: ultimaSituacion, lesion: { gravedad: lesion.gravedad, zona: lesion.zona } }, () => ({ abandonar: null }));
    return r.abandonar;
  };
  // La situación del último punto que se jugó, para mostrar el marcador al decidir si abandona.
  let ultimaSituacion = { setNumero: 1, marcador: [0, 0], setsGanados: [0, 0], puntoClave: false, sacadorIndice: 0 };

  const partido = jugarPartidoPorPasos({
    jugadorA: a, jugadorB: b, azar, mejorDe: info.mejorDe ?? 5, ajusteNervios: info.ajusteNervios, decidirAbandono, lecturaDeLaIA,
    ...(lado === 0 ? { decisorA: decisor, planA: planId } : { decisorB: decisor, planB: planId }),
  });
  let paso = partido.next();
  while (!paso.done) {
    if (paso.value.tipo === 'punto') {
      const v = paso.value;
      const golpes = golpesDelUsuario(v.golpes, v.sacador === lado, { usuario: manoDe(lado === 0 ? a : b), rival: manoDe(lado === 0 ? b : a) });
      puntos.push({ numero: puntos.length + 1, set: v.set, marcador: [v.marcador[lado], v.marcador[1 - lado]], ganoElUsuario: v.ganador === lado, sacaElUsuario: v.sacador === lado, ...cierreDelPunto(v.final, golpes), golpes });
      ultimaSituacion = { setNumero: v.set, marcador: v.marcador, setsGanados: v.setsGanados, puntoClave: v.puntoClave, sacadorIndice: v.sacador };
    }
    paso = partido.next();
  }
  return paso.value;
}

/** Avanza un partido en vivo sobre copias: o termina, o dice cuál es la próxima decisión. */
function sondear(registro) {
  const { captura } = registro;
  const [a, b] = structuredClone([captura.a, captura.b]);
  const azar = restaurarAzar(captura.azarEstado);
  const puntos = [];
  try {
    const resultado = jugarConRespuestas({ a, b, lado: captura.lado, azar, info: captura.info, respuestas: registro.respuestas, puntos, consejo: captura.consejo, intervencion: captura.intervencion, lecturaDeLaIA: captura.lecturaDeLaIA });
    return { fin: true, resultado, puntos };
  } catch (e) {
    if (e instanceof PausaDelPartido) return { fin: false, decision: e.decision, puntos };
    throw e;
  }
}

/** Lo que identifica cómo terminó un partido (para comprobar que la repetición da lo mismo). */
const huellaDelResultado = (r) => JSON.stringify([r.ganador, r.sets, r.abandono]);

/** Cómo salió un partido, visto desde el usuario. */
function resumenDelPartido(registro, resultado) {
  const lado = registro.captura.lado;
  return {
    numero: registro.numero, ronda: registro.captura.ronda, torneo: registro.captura.nombre, rival: registro.rival,
    sets: resultado.sets.map(([x, y]) => (lado === 0 ? [x, y] : [y, x])),
    ganoElUsuario: resultado.ganador === lado,
    abandono: resultado.abandono ? { elUsuario: resultado.abandono.lado === lado } : null,
  };
}

// --- La semana ----------------------------------------------------------------------------------------------------------

const BANCO_PUNTOS_PARA_PEDIR = () => PRESENCIA.automatico.puntosParaTimeOut;

/** ¿Hay que pedirle algo al entrenador en esta pausa del banco? Solo entre sets y cuando el alumno va muy abajo y le quedan time-outs. */
function pideAlBanco(paso, lado) {
  if (paso.tipo === 'entreSets') return true;
  if (paso.tipo !== 'punto' || !(paso.timeOutsQuedan > 0)) return false;
  return paso.marcador[1 - lado] - paso.marcador[lado] >= BANCO_PUNTOS_PARA_PEDIR();
}

function decisionDelBanco(paso, { alumno, rival, lado }) {
  const situacion = {
    alumno: { id: alumno.id, nombre: alumno.nombre, estres: Math.round(alumno.estado.estres), animo: Math.round(alumno.estado.animo) },
    rival: { id: rival.id, nombre: rival.nombre, estilo: rival.estilo },
    set: paso.tipo === 'punto' ? paso.set : paso.sets.length + 1,
    setsGanados: [paso.setsGanados[lado], paso.setsGanados[1 - lado]],
  };
  if (paso.tipo === 'punto') {
    situacion.marcador = [paso.marcador[lado], paso.marcador[1 - lado]];
    situacion.timeOutsQuedan = paso.timeOutsQuedan;
    return { tipo: 'timeOut', titulo: 'Pedir time-out', texto: `${alumno.nombre} va perdiendo. ¿Pedís time-out?`, situacion, elecciones: { planes: planes() },
      opciones: [NADA, ...planes().map((p) => ({ clave: `timeOut:${p.clave}`, texto: `Time-out: ${p.nombre}` }))] };
  }
  situacion.puntosDeLosSets = paso.sets.map(([x, y]) => (lado === 0 ? [x, y] : [y, x]));
  return { tipo: 'coucheo', titulo: 'Entre sets', texto: `Pausa entre sets. ¿Qué le decís a ${alumno.nombre}?`, situacion, elecciones: { planes: planes() },
    opciones: [NADA, { clave: 'coucheo:motivar', texto: 'Motivarlo' }, { clave: 'coucheo:calmar', texto: 'Calmarlo' }, ...planes().map((p) => ({ clave: `coucheo:indicacion:${p.clave}`, texto: `Indicación: ${p.nombre}` }))] };
}

/** La respuesta del banco como la entiende el motor (`undefined` = no hacer nada). */
function respuestaDelBanco(clave) {
  const [tipo, a, b] = clave.split(':');
  if (tipo === 'timeOut') return { timeOut: a };
  if (tipo === 'coucheo') return { coucheo: a === 'indicacion' ? { tipo: a, plan: b } : { tipo: a } };
  return undefined;
}

/** Cuánto lee el juego la IA rival según la dificultad de la sesión (1 = normal). */
export const lecturaDeLaIA = (sesion) => PARTIDO_EN_VIVO.dificultades[sesion.dificultad ?? PARTIDO_EN_VIVO.dificultadPorDefecto].lectura;

/**
 * El gancho `jugarPartidoDe` para los partidos del usuario que no se juegan en vivo: los juega el motor igual que siempre, pero con la IA rival
 * que lee el juego según la dificultad. Con lectura 1 (normal) y en los partidos sin el usuario devuelve `null`: los juega el motor, sin cambios.
 * @param {object} partida
 * @param {number} lectura el factor de la dificultad (ver `lecturaDeLaIA`)
 */
function jugarSinPausas(partida, lectura) {
  return (a, b, info) => {
    if (lectura === 1 || (a !== partida.usuario && b !== partida.usuario)) return null;
    return jugarPartido({ jugadorA: a, jugadorB: b, azar: partida.azar, mejorDe: info.mejorDe, ajusteNervios: info.ajusteNervios, decidirAbandono: info.decidirAbandono, lecturaDeLaIA: lectura });
  };
}

/**
 * Los ganchos que el motor llama durante la semana. Se arman nuevos en cada repetición.
 * @returns {object} lo que se suma a las decisiones de la semana
 */
function ganchos(sesion) {
  const ev = sesion.enVivo;
  const { partida } = sesion;
  const modo = sesion.partidosEnVivo;
  const lectura = lecturaDeLaIA(sesion);
  const sinPausas = jugarSinPausas(partida, lectura);
  const cuenta = { partidos: 0, banco: 0 };
  let evento = null;
  const esImportante = () => PARTIDO_EN_VIVO.importantes.includes(evento?.tipo);

  if (partida.etapa === 'entrenador') {
    return {
      decidirEnVivo(paso, contexto) {
        if (!pideAlBanco(paso, contexto.lado)) return undefined;
        const n = cuenta.banco++;
        if (n < ev.banco.length) return respuestaDelBanco(ev.banco[n]);
        throw new PausaDeLaSemana(decisionDelBanco(paso, contexto), {});
      },
    };
  }
  return {
    alAbrirEvento: (e) => { evento = e; },
    // El entrenamiento se resuelve antes de cualquier partido: se guarda la primera vez y, si al rehacer la semana saliera distinto, es un error.
    alEntrenar(resumen) {
      const nuevo = JSON.stringify(resumen);
      if (ev.entrenamiento && JSON.stringify(ev.entrenamiento) !== nuevo) throw new Error('El entrenamiento cambió al rehacer la semana');
      ev.entrenamiento = JSON.parse(nuevo);
    },
    jugarPartidoDe(a, b, info) {
      const usuario = partida.usuario;
      const lado = a === usuario ? 0 : b === usuario ? 1 : null;
      if (lado === null) return null;
      // Un partido que no se juega en vivo lo juega el motor, con la dificultad de la sesión.
      if (!(modo === 'todos' || (modo === 'importantes' && esImportante()))) return sinPausas(a, b, info);
      const indice = cuenta.partidos++;
      const rival = lado === 0 ? b : a;
      let registro = ev.partidos[indice];
      if (registro && !registro.terminado) {
        // Un partido a medias que se retoma (al cargar un guardado): sigue desde sus respuestas, no empieza de nuevo.
        const sondeo = sondear(registro);
        if (!sondeo.fin) throw new PausaDeLaSemana(sondeo.decision, { partido: indice, puntos: sondeo.puntos });
        registro.terminado = true;
        registro.huella = huellaDelResultado(sondeo.resultado);
        registro.puntosSinMostrar = sondeo.puntos.slice(registro.mostrados);
      }
      if (registro?.terminado) {
        // Repetición: el partido ya está decidido entero, sale idéntico a lo que se vio.
        const resultado = jugarConRespuestas({ a, b, lado, azar: partida.azar, info, respuestas: registro.respuestas, puntos: [], consejo: registro.captura.consejo, intervencion: registro.captura.intervencion, lecturaDeLaIA: registro.captura.lecturaDeLaIA });
        // Lo que se jugó tiene que ser exactamente lo que se vio al decidir (si no, la repetición no es determinista: es un error del motor).
        if (huellaDelResultado(resultado) !== registro.huella) throw new Error('El partido en vivo repetido no coincide con el que se jugó al decidir');
        registro.resultado = resumenDelPartido(registro, resultado);
        return resultado;
      }
      registro = {
        numero: indice + 1, mostrados: 0, respuestas: [], terminado: false, rival: { id: rival.id, nombre: rival.nombre, estilo: rival.estilo, mano: manoDe(rival), nivel: Math.round(rival.elo ?? 0) },
        captura: { a: structuredClone(a), b: structuredClone(b), lado, intervencion: sesion.intervencion ?? PARTIDO_EN_VIVO.intervencionPorDefecto, lecturaDeLaIA: lectura, azarEstado: partida.azar.obtenerEstado(), consejo: consejoDePartido(partida, usuario, rival), info: { mejorDe: info.mejorDe, ajusteNervios: info.ajusteNervios }, ronda: info.ronda, nombre: info.nombre ?? (evento ? TIPOS_EVENTO[evento.tipo]?.nombre ?? null : null) },
      };
      ev.partidos[indice] = registro;
      const sondeo = sondear(registro);
      if (sondeo.fin) throw new Error('Un partido en vivo no puede terminar sin una sola decisión');
      throw new PausaDeLaSemana(sondeo.decision, { partido: indice, puntos: sondeo.puntos });
    },
  };
}

/** El freno uniforme (ver api/frenos.js) de lo que hay que decidir ahora. */
function frenoDePausa(sesion, decision, ubicacion) {
  const ev = sesion.enVivo;
  ev.numero += 1;
  sesion.numeroEnVivo = ev.numero;
  const registro = ubicacion.partido !== undefined ? ev.partidos[ubicacion.partido] : null;
  const datos = {
    decision: { tipo: decision.tipo, situacion: decision.situacion, elecciones: decision.elecciones, consejoDelProfe: decision.consejoDelProfe ?? null },
    partidosAnteriores: ev.partidos.filter((p) => p.terminado && p.resultado).map((p) => p.resultado),
    // Lo que pasó en su entrenamiento de esta semana (ya resuelto antes del primer partido; mismos `id` en todos los frenos de la semana).
    entrenamientoDeLaSemana: vistaDeUnEntrenamiento(ev.entrenamiento ?? null),
  };
  if (registro) {
    datos.partido = {
      numero: ev.partidos.indexOf(registro) + 1, ronda: registro.captura.ronda, torneo: registro.captura.nombre, rival: registro.rival,
      mejorDe: registro.captura.info.mejorDe ?? 5, ultimosPuntos: ubicacion.puntos.slice(-PARTIDO_EN_VIVO.ultimosPuntos).map(puntoSinGolpes),
      // Los puntos que se jugaron desde el último freno, con sus golpes; cada punto se entrega una sola vez.
      puntosNuevos: ubicacion.puntos.slice(registro.mostrados).map((p) => puntoPublico(registro.numero, p)),
    };
    registro.mostrados = ubicacion.puntos.length;
  }
  const opciones = registro ? [...decision.opciones, SIMULAR] : decision.opciones;
  return {
    publico: { id: `enVivo${ev.numero}`, tipo: 'partidoEnVivo', titulo: decision.titulo, texto: decision.texto, datos, opciones, porDefecto: registro ? SIMULAR.clave : NADA.clave },
    motor: { enVivo: true, decision, ubicacion },
    etapa: ev.etapa,
    pideDecidir: true,
  };
}

/**
 * Juega (o sigue jugando) la semana. Se llama desde `continuar` y desde cada respuesta de un partido en vivo.
 * @returns {{ resultado: object, partidosJugados: Array, etapa: string }|{ freno: object }} el resultado de `jugarSemana` (con los partidos en vivo que se jugaron) o el freno de lo que hay que decidir
 */
function correr(sesion) {
  const ev = sesion.enVivo;
  try {
    // Las decisiones se copian en cada repetición: el motor puede dejar guardado algo de ellas en la partida.
    const resultado = jugarSemana(sesion.partida, { ...structuredClone(ev.decisiones), ...ganchos(sesion) });
    const partidosJugados = ev.partidos.filter((p) => p.terminado && p.resultado).map((p) => p.resultado);
    const etapa = ev.etapa;
    sesion.enVivo = null;
    return { resultado, partidosJugados, etapa };
  } catch (e) {
    if (!(e instanceof PausaDeLaSemana)) {
      sesion.partida = desempaquetar(ev.foto);
      sesion.enVivo = null;
      throw e;
    }
    // La partida vuelve a como estaba antes de la semana: lo que se jugó hasta acá se rehace con las respuestas.
    sesion.partida = desempaquetar(ev.foto);
    return { freno: frenoDePausa(sesion, e.decision, e.ubicacion) };
  }
}

/**
 * Pasa la semana. Sin partidos en vivo es `jugarSemana` de corrido.
 * @param {object} sesion { partida, partidosEnVivo, ... }
 * @param {object} decisiones las decisiones de la semana
 */
export function pasarSemana(sesion, decisiones) {
  if (sesion.partidosEnVivo === 'ninguno') {
    const { partida } = sesion;
    const lectura = lecturaDeLaIA(sesion);
    // Con la dificultad en normal (y siempre en la etapa de entrenador) la semana pasa sin ganchos, igual que siempre.
    const conDificultad = lectura !== 1 && partida.etapa !== 'entrenador' ? { ...decisiones, jugarPartidoDe: jugarSinPausas(partida, lectura) } : decisiones;
    return { resultado: jugarSemana(partida, conDificultad), partidosJugados: [], etapa: partida.etapa };
  }
  sesion.enVivo = { foto: empaquetar(sesion.partida), decisiones, partidos: [], banco: [], numero: sesion.numeroEnVivo ?? 0, etapa: sesion.partida.etapa };
  return correr(sesion);
}

/**
 * Contesta lo que se pidió en el freno de partido en vivo.
 * @returns {{ ok: false, motivo: string }|{ ok: true, resultado?: object, freno?: object, partidosJugados?: Array }}
 */
export function responderEnVivo(sesion, clave) {
  const ev = sesion.enVivo;
  const f = sesion.frenos[0];
  if (!ev || !f?.motor?.enVivo) return { ok: false, motivo: 'No hay un partido en vivo esperando' };
  const { decision, ubicacion } = f.motor;
  if (!f.publico.opciones.some((o) => o.clave === clave)) return { ok: false, motivo: `La opción "${clave}" no existe. Las que hay: ${f.publico.opciones.map((o) => o.clave).join(', ')}` };

  if (ubicacion.partido === undefined) {
    ev.banco.push(clave);
    return { ok: true, ...correr(sesion) };
  }
  const registro = ev.partidos[ubicacion.partido];
  registro.respuestas.push(traducirRespuesta(decision, clave));
  const sondeo = sondear(registro);
  if (!sondeo.fin) return { ok: true, freno: frenoDePausa(sesion, sondeo.decision, { partido: ubicacion.partido, puntos: sondeo.puntos }) };
  registro.terminado = true;
  registro.huella = huellaDelResultado(sondeo.resultado);
  registro.puntosSinMostrar = sondeo.puntos.slice(registro.mostrados);
  const siguiente = correr(sesion);
  // El partido que acaba de cerrarse: su resumen y los puntos que quedaron sin mostrar (desde el último freno hasta el final).
  const partidoTerminado = registro.resultado && { ...registro.resultado, puntosNuevos: registro.puntosSinMostrar.map((p) => puntoPublico(registro.numero, p)) };
  return { ok: true, ...siguiente, ...(partidoTerminado ? { partidoTerminado } : {}) };
}

/**
 * Lo que hay que guardar de la sesión además de la partida (v0.60.1): las decisiones de la semana que todavía no se jugó y, con un
 * partido en vivo a medias, todo lo necesario para retomarlo. La foto de la partida no se guarda: la partida que se guarda ya está
 * como antes de la semana y se vuelve a empaquetar al cargar.
 * @returns {object} JSON puro, independiente de la sesión
 */
export function bloqueDeSesion(sesion) {
  const bloque = { etapa: sesion.partida.etapa, decisiones: sesion.decisiones };
  const ev = sesion.enVivo;
  if (ev) {
    bloque.partidosEnVivo = sesion.partidosEnVivo;
    bloque.intervencion = sesion.intervencion;
    bloque.dificultad = sesion.dificultad;
    bloque.enVivo = { decisiones: ev.decisiones, partidos: ev.partidos, banco: ev.banco, numero: ev.numero, etapa: ev.etapa };
  }
  return JSON.parse(JSON.stringify(bloque));
}

/**
 * Retoma un partido en vivo guardado: arma la sesión del partido con lo guardado y repite la semana hasta la misma decisión.
 * Los puntos ya jugados se vuelven a entregar en `puntosNuevos` (la interfaz recién abierta no los tiene).
 * @param {object} sesion con la partida ya cargada (como estaba antes de la semana)
 * @returns {object} lo mismo que `pasarSemana`: el freno de la decisión pendiente (o, si el partido ya no pide nada, el resultado de la semana)
 */
export function retomarPartidoEnVivo(sesion, bloque) {
  const g = bloque.enVivo;
  if (g.etapa !== sesion.partida.etapa) throw new Error('El partido guardado es de otra etapa de la vida');
  sesion.partidosEnVivo = bloque.partidosEnVivo ?? sesion.partidosEnVivo;
  sesion.intervencion = bloque.intervencion ?? sesion.intervencion;
  sesion.dificultad = bloque.dificultad ?? sesion.dificultad;
  sesion.enVivo = { foto: empaquetar(sesion.partida), decisiones: g.decisiones, partidos: g.partidos, banco: g.banco, numero: g.numero, etapa: g.etapa };
  for (const registro of sesion.enVivo.partidos) if (registro) registro.mostrados = 0;
  sesion.numeroEnVivo = g.numero;
  return correr(sesion);
}

/** La semana que se está jugando, para que `juego.js` sepa si hay un partido a medias. */
export const hayPartidoEnVivo = (sesion) => Boolean(sesion.enVivo);
