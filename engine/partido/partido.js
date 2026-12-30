// Partido con reglas reales: sets a 11 (diferencia de 2), mejor de 3, 5 o 7, saque cada 2 puntos
// (cada 1 desde 10-10). Un único motor para todos los modos: lo que cambia es el decisor de cada jugador.
// Singles y dobles comparten el motor. En dobles los golpes se alternan entre los cuatro y el saque rota
// según el reglamento: cada set empieza sacando la otra pareja, el primer restador es quien le sacó a ese
// jugador en el set anterior, y en el set decisivo la pareja que recibe cambia el orden a los 5 puntos.

import { jugarPunto } from './punto.js';
import { jugarPuntoDetallado } from './puntoDetallado.js';
import { calcularFormaPartido, aplicarOficio, PESO_PIERNAS_SINGLES } from './habilidad.js';
import { generarLesion, aplicarLesion, penalidadesDeLesion, riesgoPorEstado } from '../lesiones.js';
import { riesgoPorPico } from '../carga.js';
import { ventajaDePareja } from '../dobles.js';
import { ABANDONO } from '../../data/wo.js';
import { EN_VIVO, COUCHEO } from '../../data/entrenador.js';
import { DOBLES } from '../../data/dobles.js';
import { crearDecisorIA, crearPerfilTactico } from './ia.js';
import { crearObservaciones, crearBalance, registrarBalance } from './libreta.js';
import { sembrarRecuerdo } from './recuerdo.js';
import { ADAPTACION } from '../../data/adaptacionIA.js';
import { hacerElMinuto, pasarUnPunto, pideElMinuto } from './minuto.js';
import { planInicialDelAlumno, planEnTimeOut, timeOutEnVivo } from '../entrenador/timeout.js';
import { coucheoEnVivo } from '../entrenador/coucheo.js';
import { empujeDelPlan } from '../entrenador/ajusteDelPlan.js';

/** Un alumno pasa a jugar con el plan que le dio su entrenador, que le rinde según cómo juegan él y el rival (ver engine/entrenador/ajusteDelPlan.js). */
function jugarElPlan(equipos, lado, plan) {
  const propio = equipos[lado][0];
  propio.decisor.cambiarPlan?.(plan);
  propio.ctx.empujeDelPlan = empujeDelPlan(plan, propio.jugador, equipos[1 - lado][0].jugador);
}

/** Antes de empezar, el entrenador del alumno (si tiene) elige el plan según el rival (ver engine/entrenador/timeout.js). */
function aplicarPlanDelEntrenador(equipos, azar) {
  for (const lado of [0, 1]) {
    const propio = equipos[lado][0];
    const plan = planInicialDelAlumno(propio.jugador, equipos[1 - lado][0].jugador, azar);
    if (plan) jugarElPlan(equipos, lado, plan);
  }
}

/** Time-out entre sets: si el alumno va perdiendo, su entrenador puede cambiar el plan (salvo el lado que el entrenador sigue en vivo: ahí decide él). */
function aplicarTimeOutDelEntrenador(equipos, setsGanados, azar, ladoEnVivo = null) {
  for (const lado of [0, 1]) {
    if (lado === ladoEnVivo) continue;
    const propio = equipos[lado][0];
    const plan = planEnTimeOut(propio.jugador, equipos[1 - lado][0].jugador, setsGanados, lado, azar);
    if (plan) jugarElPlan(equipos, lado, plan);
  }
}

/** El minuto que pide alguno de los dos profes después de un punto, o null. Cada uno tiene uno por partido; si los dos lo quieren a la vez, lo pide el que viene perdiendo puntos. */
function elMinuto({ equipos, bancos, minutos, marcador, racha, setsGanados, setsParaGanar, setDecisivo, azar }) {
  for (const lado of racha > 0 ? [1, 0] : [0, 1]) {
    const banco = bancos[lado]; if (!banco || minutos.some((m) => m.lado === lado)) continue;
    const suya = lado === 0 ? racha : -racha; const deEl = (par) => [par[lado], par[1 - lado]];
    if (!pideElMinuto(banco, { marcador: deEl(marcador), racha: suya, setsGanados: deEl(setsGanados), setsParaGanar }, azar)) continue;
    const seJuegaAlgo = setDecisivo || Math.max(...marcador) >= 8;
    return { lado, ...hacerElMinuto(banco, equipos[lado][0], equipos[1 - lado][0], { racha: suya, seJuegaAlgo }, azar)  };
  }
  return null;
}

/**
 * Juega un partido de singles.
 * @param {object} op
 * @param {object} op.jugadorA
 * @param {object} op.jugadorB
 * @param {object} op.azar
 * @param {number} [op.mejorDe] 3, 5 o 7
 * @param {object} [op.decisorA] si no se pasa, juega la IA (modo 1)
 * @param {object} [op.decisorB]
 * @param {string} [op.planA] plan táctico de la IA
 * @param {string} [op.planB]
 * @param {boolean} [op.registrarPuntos] guarda el detalle de cada punto (para mostrar o analizar)
 * @param {'rapido'|'detallado'} [op.motorDePunto] qué motor resuelve cada punto; si falta, el detallado cuando juega el usuario (`esNpc === false`) y el rápido
 *   en el resto (ver `puntoDetallado.js`)
 * @param {function} [op.entreSets] (estadoPartido) => void, para cambiar planes entre sets (entrenador)
 * @param {function} [op.decidirAbandono] (jugador, lesion) => true si abandona | null (decide la IA), cuando
 *   un jugador se lesiona en el partido; si sigue, juega con la penalidad por lesión
 * @param {function} [op.ajusteNervios] (jugador) => niveles de nervios de más (o de menos) en los puntos
 *   clave por el contexto del partido (por ejemplo, la Liga de Equipos)
 * @param {number} [op.lecturaDeLaIA] la dificultad (v0.64.1): cuánto lee el juego la IA que enfrenta al usuario (`esNpc === false`) respecto de
 *   lo normal, 1 = como siempre. Solo vale para los rivales del usuario que juegan con la IA del motor; sin usuario en el partido no hace nada
 * @param {[object|null, object|null]} [op.bancos] el profe de cada lado (v0.141.0, engine/partido/minuto.js): `{ nivel, especialidad, caracter, relacion }`. Con bancos, cada uno pide
 *   minuto una vez cuando le parece y el resultado trae `minutos`; sin bancos no hay minuto
 * @param {function} [op.decidirElMinuto] (minuto) => { plan } para hacerle caso o elegir otro, { plan: null } para seguir igual, o nada para que decida el motor
 * @returns resultado con abandono: { lado, jugadorId } si alguien abandonó (los sets que faltaban se completan)
 */
export function jugarPartido({ jugadorA, jugadorB, decisorA, decisorB, planA = 'equilibrado', planB = 'equilibrado', ...op }) {
  return jugarEncuentro({
    ...op,
    equipos: [[{ jugador: jugadorA, decisor: decisorA, plan: planA }], [{ jugador: jugadorB, decisor: decisorB, plan: planB }]],
  });
}

/**
 * Juega un partido de dobles. Mismas opciones que jugarPartido, con parejas en vez de jugadores.
 * No anota el partido en las parejas (lo hace la competencia con registrarPartidoDeDobles).
 * @param {object} op
 * @param {Array} op.parejaA dos jugadores
 * @param {Array} op.parejaB
 * @param {Array} [op.decisoresA] un decisor por integrante (null = IA)
 * @param {Array} [op.decisoresB]
 * @returns resultado con ganadorIds y perdedorIds (los dos de cada pareja)
 */
export function jugarPartidoDobles({ parejaA, parejaB, decisoresA = [], decisoresB = [], planA = 'equilibrado', planB = 'equilibrado', ...op }) {
  return jugarEncuentro({ ...op, equipos: [equipoDePareja(parejaA, decisoresA, planA), equipoDePareja(parejaB, decisoresB, planB)] });
}

const equipoDePareja = (pareja, decisores, plan) => pareja.map((jugador, i) => ({ jugador, decisor: decisores[i], plan }));

function* encuentroPorPasos({ equipos: definicion, azar, mejorDe = 5, motorDePunto = null, registrarPuntos = false, entreSets, decidirAbandono, ajusteNervios, lecturaDeLaIA = 1, bancos = null, decidirElMinuto, seguimiento = false, entrenadoEnVivo = null }) {
  const dobles = definicion[0].length === 2;
  // La dificultad solo toca a los que enfrentan al usuario: cuánto lee cada integrante respecto de lo normal.
  const ladoDelUsuario = definicion.findIndex((integrantes) => integrantes.some(({ jugador }) => jugador.esNpc === false));
  const equipos = definicion.map((integrantes, lado) => integrantes.map(({ jugador, decisor, plan }) => {
    const lectura = ladoDelUsuario >= 0 && lado !== ladoDelUsuario ? lecturaDeLaIA : 1;
    if (!jugador.perfilTactico) jugador.perfilTactico = crearPerfilTactico(jugador, azar);
    const ctx = crearCtx(jugador, azar);
    ctx.ajusteNervios = ajusteNervios?.(jugador) ?? 0;
    return { jugador, lado, lectura, decisor: decisor ?? crearDecisorIA(jugador, jugador.perfilTactico, plan, azar, lectura), ctx };
  }));
  // Los partidos del usuario (el único jugador que no es NPC) se juegan con el motor de punto detallado; el resto del mundo, con el rápido.
  const resolverPunto = (motorDePunto ?? (equipos.flat().some((i) => i.jugador.esNpc === false) ? 'detallado' : 'rapido')) === 'detallado' ? jugarPuntoDetallado : jugarPunto;
  if (dobles) prepararPareja(equipos);
  else {
    aplicarPlanDelEntrenador(equipos, azar);
    // Si el usuario ya jugó contra este rival, la libreta del rival arranca con lo que recuerda de él (v0.64.0).
    sembrarRecuerdo(equipos[0][0], equipos[1][0], equipos[1][0].lectura);
    sembrarRecuerdo(equipos[1][0], equipos[0][0], equipos[0][0].lectura);
  }
  aplicarOficio(equipos);

  const setsParaGanar = Math.ceil(mejorDe / 2);
  const sets = [];
  const setsGanados = [0, 0];
  const puntos = [];
  const estadisticas = [crearEstadisticas(), crearEstadisticas()];
  let orden = ordenInicial(equipos, azar);
  let abandono = null;
  const timeOutsUsados = [0, 0];
  const timeOuts = [];
  const coucheos = [];
  const minutos = [];

  while (!abandono && setsGanados[0] < setsParaGanar && setsGanados[1] < setsParaGanar) {
    const marcador = [0, 0];
    let racha = 0; // los puntos seguidos del que viene ganando: positivo los del lado 0, negativo los del 1
    const setsJugados = sets.length;
    const setDecisivo = setsGanados[0] === setsParaGanar - 1 && setsGanados[1] === setsParaGanar - 1;
    let cambioDeRecepcion = !(dobles && setDecisivo);

    while (!setTerminado(marcador)) {
      abandono = lesionEnElPartido(equipos, setsJugados, azar, decidirAbandono);
      if (abandono) break;
      const totalPuntos = marcador[0] + marcador[1];
      const turno = turnoDeSaque(totalPuntos);
      // Set decisivo de dobles: cuando una pareja llega a 5, la que recibe cambia el orden de recepción.
      if (!cambioDeRecepcion && Math.max(...marcador) >= 5) {
        orden = cambiarOrdenDeRecepcion(orden, orden[(turno + 1) % orden.length].lado);
        cambioDeRecepcion = true;
      }
      const secuencia = rotar(orden, turno % orden.length);
      const sacador = secuencia[0].lado;
      const restador = 1 - sacador;
      const clave = esPuntoClave(marcador, setDecisivo);
      for (const integrante of equipos.flat()) {
        integrante.ctx.setsJugados = setsJugados;
        integrante.ctx.puntoClave = clave;
      }

      const situacion = { marcador: [...marcador], setsGanados: [...setsGanados], setNumero: setsJugados + 1, puntoClave: clave, setDecisivo, sacadorIndice: sacador, enJuego: secuencia };
      const resultado = resolverPunto({ secuencia, azar, situacion });
      registrarBalance(secuencia, resultado, ADAPTACION.memoria);
      const ganador = resultado.ganador === 'sacador' ? sacador : restador;
      marcador[ganador] += 1;
      racha = ganador === 0 ? Math.max(0, racha) + 1 : Math.min(0, racha) - 1;

      contarEstadisticas(estadisticas, resultado, sacador, ganador, clave);
      if (seguimiento) {
        // El que sigue el partido puede responder { timeOut: planId } (solo para el lado que entrena) y el partido sigue con el plan nuevo.
        const respuesta = yield { tipo: 'punto', set: setsJugados + 1, cierraElSet: setTerminado(marcador), marcador: [...marcador], sacador, ganador, puntoClave: clave, enJuego: secuencia, golpes: resultado.golpes, final: resultado.final, setsGanados: [...setsGanados], equipos, timeOutsQuedan: entrenadoEnVivo === null ? 0 : EN_VIVO.timeOutsPorPartido - timeOutsUsados[entrenadoEnVivo] };
        if (respuesta?.timeOut && entrenadoEnVivo !== null) {
          const propio = equipos[entrenadoEnVivo][0];
          const hecho = timeOutEnVivo(propio.jugador, respuesta.timeOut, timeOutsUsados[entrenadoEnVivo], azar);
          if (hecho) {
            timeOutsUsados[entrenadoEnVivo] += 1;
            if (hecho.cumplido) jugarElPlan(equipos, entrenadoEnVivo, hecho.plan);
            const registro = { lado: entrenadoEnVivo, set: setsJugados + 1, marcador: [...marcador], plan: hecho.plan, cumplido: hecho.cumplido };
            timeOuts.push(registro);
            yield { tipo: 'timeOut', ...registro };
          }
        }
      }
      if (bancos) {
        equipos.flat().forEach((i) => pasarUnPunto(i.ctx));
        const minuto = setTerminado(marcador) ? null : elMinuto({ equipos, bancos, minutos, marcador, racha, setsGanados, setsParaGanar, setDecisivo, azar });
        if (minuto) {
          minutos.push({ set: setsJugados + 1, marcador: [...marcador], ...minuto });
          if (seguimiento) yield { tipo: 'minuto', ...minutos.at(-1), equipos };
          const elegido = decidirElMinuto?.(minutos.at(-1)) ?? { plan: minuto.leHaceCaso ? minuto.plan : null }; // el usuario, si sigue el partido; si no, según cómo se llevan
          if (elegido.plan) equipos[minuto.lado][0].decisor.cambiarPlan?.(elegido.plan);
        }
      }
      if (registrarPuntos) {
        puntos.push({ set: setsJugados + 1, marcador: [...marcador], sacador, sacadorId: secuencia[0].jugador.id, restadorId: secuencia[1].jugador.id, ganador, final: resultado.final, golpes: resultado.golpes, puntoClave: clave });
      }
    }

    if (abandono) {
      completarPorAbandono(abandono.lado, marcador, sets, setsGanados, setsParaGanar);
      break;
    }
    const ganadorSet = marcador[0] > marcador[1] ? 0 : 1;
    setsGanados[ganadorSet] += 1;
    sets.push([...marcador]);
    orden = ordenDelSetSiguiente(orden, equipos);
    const sigue = setsGanados[0] < setsParaGanar && setsGanados[1] < setsParaGanar;
    if (sigue && !dobles) aplicarTimeOutDelEntrenador(equipos, setsGanados, azar, entrenadoEnVivo);
    if (entreSets && sigue) {
      entreSets({ sets: [...sets], setsGanados: [...setsGanados], equipos });
    }
    if (seguimiento && sigue) {
      // Entre sets el entrenador puede responder { coucheo: { tipo, plan? } }: una cosa por pausa (ver engine/entrenador/coucheo.js).
      for (const integrante of equipos.flat()) integrante.ctx.empuje = (integrante.ctx.empuje ?? 0) * COUCHEO.enfriamientoDelEmpuje;
      const respuesta = yield { tipo: 'entreSets', sets: [...sets], setsGanados: [...setsGanados], equipos, entrenadoEnVivo };
      if (respuesta?.coucheo && entrenadoEnVivo !== null) {
        const propio = equipos[entrenadoEnVivo][0];
        const efecto = coucheoEnVivo(propio.jugador, respuesta.coucheo, azar);
        if (efecto) {
          propio.ctx.ajusteNervios += efecto.ajusteNervios;
          propio.ctx.empuje = (propio.ctx.empuje ?? 0) + efecto.empuje;
          if (efecto.plan && efecto.cumplido) jugarElPlan(equipos, entrenadoEnVivo, efecto.plan);
          const registro = { lado: entrenadoEnVivo, despuesDelSet: sets.length, ...efecto };
          coucheos.push(registro);
          yield { tipo: 'coucheo', ...registro };
        }
      }
    }
  }

  const ganador = setsGanados[0] > setsGanados[1] ? 0 : 1;
  const ids = (lado) => equipos[lado].map((i) => i.jugador.id);
  return {
    ganador,
    ganadorId: ids(ganador)[0],
    perdedorId: ids(1 - ganador)[0],
    ganadorIds: ids(ganador),
    perdedorIds: ids(1 - ganador),
    dobles,
    sets,
    setsGanados,
    ajustado: esAjustado(sets, setsGanados, setsParaGanar),
    estadisticas,
    formas: equipos.map((e) => e.map((i) => i.ctx.forma.tipoDia)),
    abandono,
    observaciones: equipos.map((e) => e.map((i) => i.ctx.observaciones)),
    balances: equipos.map((e) => e.map((i) => i.ctx.balance)),
    puntos: registrarPuntos ? puntos : null,
    timeOuts: seguimiento ? timeOuts : null,
    coucheos: seguimiento ? coucheos : null,
    ...(bancos ? { minutos } : {}),
  };
}

/**
 * Juega el encuentro de corrido (lo que usan todos los modos). Si se pasa `seguimiento`, el partido se juega igual pero se puede
 * seguir por pasos con `jugarPartidoPorPasos`.
 */
function jugarEncuentro(op) {
  const partido = encuentroPorPasos({ ...op, seguimiento: false });
  let paso = partido.next();
  while (!paso.done) paso = partido.next();
  return paso.value;
}

/**
 * Partido de singles que se sigue por pasos (el entrenador desde el banco, v0.42): devuelve un generador que se detiene después de
 * cada punto (`{ tipo: 'punto', ..., golpes, final }`: los golpes del punto en orden y cómo terminó) y entre sets (`{ tipo: 'entreSets' }`); al terminar devuelve el mismo resultado que jugarPartido.
 * Con `entrenadoEnVivo` (0 o 1: el lado que entrena el que sigue el partido) puede responder `{ timeOut: planId }` a cualquier pausa de punto;
 * el partido avisa con `{ tipo: 'timeOut', plan, cumplido }` y el resultado trae `timeOuts`. Entre sets ya no cambia solo el plan de ese lado y, a cada pausa de set, se puede responder
 * `{ coucheo: { tipo: 'indicacion' | 'motivar' | 'calmar', plan? } }` (uno por pausa; el partido avisa con `{ tipo: 'coucheo' }` y el resultado trae `coucheos`).
 * Mismas opciones que jugarPartido. Con las mismas semillas, jugado de corrido o por pasos da exactamente el mismo partido.
 */
export function* jugarPartidoPorPasos({ jugadorA, jugadorB, decisorA, decisorB, planA = 'equilibrado', planB = 'equilibrado', ...op }) {
  return yield* encuentroPorPasos({
    ...op,
    seguimiento: true,
    equipos: [[{ jugador: jugadorA, decisor: decisorA, plan: planA }], [{ jugador: jugadorB, decisor: decisorB, plan: planB }]],
  });
}

/**
 * Partido de dobles que se sigue por pasos (v0.86.0), con las mismas pausas que `jugarPartidoPorPasos`. En cada punto, `enJuego` trae a los cuatro
 * en el orden en que pegan (`golpes[].pegador` es el lugar en esa lista); los decisores lo reciben igual en la situación. Mismas opciones que
 * jugarPartidoDobles; el banco del entrenador es solo de singles.
 */
export function* jugarPartidoDoblesPorPasos({ parejaA, parejaB, decisoresA = [], decisoresB = [], planA = 'equilibrado', planB = 'equilibrado', ...op }) {
  return yield* encuentroPorPasos({
    ...op, entrenadoEnVivo: null, seguimiento: true,
    equipos: [equipoDePareja(parejaA, decisoresA, planA), equipoDePareja(parejaB, decisoresB, planB)],
  });
}

/** Dobles: más peso de las piernas y la ventaja de la pareja (manos opuestas y entendimiento). */
function prepararPareja(equipos) {
  for (const [a, b] of equipos) {
    a.ctx.pesoPiernas = DOBLES.pesoPiernas;
    b.ctx.pesoPiernas = DOBLES.pesoPiernas;
    a.ctx.ajustePareja = ventajaDePareja(a.jugador, b.jugador);
    b.ctx.ajustePareja = a.ctx.ajustePareja;
  }
}

// --- Orden de saque ---
// El orden es la lista de jugadores en la que rota el saque: el turno k saca orden[k] y recibe orden[k + 1].
// En singles es [sacador, restador]; en dobles, [S1, R1, S2, R2] (en el punto pegan en ese mismo orden).

/** Primer set: se sortea qué lado saca; en dobles cada pareja pone primero a su mejor sacador y restador. */
function ordenInicial(equipos, azar) {
  const sacaPrimero = azar.chance(0.5) ? 0 : 1;
  const saca = equipos[sacaPrimero];
  const recibe = equipos[1 - sacaPrimero];
  if (saca.length === 1) return [saca[0], recibe[0]];
  const s1 = mejorEn(saca, 'saque');
  const r1 = mejorEn(recibe, 'recepcion');
  return [s1, r1, companero(saca, s1), companero(recibe, r1)];
}

/**
 * Set siguiente: saca primero el otro lado. En dobles elige a su mejor sacador, y el primer restador es el
 * jugador que le sacaba a él en el set anterior.
 */
function ordenDelSetSiguiente(orden, equipos) {
  if (orden.length === 2) return [orden[1], orden[0]];
  const pareja = equipos[orden[1].lado];
  const sacador = mejorEn(pareja, 'saque');
  const posicion = orden.indexOf(sacador);
  const restador = orden[(posicion + orden.length - 1) % orden.length];
  return [sacador, restador, companero(pareja, sacador), companero(equipos[restador.lado], restador)];
}

/** Set decisivo de dobles: los dos integrantes de la pareja que recibe intercambian su lugar en el orden. */
function cambiarOrdenDeRecepcion(orden, ladoQueRecibe) {
  const posiciones = orden.map((i, k) => (i.lado === ladoQueRecibe ? k : -1)).filter((k) => k >= 0);
  const nuevo = [...orden];
  [nuevo[posiciones[0]], nuevo[posiciones[1]]] = [orden[posiciones[1]], orden[posiciones[0]]];
  return nuevo;
}

function mejorEn(pareja, atributo) {
  return pareja[0].jugador.atributos[atributo] >= pareja[1].jugador.atributos[atributo] ? pareja[0] : pareja[1];
}

function companero(pareja, integrante) {
  return pareja[0] === integrante ? pareja[1] : pareja[0];
}

function rotar(lista, desde) {
  return [...lista.slice(desde), ...lista.slice(0, desde)];
}

/**
 * Lesión en pleno partido, antes de cada punto: la chance sube con el cansancio, la propensión y los sets
 * jugados. Si el lesionado abandona (en dobles abandona la pareja), devuelve { lado, jugadorId }; si sigue,
 * juega con la penalidad por lesión.
 */
function lesionEnElPartido(equipos, setsJugados, azar, decidirAbandono) {
  for (const { jugador, ctx, lado } of equipos.flat()) {
    if (jugador.estado.lesion) continue; // ya juega lesionado
    const chance = ctx.riesgoDeLesion * (1 + setsJugados * 0.25);
    if (!azar.chance(chance)) continue;
    const lesion = generarLesion(jugador, azar);
    aplicarLesion(jugador, lesion, azar);
    const abandona = (jugador.esNpc === false ? decidirAbandono?.(jugador, lesion) : null) ?? azar.chance(ABANDONO.abandona[lesion.gravedad]);
    if (abandona) return { lado, jugadorId: jugador.id };
    ctx.forma.penalidades = penalidadesDeLesion(jugador);
  }
  return null;
}

/**
 * Cierra el partido de quien abandonó: el set en juego queda en 11 para el que sigue (o 2 más si el que
 * abandonó tenía 10 o más) y los sets que faltan se completan 11-0.
 */
function completarPorAbandono(ladoQueAbandona, marcador, sets, setsGanados, setsParaGanar) {
  const sigue = 1 - ladoQueAbandona;
  const set = [...marcador];
  set[sigue] = Math.max(11, set[ladoQueAbandona] + 2);
  sets.push(set);
  setsGanados[sigue] += 1;
  while (setsGanados[sigue] < setsParaGanar) {
    sets.push(sigue === 0 ? [11, 0] : [0, 11]);
    setsGanados[sigue] += 1;
  }
}

function crearCtx(jugador, azar) {
  return {
    forma: calcularFormaPartido(jugador, azar),
    setsJugados: 0,
    puntoClave: false,
    pesoPiernas: PESO_PIERNAS_SINGLES,
    ajustePareja: 0,
    ajusteNervios: 0,
    empujeDelPlan: 0,
    observaciones: crearObservaciones(),
    balance: crearBalance(),
    // Chance de lesionarse en un punto (antes de los sets jugados): propensión, cansancio, pico de carga de la semana
    // y vuelta de una lesión. Se calcula una vez por partido.
    riesgoDeLesion: ABANDONO.lesionPorPunto * (jugador.propensionLesion ?? 1) * (1 + jugador.estado.cansancio / 50) *
      riesgoPorPico(jugador) * riesgoPorEstado(jugador),
  };
}

function setTerminado([a, b]) {
  return (a >= 11 || b >= 11) && Math.abs(a - b) >= 2;
}

/** Turno de saque del set: cambia cada 2 puntos hasta 10-10 y desde ahí, cada punto. */
function turnoDeSaque(totalPuntos) {
  return totalPuntos < 20 ? Math.floor(totalPuntos / 2) : 10 + (totalPuntos - 20);
}

function esPuntoClave([a, b], setDecisivo) {
  if (a >= 9 && b >= 9) return true;
  if ((a >= 10 || b >= 10) && Math.abs(a - b) <= 2) return true;
  return setDecisivo && a >= 8 && b >= 8;
}

function esAjustado(sets, setsGanados, setsParaGanar) {
  const llegoAlUltimo = setsGanados[0] === setsParaGanar - 1 || setsGanados[1] === setsParaGanar - 1;
  const setsPorDos = sets.filter(([a, b]) => Math.abs(a - b) === 2).length;
  return llegoAlUltimo || setsPorDos >= 2;
}

function crearEstadisticas() {
  return { puntos: 0, ganadores: 0, erroresNoForzados: 0, erroresSaque: 0, puntosClaveGanados: 0, puntosClaveJugados: 0, puntosConSaque: 0, puntosGanadosConSaque: 0, golpesTotales: 0 };
}

function contarEstadisticas(est, resultado, sacador, ganador, clave) {
  const perdedor = 1 - ganador;
  est[ganador].puntos += 1;
  if (resultado.final === 'ganador') est[ganador].ganadores += 1;
  if (resultado.final === 'error') est[perdedor].erroresNoForzados += 1;
  if (resultado.final === 'errorSaque') est[sacador].erroresSaque += 1;
  est[sacador].puntosConSaque += 1;
  if (ganador === sacador) est[sacador].puntosGanadosConSaque += 1;
  if (clave) {
    est[0].puntosClaveJugados += 1;
    est[1].puntosClaveJugados += 1;
    est[ganador].puntosClaveGanados += 1;
  }
  est[0].golpesTotales += resultado.golpes.length;
  est[1].golpesTotales += resultado.golpes.length;
}
