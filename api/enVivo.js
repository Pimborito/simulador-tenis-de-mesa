// Los partidos en vivo (v0.49): el usuario juega punto a punto los partidos importantes de su semana (jugador: plan, saque,
// recepción, tercera bola y abandono por lesión; entrenador: time-out y coucheo desde el banco).
//
// El motor juega la semana de corrido y no se puede detener a la mitad (no hay Workers que esperen ni memoria compartida en
// GitHub Pages). Así que la semana se juega por repetición determinista:
//
//   1. Antes de jugar se guarda una foto de la partida (`empaquetar`).
//   2. Se juega la semana. Al llegar a un partido en vivo, o a una pausa del banco, se corta con una `PausaDeLaSemana`.
//   3. La partida vuelve a la foto y la interfaz recibe un freno `partidoEnVivo` con lo que hay que decidir.
//   4. Cada respuesta se anota. Los partidos del jugador (singles y, con `doblesEnVivo`, dobles y mixto) se avanzan sobre copias de los que juegan y del azar ("sondeo":
//      milisegundos, la semana no se toca); las pausas del banco, rehaciendo la semana.
//   5. Cuando el partido está decidido entero, se rehace la semana desde la foto con las respuestas anotadas: sale idéntico
//      a lo que se vio y la semana sigue hasta el próximo partido en vivo o hasta el final.
//
// Sin decidir nada (`simular`), el partido sigue de corrido con la IA. Con el modo `ninguno` (ver `ajustes`) nada de esto corre.

import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { jugarPartido, jugarPartidoDobles, jugarPartidoPorPasos, jugarPartidoDoblesPorPasos } from '../engine/partido/partido.js';
import { esPuntoImportante } from '../engine/partido/presion.js';
import { momentoDe, crearMomentosVistos } from '../engine/partido/momentos.js';
import { manoDe } from '../engine/partido/mesa.js';
import { crearDecisorIA, crearPerfilTactico } from '../engine/partido/ia.js';
import { partidosJuntos } from '../engine/dobles.js';
import { restaurarAzar } from '../engine/azar.js';
import { empaquetar, desempaquetar } from '../guardado/formato.js';
import { PLANES_TACTICOS } from '../data/golpes.js';
import { explicarPlan } from '../engine/entrenador/ajusteDelPlan.js';
import { PRESENCIA } from '../data/entrenador.js';
import { TIPOS_EVENTO } from '../data/calendario.js';
import { PARTIDO_EN_VIVO } from '../data/partidoEnVivo.js';
import { PESO_DEL_CONSEJO_MIRANDO } from '../data/intenciones.js';
import { comoSeVeUnJugador } from './vistas/jugadorVisto.js';
import { delClub } from './vistas/clubes.js';
import { CONSEJOS } from '../data/consejos.js';
import { consejoDePartido, consejoDeDobles } from '../engine/carrera/consejos.js';
import { cambiarRelacion } from '../engine/carrera/profe.js';
import { vistaDeUnEntrenamiento } from './vistas/jugador.js';
import { planVisto } from './vistas/planTactico.js';
import { vistaDeLaSerie, resumenDeLaSerie, textoDeLaSerie } from './serieEnVivo.js';
import { armarDecision, golpesParaElegir, ajusteDelProfe, consejoDelSet, traducirRespuesta, puntoDesde, puntoPublico, puntoSinGolpes, planes, minutoVisto } from './decisionesEnVivo.js';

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

// --- Un partido del usuario ---------------------------------------------------------------------------------------------

/** Dónde está el usuario en un partido: `{ lado, puesto }` (el puesto, dentro de su pareja) o `null` si no juega. */
function lugarDelUsuario(lados, usuario) {
  const lado = lados.findIndex((l) => l.includes(usuario));
  return lado < 0 ? null : { lado, puesto: lados[lado].indexOf(usuario) };
}

/**
 * Juega el partido del usuario con sus respuestas anotadas. `lados`: los jugadores de cada lado (uno en singles, dos en dobles); `puesto`: el lugar del usuario en el suyo. Si falta una, tira PausaDelPartido (con los puntos que ya se jugaron
 * en `puntos`). Cuáles golpes decide el usuario lo dice su `intervencion` y con cuánto detalle, su `detalle` (ver `PARTIDO_EN_VIVO`); con `simular` las toma toda la IA.
 * `pedidos`: los números de los puntos que pidió jugar mientras miraba.
 */
function jugarConRespuestas({ lados, lado, puesto = 0, azar, info, respuestas, puntos, pedidos = [], consejo = null, intervencion = PARTIDO_EN_VIVO.intervencionPorDefecto, detalle = PARTIDO_EN_VIVO.detallePorDefecto, lecturaDeLaIA = 1 }) {
  const jugador = lados[lado][puesto];
  const dobles = lados[lado].length === 2;
  const mira = { lado, usuario: jugador, companero: dobles ? lados[lado][1 - puesto] : null };
  const nivel = PARTIDO_EN_VIVO.intervenciones[intervencion] ?? PARTIDO_EN_VIVO.intervenciones[PARTIDO_EN_VIVO.intervencionPorDefecto];
  const cursor = { n: 0, simular: false };

  /** La siguiente respuesta anotada, o corta el partido para pedirla. */
  const pedir = (tipo, sit, porIA) => {
    if (cursor.simular) return porIA();
    if (cursor.n >= PARTIDO_EN_VIVO.decisionesMaximas) return porIA();
    const n = cursor.n++;
    if (n >= respuestas.length) throw new PausaDelPartido(armarDecision(tipo, sit, mira, { consejo, detalle }));
    const r = respuestas[n];
    if (r.simular) { cursor.simular = true; return porIA(); }
    return r;
  };

  const mejorDe = info.mejorDe ?? 5;
  let entro = false; // con `ofreceEntrar`, si ya entró a jugar
  const ofrecidos = crearMomentosVistos();
  /** En un momento que define se le pregunta una vez si entra; adentro, sigue hasta el final. */
  const yaEntro = (sit) => {
    const momento = entro ? null : momentoDe(sit, lado, mejorDe);
    if (ofrecidos(momento, sit.setNumero)) entro = Boolean(pedir('entrar', { situacion: sit, momento }, () => ({ entrar: false })).entrar);
    return entro;
  };

  /**
   * Si en este golpe le toca decidir al usuario. Depende solo del partido y de lo que ya contestó, así la repetición pide lo mismo. La pregunta de entrar se
   * hace antes de mirar los puntos pedidos: su respuesta ya está anotada en ese lugar.
   */
  const pideDecidir = (fase, sit) => {
    const adentro = !nivel.ofreceEntrar || yaEntro(sit);
    if (pedidos.includes(puntos.length + 1)) return true;
    return adentro && nivel.fases.includes(fase) && (!nivel.soloImportantes || esPuntoImportante(sit));
  };

  // Si no lo elige (simula el partido entero), sale con su plan de base (engine/carrera/planTactico.js) o equilibrado.
  const elegido = pedir('plan', null, () => ({ plan: info.plan }));
  const planId = PLANES_TACTICOS[elegido.plan] ? elegido.plan : 'equilibrado';
  // Jugar el plan que le armó el profe le suma relación (en el sondeo el jugador es una copia: no cambia nada).
  if (consejo && !cursor.simular && elegido.plan === consejo.plan) cambiarRelacion(jugador, CONSEJOS.seguimiento.relacionSiSigueElPlan);
  if (!jugador.perfilTactico) jugador.perfilTactico = crearPerfilTactico(jugador, azar);
  const ia = crearDecisorIA(jugador, jugador.perfilTactico, planId, azar);
  // En el detalle simple el usuario dice la intención y su jugador elige el golpe, con lo que le aconsejó el profe: el saque y la tercera del plan y, desde
  // que se lo dice entre sets, la recepción contra el saque que más repite el rival.
  let ajuste = null;
  let delSet = null; // mirando, lo último que le corrigió el profe al terminar un set (su jugador le hace caso)
  const conElDelSet = (fase, sit) => (fase === 'recepcion' && sit.saque.tipo === delSet?.saque ? { ...sit, golpeAconsejado: delSet.recepcion.clave, pesoDelConsejo: PESO_DEL_CONSEJO_MIRANDO } : sit);
  const golpeAconsejado = (fase, sit) => {
    ajuste = ajusteDelProfe(fase, sit, mira) ?? ajuste;
    return fase === 'recepcion' ? (sit.saque.tipo === ajuste?.saque ? ajuste.recepcion.clave : null) : consejo?.[fase] ?? null;
  };
  /** Un golpe del usuario: lo decide él, lo elige su jugador con la intención que pidió o, si no le toca decidir, lo elige la IA. */
  const golpe = (fase, elegir) => (sit) => {
    if (!pideDecidir(fase, sit)) return elegir(conElDelSet(fase, sit));
    const aconsejado = golpeAconsejado(fase, sit);
    const r = pedir(fase, sit, () => elegir(sit));
    if (r.intencion) return elegir({ ...sit, intencion: r.intencion, golpeAconsejado: aconsejado });
    // Un partido guardado a medias por una versión anterior puede traer un golpe que ya no se ofrece: no se puede retomar.
    if (!golpesParaElegir(fase, sit)[r.tipo]) throw new Error('es de una versión anterior del juego y las reglas del partido cambiaron');
    return r;
  };
  const decisor = {
    tipo: 'usuario',
    cambiarPlan: ia.cambiarPlan,
    planActual: ia.planActual,
    elegirSaque: golpe('saque', ia.elegirSaque),
    elegirRecepcion: golpe('recepcion', ia.elegirRecepcion),
    elegirTercera: golpe('tercera', ia.elegirTercera),
    elegirPeloteo: golpe('peloteo', ia.elegirPeloteo),
  };
  const decidirAbandono = (quien, lesion) => {
    if (quien !== jugador) return null;
    const r = pedir('abandono', { situacion: ultimaSituacion, lesion: { gravedad: lesion.gravedad, zona: lesion.zona } }, () => ({ abandonar: null }));
    return r.abandonar;
  };
  /** El profe pidió minuto (engine/partido/minuto.js): el usuario le hace caso con el plan o sigue igual. El del rival no se decide. */
  const decidirElMinuto = (minuto) => (minuto.lado === lado ? pedir('minuto', { situacion: ultimaSituacion, minuto: puntos.at(-1).minuto }, () => undefined) : undefined);
  // La situación del último punto que se jugó, para mostrar el marcador al decidir si abandona.
  let ultimaSituacion = { setNumero: 1, marcador: [0, 0], setsGanados: [0, 0], puntoClave: false, sacadorIndice: 0 };

  // En dobles el compañero juega con su IA y el plan que eligió el usuario para la pareja.
  const opciones = { azar, mejorDe, ajusteNervios: info.ajusteNervios, decidirAbandono, lecturaDeLaIA, bancos: info.bancos ?? null, decidirElMinuto, [lado === 0 ? 'planA' : 'planB']: planId };
  const partido = dobles
    ? jugarPartidoDoblesPorPasos({ ...opciones, parejaA: lados[0], parejaB: lados[1], [lado === 0 ? 'decisoresA' : 'decisoresB']: puesto === 0 ? [decisor] : [null, decisor] })
    : jugarPartidoPorPasos({ ...opciones, jugadorA: lados[0][0], jugadorB: lados[1][0], [lado === 0 ? 'decisorA' : 'decisorB']: decisor });
  const marcados = crearMomentosVistos();
  let paso = partido.next();
  while (!paso.done) {
    if (paso.value.tipo === 'punto') {
      const v = paso.value;
      // El punto con el que empieza un momento queda marcado: la pantalla frena ahí cuando saltea.
      const momento = momentoDe({ marcador: v.marcador.map((n, i) => n - Number(i === v.ganador)), setsGanados: v.setsGanados }, lado, mejorDe);
      const consejoAlCerrar = nivel.seMira ? consejoDelSet(v, mira, Math.ceil(mejorDe / 2)) : null;
      if (consejoAlCerrar?.saque) delSet = consejoAlCerrar; // un "seguí igual" no borra lo que le había corregido
      puntos.push({ ...puntoDesde(mira, v, puntos.length + 1), ...(marcados(momento, v.set) ? { momento } : {}), ...(consejoAlCerrar ? { consejoDelSet: consejoAlCerrar } : {}) });
      ultimaSituacion = { setNumero: v.set, marcador: v.marcador, setsGanados: v.setsGanados, puntoClave: v.puntoClave, sacadorIndice: v.sacador, enJuego: v.enJuego };
    } else if (paso.value.tipo === 'minuto') puntos.at(-1).minuto = minutoVisto(paso.value, lado);
    paso = partido.next();
  }
  // Mirando, el partido no se cierra hasta que se termina de ver (todavía puede pedir un punto).
  if (nivel.seMira) pedir('mirar', { situacion: ultimaSituacion }, () => ({}));
  return { ...paso.value, planDelUsuario: planId };
}

/** Avanza un partido en vivo sobre copias: o termina, o dice cuál es la próxima decisión. */
function sondear(registro) {
  const { captura } = registro;
  const { mejorDe, nervios, plan, bancos } = captura.info;
  const lados = structuredClone(captura.lados);
  const azar = restaurarAzar(captura.azarEstado);
  const puntos = [];
  try {
    const resultado = jugarConRespuestas({ lados, lado: captura.lado, puesto: captura.puesto, azar, info: { mejorDe, plan, bancos, ajusteNervios: (j) => nervios[j.id] ?? 0 }, respuestas: registro.respuestas, puntos, pedidos: registro.pedidos, consejo: captura.consejo, intervencion: captura.intervencion, detalle: captura.detalle, lecturaDeLaIA: captura.lecturaDeLaIA });
    return { fin: true, resultado, puntos };
  } catch (e) {
    if (e instanceof PausaDelPartido) return { fin: false, decision: e.decision, puntos };
    throw e;
  }
}

/**
 * Los nervios de más de cada uno en este partido (`ajusteNervios` de engine/partido/partido.js), como números: la captura se guarda en el archivo y una
 * función se perdería.
 */
const nerviosDe = (lados, info) => Object.fromEntries(lados.flat().map((j) => [j.id, info.ajusteNervios?.(j) ?? 0]));

/** Lo que identifica cómo terminó un partido (para comprobar que la repetición da lo mismo). */
const huellaDelResultado = (r) => JSON.stringify([r.ganador, r.sets, r.abandono]);

/** Lo que se muestra de un jugador de su partido. */
const datosDelJugador = (partida, j) => ({
  id: j.id, nombre: j.nombre, sexo: j.sexo, edad: j.edad, nivel: Math.round(j.elo ?? 0),
  ...comoSeVeUnJugador(partida, j), ...delClub(partida, j.clubId), // para dibujarlo
});

/**
 * Contra quién juega el usuario (y con quién). En dobles y mixto, `rival` resume a los dos (su `nivel` es el promedio y no tiene `id`, `estilo` ni `mano`)
 * y el detalle está en `rivales` y `companero`. Cada jugador trae lo que hace falta para dibujarlo.
 */
function quienesJuegan(partida, lados, { lado, puesto }, modalidad) {
  const rivales = lados[1 - lado].map((j) => datosDelJugador(partida, j));
  if (modalidad === 'singles') return { modalidad, rival: rivales[0] };
  const companero = lados[lado][1 - puesto];
  return {
    modalidad, rivales, companero: { ...datosDelJugador(partida, companero), partidosJuntos: partidosJuntos(lados[lado][puesto], companero) },
    rival: { id: null, nombre: rivales.map((r) => r.nombre).join(' y '), sexo: null, edad: null, aspecto: null, estilo: null, mano: null, club: null, clubId: null, identidadDelClub: null, nivel: Math.round((rivales[0].nivel + rivales[1].nivel) / 2) },
  };
}

/** La serie de equipos de un partido, vista desde el usuario (null si no es de una serie). */
const serieDelPartido = (partida, info, lados, lado, usuario) => (info.serie ? vistaDeLaSerie(info.serie, lados, { lado, usuario, escudoDe: (clubId) => escudoDelEquipo(partida, clubId) }) : null);

/** Con qué se dibuja el escudo de un equipo de una serie (en `null` si es una selección o una afiliada). */
function escudoDelEquipo(partida, id) {
  const { clubId, identidadDelClub } = delClub(partida, id);
  return { clubId, identidadDelClub };
}

/** Cómo salió un partido, visto desde el usuario. */
function resumenDelPartido(registro, resultado) {
  const { lado, puesto, lados, ronda, nombre } = registro.captura;
  return {
    numero: registro.numero, ronda, torneo: nombre, ...registro.quienes,
    sets: resultado.sets.map(([x, y]) => (lado === 0 ? [x, y] : [y, x])),
    ganoElUsuario: resultado.ganador === lado,
    abandono: resultado.abandono ? { elUsuario: resultado.abandono.jugadorId === lados[lado][puesto].id } : null,
    serie: null, // si es de una serie de equipos, cómo va o cómo terminó: se completa al cortar o cerrar la semana (ver `correr`)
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
  const elecciones = { planes: planes().map((p) => ({ ...p, ...explicarPlan(p.clave, alumno, rival) })) };
  const situacion = {
    alumno: { id: alumno.id, nombre: alumno.nombre, estres: Math.round(alumno.estado.estres), animo: Math.round(alumno.estado.animo) },
    rival: { id: rival.id, nombre: rival.nombre, estilo: rival.estilo },
    set: paso.tipo === 'punto' ? paso.set : paso.sets.length + 1,
    setsGanados: [paso.setsGanados[lado], paso.setsGanados[1 - lado]],
  };
  if (paso.tipo === 'punto') {
    situacion.marcador = [paso.marcador[lado], paso.marcador[1 - lado]];
    situacion.timeOutsQuedan = paso.timeOutsQuedan;
    return { tipo: 'timeOut', titulo: 'Pedir time-out', texto: `${alumno.nombre} va perdiendo. ¿Pedís time-out?`, situacion, elecciones,
      opciones: [NADA, ...planes().map((p) => ({ clave: `timeOut:${p.clave}`, texto: `Time-out: ${p.nombre}` }))] };
  }
  situacion.puntosDeLosSets = paso.sets.map(([x, y]) => (lado === 0 ? [x, y] : [y, x]));
  return { tipo: 'coucheo', titulo: 'Entre sets', texto: `Pausa entre sets. ¿Qué le decís a ${alumno.nombre}?`, situacion, elecciones,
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

/** Cuánto interviene el usuario y con cuánto detalle en un partido de ese evento (`null`: ninguno del calendario): lo suyo de ese tipo de partido o lo general. */
function ajustesDelPartido(sesion, evento) {
  const tipos = PARTIDO_EN_VIVO.tiposDePartido;
  const tipo = Object.keys(tipos).find((clave) => tipos[clave].eventos.includes(evento?.tipo)) ?? 'otros';
  const propios = sesion.porTipoDePartido[tipo];
  return { tipoDePartido: tipo, intervencion: propios?.intervencion ?? sesion.intervencion, detalle: propios?.detalle ?? sesion.detalle };
}

/**
 * El gancho `jugarPartidoDe` para los partidos del usuario que no se juegan en vivo: los juega el motor igual que siempre, pero con la IA rival
 * que lee el juego según la dificultad. Con lectura 1 (normal) y en los partidos sin el usuario devuelve `null`: los juega el motor, sin cambios.
 * @param {object} partida
 * @param {number} lectura el factor de la dificultad (ver `lecturaDeLaIA`)
 */
function jugarSinPausas(partida, lectura) {
  return (a, b, info) => {
    const lados = [a, b].flat();
    if (lectura === 1 || !lados.includes(partida.usuario)) return null;
    const opciones = { azar: partida.azar, mejorDe: info.mejorDe, ajusteNervios: info.ajusteNervios, decidirAbandono: info.decidirAbandono, bancos: info.bancos ?? null, lecturaDeLaIA: lectura, ...(info.plan ? { [lados.indexOf(partida.usuario) < lados.length / 2 ? 'planA' : 'planB']: info.plan } : {}) };
    return lados.length === 4 ? jugarPartidoDobles({ ...opciones, parejaA: a, parejaB: b }) : jugarPartido({ ...opciones, jugadorA: a, jugadorB: b });
  };
}

/**
 * Los ganchos que el motor llama durante la semana. Se arman nuevos en cada repetición.
 * @returns {object} lo que se suma a las decisiones de la semana, y `series`: Map de cada partido en vivo ya jugado de una serie de equipos a esa serie
 */
function ganchos(sesion) {
  const ev = sesion.enVivo;
  const { partida } = sesion;
  const modo = sesion.partidosEnVivo;
  const lectura = lecturaDeLaIA(sesion);
  const sinPausas = jugarSinPausas(partida, lectura);
  const cuenta = { partidos: 0, banco: 0 };
  const series = new Map(); // las series de equipos de los partidos ya jugados, para contar cómo van o cómo terminaron
  let evento = null;
  const esImportante = () => PARTIDO_EN_VIVO.importantes.includes(evento?.tipo);

  if (partida.etapa === 'entrenador') {
    return {
      series,
      decidirEnVivo(paso, contexto) {
        if (!pideAlBanco(paso, contexto.lado)) return undefined;
        const n = cuenta.banco++;
        if (n < ev.banco.length) return respuestaDelBanco(ev.banco[n]);
        throw new PausaDeLaSemana(decisionDelBanco(paso, contexto), {});
      },
    };
  }
  return {
    series,
    alAbrirEvento: (e) => { evento = e; },
    // El entrenamiento se resuelve antes de cualquier partido: se guarda la primera vez y, si al rehacer la semana saliera distinto, es un error.
    alEntrenar(resumen) {
      const nuevo = JSON.stringify(resumen);
      if (ev.entrenamiento && JSON.stringify(ev.entrenamiento) !== nuevo) throw new Error('El entrenamiento cambió al rehacer la semana');
      ev.entrenamiento = JSON.parse(nuevo);
    },
    jugarPartidoDe(a, b, info) {
      const { usuario } = partida;
      const modalidad = info.modalidad ?? 'singles';
      const lados = [a, b].map((l) => [l].flat());
      const lugar = lugarDelUsuario(lados, usuario);
      if (!lugar) return null;
      // Un partido que no se juega en vivo lo juega el motor, con la dificultad de la sesión.
      const enVivo = (modo === 'todos' || (modo === 'importantes' && esImportante())) && (modalidad === 'singles' || sesion.doblesEnVivo);
      if (!enVivo || PARTIDO_EN_VIVO.intervenciones[ajustesDelPartido(sesion, evento).intervencion].sinPantalla) return sinPausas(a, b, info);
      const indice = cuenta.partidos++;
      let registro = ev.partidos[indice];
      if (registro && !registro.terminado) {
        // Un partido a medias que se retoma (al cargar un guardado): sigue desde sus respuestas, no empieza de nuevo.
        registro.captura.info.nervios ??= nerviosDe(lados, info); // los guardados de antes de la v0.86.0 no los traen
        registro.serie ??= serieDelPartido(partida, info, lados, lugar.lado, usuario); // ni la serie los de antes de la v0.87.0
        const sondeo = sondear(registro);
        if (!sondeo.fin) throw new PausaDeLaSemana(sondeo.decision, { partido: indice, puntos: sondeo.puntos });
        registro.terminado = true;
        registro.huella = huellaDelResultado(sondeo.resultado);
        registro.puntosSinMostrar = sondeo.puntos.slice(registro.mostrados);
      }
      if (registro?.terminado) {
        // Repetición: el partido ya está decidido entero, sale idéntico a lo que se vio.
        const resultado = jugarConRespuestas({ lados, ...lugar, azar: partida.azar, info, respuestas: registro.respuestas, puntos: [], pedidos: registro.pedidos, consejo: registro.captura.consejo, intervencion: registro.captura.intervencion, detalle: registro.captura.detalle, lecturaDeLaIA: registro.captura.lecturaDeLaIA });
        // Lo que se jugó tiene que ser exactamente lo que se vio al decidir (si no, la repetición no es determinista: es un error del motor).
        if (huellaDelResultado(resultado) !== registro.huella) throw new Error('El partido en vivo repetido no coincide con el que se jugó al decidir');
        registro.resultado = resumenDelPartido(registro, resultado);
        if (info.serie) series.set(registro, { serie: info.serie, usuario });
        return resultado;
      }
      const [rival] = lados[1 - lugar.lado];
      const consejo = modalidad === 'singles' ? consejoDePartido(partida, usuario, rival) : consejoDeDobles(partida, usuario, lados[lugar.lado][1 - lugar.puesto], lados[1 - lugar.lado]);
      registro = {
        numero: indice + 1, mostrados: 0, respuestas: [], terminado: false, quienes: quienesJuegan(partida, lados, lugar, modalidad), serie: serieDelPartido(partida, info, lados, lugar.lado, usuario),
        captura: {
          lados: structuredClone(lados), ...lugar, ...ajustesDelPartido(sesion, evento), lecturaDeLaIA: lectura, azarEstado: partida.azar.obtenerEstado(), consejo,
          info: { mejorDe: info.mejorDe, plan: info.plan, bancos: info.bancos, nervios: nerviosDe(lados, info) }, ronda: info.ronda, nombre: info.nombre ?? (evento ? TIPOS_EVENTO[evento.tipo]?.nombre ?? null : null),
        },
      };
      ev.partidos[indice] = registro;
      const sondeo = sondear(registro);
      if (sondeo.fin) throw new Error('Un partido en vivo no puede terminar sin una sola decisión');
      throw new PausaDeLaSemana(sondeo.decision, { partido: indice, puntos: sondeo.puntos });
    },
  };
}

/**
 * Mirando, los puntos que puede pedir para jugar: desde el siguiente a lo que ya está decidido (lo que contestó y lo que ya pidió) hasta el último que se le
 * entregó, `{ desde, hasta }`, o `null`.
 */
function puntosQueSePuedenPedir({ captura, fijo = 0, pedidos = [], mostrados }) {
  const desde = Math.max(fijo, pedidos.at(-1) ?? 0) + 1;
  return PARTIDO_EN_VIVO.intervenciones[captura.intervencion]?.seMira && mostrados >= desde ? { desde, hasta: mostrados } : null;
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
      numero: ev.partidos.indexOf(registro) + 1, ronda: registro.captura.ronda, torneo: registro.captura.nombre, ...registro.quienes,
      tipoDePartido: registro.captura.tipoDePartido, intervencion: registro.captura.intervencion, detalle: registro.captura.detalle, serie: registro.serie, planPropio: planVisto(registro.captura.info.plan), mejorDe: registro.captura.info.mejorDe ?? 5, ultimosPuntos: ubicacion.puntos.slice(-PARTIDO_EN_VIVO.ultimosPuntos).map(puntoSinGolpes),
      // Los puntos que se jugaron desde el último freno, con sus golpes; cada punto se entrega una sola vez.
      puntosNuevos: ubicacion.puntos.slice(registro.mostrados).map((p) => puntoPublico(registro.numero, p)),
    };
    registro.mostrados = ubicacion.puntos.length;
    datos.partido.jugarDesde = puntosQueSePuedenPedir(registro);
  }
  const opciones = registro ? [...decision.opciones, SIMULAR] : decision.opciones;
  const texto = decision.tipo === 'plan' && registro?.serie ? `${decision.texto} ${textoDeLaSerie(registro.serie)}` : decision.texto;
  return {
    publico: { id: `enVivo${ev.numero}`, tipo: 'partidoEnVivo', titulo: decision.titulo, texto, datos, opciones, porDefecto: registro ? SIMULAR.clave : NADA.clave },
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
  const { series, ...ganchosDelMotor } = ganchos(sesion);
  const contarLasSeries = () => { for (const [registro, { serie, usuario }] of series) registro.resultado.serie = resumenDeLaSerie(serie, { lado: registro.captura.lado, usuario }); };
  try {
    // Las decisiones se copian en cada repetición: el motor puede dejar guardado algo de ellas en la partida.
    const resultado = jugarSemana(sesion.partida, { ...structuredClone(ev.decisiones), ...ganchosDelMotor });
    contarLasSeries();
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
    contarLasSeries();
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
  if (clave.startsWith('jugar:')) return jugarDesde(sesion, ubicacion, Number(clave.slice('jugar:'.length)));
  if (!f.publico.opciones.some((o) => o.clave === clave)) return { ok: false, motivo: `La opción "${clave}" no existe. Las que hay: ${f.publico.opciones.map((o) => o.clave).join(', ')}` };

  if (ubicacion.partido === undefined) {
    ev.banco.push(clave);
    return { ok: true, ...correr(sesion) };
  }
  const registro = ev.partidos[ubicacion.partido];
  registro.respuestas.push(traducirRespuesta(decision, clave));
  registro.fijo = ubicacion.puntos.length;
  return seguirElPartido(sesion, ubicacion.partido);
}

/**
 * "El que viene lo juego yo": mientras mira, pide jugar el punto `numero`. La decisión pendiente queda sin contestar y el partido se rehace con ese punto en sus
 * manos: hasta ahí sale igual y lo que sigue puede cambiar.
 */
function jugarDesde(sesion, ubicacion, numero) {
  const registro = ubicacion.partido === undefined ? null : sesion.enVivo.partidos[ubicacion.partido];
  const rango = registro && puntosQueSePuedenPedir(registro);
  if (!rango || !Number.isInteger(numero) || numero < rango.desde || numero > rango.hasta) {
    return { ok: false, motivo: rango ? `Se puede jugar desde el punto ${rango.desde} hasta el ${rango.hasta}` : 'En esta decisión no se puede pedir un punto' };
  }
  registro.pedidos = [...(registro.pedidos ?? []), numero];
  registro.mostrados = numero - 1; // desde ese punto se vuelven a entregar
  return seguirElPartido(sesion, ubicacion.partido);
}

/** Avanza el partido con lo que ya se sabe: o frena en la próxima decisión o lo cierra y sigue la semana. */
function seguirElPartido(sesion, partido) {
  const registro = sesion.enVivo.partidos[partido];
  const sondeo = sondear(registro);
  if (!sondeo.fin) return { ok: true, freno: frenoDePausa(sesion, sondeo.decision, { partido, puntos: sondeo.puntos }) };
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
    bloque.detalle = sesion.detalle;
    bloque.porTipoDePartido = sesion.porTipoDePartido;
    bloque.dificultad = sesion.dificultad;
    bloque.doblesEnVivo = sesion.doblesEnVivo;
    bloque.enVivo = { decisiones: ev.decisiones, partidos: ev.partidos, banco: ev.banco, numero: ev.numero, etapa: ev.etapa };
  }
  return JSON.parse(JSON.stringify(bloque));
}

/**
 * Un partido guardado por una versión anterior con la forma de ahora: antes de la v0.91.0 no había `detalle` ni tipo de partido (eran golpe y zona) y antes de la
 * v0.86.0 eran `captura.a`, `captura.b` y `rival`.
 */
function alDia(guardado) {
  const registro = { ...guardado, captura: { tipoDePartido: null, detalle: PARTIDO_EN_VIVO.detallePorDefecto, ...guardado.captura } };
  if (registro.captura.lados) return registro;
  const { rival, captura: { a, b, ...captura }, ...resto } = registro;
  return { ...resto, quienes: { modalidad: 'singles', rival }, captura: { ...captura, lados: [[a], [b]], puesto: 0 } };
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
  sesion.detalle = bloque.detalle ?? sesion.detalle;
  sesion.porTipoDePartido = bloque.porTipoDePartido ?? sesion.porTipoDePartido;
  sesion.dificultad = bloque.dificultad ?? sesion.dificultad;
  // Tiene que ser el del partido guardado: con otro, la semana repetida frenaría en otros partidos. Los de antes de la v0.86.0 no lo traen: eran solo singles.
  sesion.doblesEnVivo = bloque.doblesEnVivo ?? false;
  sesion.enVivo = { foto: empaquetar(sesion.partida), decisiones: g.decisiones, partidos: g.partidos, banco: g.banco, numero: g.numero, etapa: g.etapa };
  sesion.enVivo.partidos = g.partidos.map((registro) => registro && { ...alDia(registro), mostrados: 0 });
  sesion.numeroEnVivo = g.numero;
  return correr(sesion);
}

/** La semana que se está jugando, para que `juego.js` sepa si hay un partido a medias. */
export const hayPartidoEnVivo = (sesion) => Boolean(sesion.enVivo);
