// IA de partido y tendencias de cada jugador.
// La IA elige golpes según su perfil táctico (tendencias ocultas), el plan del partido y la situación.
// El modo 1 usa la IA para los dos jugadores; el modo 2 reemplaza los primeros golpes por decisiones del jugador.

import { SAQUES, RECEPCIONES, SAQUES_NUEVOS, RECEPCIONES_NUEVAS, TENDENCIA_DE_GOLPES_NUEVOS, GOLPES_NUEVOS_DE_LA_IA, SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO, ZONAS, PLANES_TACTICOS, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from './efectividad.js';
import { descubiertoPorZona } from './posicion.js';
import { quitarImposibles } from './posibles.js';
import { aplicarPresion } from './presion.js';
import { aplicarIntencion, zonaDeLaIntencion, aplicarConsejo } from './intencion.js';
import { proporcionDeAtributo } from '../../data/atributos.js';
import { ADAPTACION, LECTURA_DE_POSICION } from '../../data/adaptacionIA.js';
import { limitar } from '../util.js';

/**
 * Perfil táctico: tendencias propias de cada jugador (se generan una vez y se guardan con él).
 * Ejemplo: "saca corto al revés el 60% de las veces".
 */
export function crearPerfilTactico(jugador, azar) {
  const pesos = (claves, base) => Object.fromEntries(claves.map((k) => [k, Math.max(0.05, base + azar.normal(0, 0.5) + (azar.chance(0.3) ? 1.2 : 0))]));
  const perfil = {
    saques: pesos(Object.keys(SAQUES), 1),
    zonasSaque: pesos(ZONAS, 1),
    recepciones: pesos(Object.keys(RECEPCIONES), 1),
    zonasJuego: pesos(ZONAS, 1),
  };
  // Los defensores tocan y empujan más; los atacantes buscan más top y flip.
  if (jugador.estilo === 'defensor') { perfil.recepciones.empujarLargo += 0.8; perfil.recepciones.tocarCorto += 0.5; }
  if (jugador.estilo === 'atacante') { perfil.recepciones.top += 0.6; perfil.recepciones.flip += 0.4; }
  return perfil;
}

/**
 * Las tendencias de un jugador para el motor detallado, que tiene 4 saques y 4 recepciones más (v0.62.1): las de siempre (las guardadas)
 * y las de los golpes nuevos, que salen de la tendencia de su golpe `padre` y de su estilo (ver TENDENCIA_DE_GOLPES_NUEVOS). No gasta azar
 * ni se guarda: se arma igual cada vez.
 */
export function perfilAmpliado(perfil, jugador) {
  const nuevos = (golpes, tendencias) => {
    const pesos = { ...tendencias };
    for (const clave in golpes) {
      const t = TENDENCIA_DE_GOLPES_NUEVOS[clave];
      pesos[clave] = Math.max(0.05, (tendencias[t.padre] ?? 1) * t.peso * (t.estilos[jugador.estilo] ?? 1));
    }
    return pesos;
  };
  return { ...perfil, saques: nuevos(SAQUES_NUEVOS, perfil.saques), recepciones: nuevos(RECEPCIONES_NUEVAS, perfil.recepciones) };
}

/** Lo bien que le sale a una recepción un saque, para elegir el saque contra lo que el rival recibe: la tabla en el motor rápido y las reglas en el detallado. */
const efectividadRapida = (saque, recepcion) => EFECTIVIDAD_RECEPCION[saque]?.[recepcion] ?? 0;
const memoDeEfectividad = {};
const efectividadDetallada = (saque, recepcion) => (memoDeEfectividad[saque + ':' + recepcion] ??= efectividadDeRecepcion(recepcion, SAQUES_DETALLADOS[saque].pelota));

/** Las recepciones que buscan atacar: la agresividad del plan las empuja. */
const RECEPCIONES_DE_ATAQUE = new Set(['flip', 'top', 'banana', 'contraataque']);

/**
 * Suma a `pesos` los golpes nuevos de la fase (`tercera` o `peloteo`) en el motor detallado. Su peso sale de su base, del estilo, de la
 * dificultad de la pelota (los de ataque buscan pelotas fáciles y agresividad; los de defensa, pelotas difíciles) y de cuánto le conviene
 * la pelota que llega, que mira más o menos según la dificultad (`lectura`, 1 = como siempre).
 */
function sumarGolpesNuevos(pesos, fase, sit, plan, lectura) {
  const nuevos = GOLPES_NUEVOS_DE_LA_IA[fase];
  const d = sit.dificultad;
  for (const clave in nuevos) {
    const n = nuevos[clave];
    let p = n.peso * (n.estilos[sit.propio.estilo] ?? 1);
    if (n.tipo === 'ataque') p *= Math.max(0.1, (0.65 - d) * 2.5 * plan.agresividad + 0.15);
    else if (n.tipo === 'defensa') p *= Math.max(0.1, (d - 0.4) * 2);
    pesos[clave] = p * Math.max(0.02, 1 + efectividadDeGolpe(clave, sit.pelotaQueLlega) * 5 * lectura);
  }
  return pesos;
}

/**
 * Mueve los pesos de un golpe la intención que pidió el usuario (detalle simple) o, si elige la IA sola, la presión del punto; y encima, lo que le aconsejó
 * el profe.
 */
const inclinar = (pesos, golpes, sit) => aplicarConsejo((sit.intencion ? aplicarIntencion : aplicarPresion)(pesos, golpes, sit), sit);

/** Lado más débil del rival (lo que una buena lectura táctica detecta). */
function ladoDebil(rival) {
  return rival.atributos.derecha < rival.atributos.reves ? 'derecha' : 'reves';
}

const escritorio = {}; // donde `elegirZona` arma los pesos de cada elección (se usan enseguida: no hace falta uno por llamada)
/** La zona más descubierta del rival según dónde está parado (v0.63.4), o `null` si no hay posición o ninguna deja un hueco claro. */
function zonaDescubierta(posRival) {
  if (!posRival) return null;
  const d = descubiertoPorZona(posRival);
  let mejor = null;
  for (const zona of ZONAS) if (mejor === null || d[zona] > d[mejor]) mejor = zona;
  return d[mejor] >= LECTURA_DE_POSICION.minimoDeVentaja ? mejor : null;
}

/** Con qué frecuencia manda la pelota al lado que pide el plan: menos si ve al rival parado ahí. */
function insistirConElPlan(zona, posRival) {
  const { chance, siEstaAhi } = LECTURA_DE_POSICION.delPlan;
  return posRival && descubiertoPorZona(posRival)[zona] < siEstaAhi.desde ? siEstaAhi.chance : chance;
}

function elegirZona(azar, propio, rival, plan, perfilZonas, balance, techo, posRival = null, lectura = 1) {
  // Con la posición del rival a la vista (motor detallado), quien lee el juego manda la pelota al hueco (v0.63.4).
  const hueco = zonaDescubierta(posRival);
  if (hueco && azar.chance(Math.min(1, LECTURA_DE_POSICION.fuerza * techo * (LECTURA_DE_POSICION.estilos[propio.estilo] ?? 1)))) return hueco;
  // El lado que pide el plan, si no hay un hueco mejor a la vista.
  if (plan.zonaObjetivo && azar.chance(insistirConElPlan(plan.zonaObjetivo, posRival))) return plan.zonaObjetivo;
  // Con buena lectura táctica se busca más el lado débil del rival; en el motor detallado, el que salió a buscar un lado no se va solo al otro (v0.141.0).
  if (azar.chance(propio.atributos.lecturaTactica / 180 * lectura) && !(posRival && plan.zonaObjetivo && plan.zonaObjetivo !== ladoDebil(rival))) return ladoDebil(rival);
  return azar.elegirPonderado(adaptarPesos(perfilZonas, balance.zonas, balance.total, techo, balance.unidad, escritorio));
}

/**
 * Cuánto se puede mover un peso en el partido: más con buena lectura táctica y buena cabeza (ver data/adaptacionIA.js).
 * @param {object} jugador
 * @param {number} [lectura] el factor de la dificultad (ver PARTIDO_EN_VIVO.dificultades): 1 = como siempre; nunca pasa de `techoConDificultad`
 */
export function techoDeAdaptacion(jugador, lectura = 1) {
  const A = ADAPTACION;
  const techo = A.techoMinimo + (A.techoMaximo - A.techoMinimo) * nivelDeLectura(jugador);
  return lectura === 1 ? techo : Math.min(techo * lectura, A.techoConDificultad);
}

/** Qué tan bien lee el juego: de 0 a 1, según lecturaTactica y cabeza. De acá salen el techo de adaptación y lo que recuerda de un rival. */
export function nivelDeLectura(jugador) {
  const A = ADAPTACION;
  return A.pesoDeLaLectura * proporcionDeAtributo(jugador.atributos.lecturaTactica) + (1 - A.pesoDeLaLectura) * proporcionDeAtributo(jugador.atributos.cabeza);
}

/**
 * Lo que aprendió de su propio partido: sube el peso de lo que le viene ganando puntos y baja el de lo que le viene perdiendo.
 * @param {object} pesos tendencias del jugador { clave: peso }
 * @param {object} celdas balance de esos golpes o zonas { clave: { g, p } }
 * @param {{g,p}} total balance de todos los puntos
 * @param {number} techo cuánto se puede mover cada peso (± proporción)
 * @param {number} unidad lo que vale un punto nuevo en la libreta (ver libreta.js; 1 si no hay olvido)
 * @param {object} adaptados donde se escribe el resultado (se puede reusar entre llamadas: quien lo recibe lo usa enseguida)
 * @returns {object} `adaptados`
 */
export function adaptarPesos(pesos, celdas, total, techo, unidad = 1, adaptados = {}) {
  const A = ADAPTACION;
  const minimo = A.muestrasMinimas * unidad; // las celdas guardan los puntos con el olvido sin aplicar: se compara contra su unidad
  const base = (total.g + unidad) / (total.g + total.p + 2 * unidad);
  for (const clave in pesos) {
    const c = celdas[clave];
    let factor = 1;
    if (c && c.g + c.p >= minimo) {
      factor = 1 + ((c.g + unidad) / (c.g + c.p + 2 * unidad) - base) * A.fuerzaDelBalance;
      factor = factor < 1 - techo ? 1 - techo : factor > 1 + techo ? 1 + techo : factor;
    }
    adaptados[clave] = pesos[clave] * factor;
  }
  return adaptados;
}

/**
 * Lo que leyó de cómo recibe el rival: prefiere el saque con el que sus recepciones suelen andar peor.
 * Solo si ya vio golpes suficientes (los que pide su lectura táctica). Modifica y devuelve `pesos`.
 */
function pesosDeSaqueContraElRival(pesos, propio, observacionesRival, techo, efectividad, lectura = 1) {
  const total = observacionesRival.cuenta.recepciones;
  if (total < puntosParaLeer(propio, lectura)) return pesos;
  const recibidas = observacionesRival.golpes.recepciones;
  let suma = 0, cantidad = 0;
  const ventaja = {}; // lo bien que le sale al rival recibir ese saque: menos es mejor para quien saca
  for (const saque in pesos) {
    let v = 0;
    for (const tipo in recibidas) v += (recibidas[tipo] / total) * efectividad(saque, tipo);
    ventaja[saque] = v;
    suma += v;
    cantidad += 1;
  }
  const media = suma / cantidad;
  for (const saque in pesos) {
    const f = 1 - (ventaja[saque] - media) * ADAPTACION.fuerzaContraElRival;
    pesos[saque] *= f < 1 - techo ? 1 - techo : f > 1 + techo ? 1 + techo : f;
  }
  return pesos;
}

/**
 * Lo que leyó del peloteo del rival (v0.79.0): si repite un golpe (desde `repeticionMinima` de sus golpes del peloteo) prefiere los
 * golpes que mejor le salen contra la pelota que ese golpe deja, con las mismas reglas de afinidad que usa el motor. Cuanto más lo
 * repite, más pesa, y cuánto lo aprovecha depende de su techo de adaptación (lectura táctica y cabeza). Solo en el motor detallado y solo si ya vio los puntos que pide su lectura táctica. Modifica y devuelve `pesos`.
 */
export function pesosContraElGolpeRepetido(pesos, propio, observacionesRival, techo, lectura = 1) {
  const A = ADAPTACION;
  const total = observacionesRival.cuenta.peloteos;
  if (total < puntosParaLeer(propio, lectura)) return pesos;
  let repetido = null, veces = 0;
  for (const golpe in observacionesRival.golpes.peloteos) {
    if (observacionesRival.golpes.peloteos[golpe] > veces) { repetido = golpe; veces = observacionesRival.golpes.peloteos[golpe]; }
  }
  const costumbre = veces / total;
  const pelota = PELOTEO_DETALLADO[repetido]?.pelota;
  if (!pelota || costumbre < A.repeticionMinima) return pesos;
  const intensidad = (costumbre - A.repeticionMinima) / (1 - A.repeticionMinima);
  const afinidad = {};
  let suma = 0, cantidad = 0;
  for (const clave in pesos) {
    afinidad[clave] = efectividadDeGolpe(clave, pelota);
    suma += afinidad[clave];
    cantidad += 1;
  }
  const media = suma / cantidad;
  const aprovechamiento = techo / A.techoMaximo; // quien lee y se concentra poco casi no lo aprovecha
  for (const clave in pesos) {
    const f = 1 + (afinidad[clave] - media) * A.fuerzaContraElGolpe * (0.5 + intensidad) * aprovechamiento;
    pesos[clave] *= f < 1 - techo ? 1 - techo : f > 1 + techo ? 1 + techo : f;
  }
  return pesos;
}

/**
 * Decisor de IA.
 * @param {object} jugador
 * @param {object} perfil perfil táctico
 * @param {string} planId clave de PLANES_TACTICOS
 * @param {object} azar
 * @param {number} [lectura] cuánto lee el juego esta IA respecto de lo normal (la dificultad del usuario, ver PARTIDO_EN_VIVO.dificultades); 1 = como siempre
 */
export function crearDecisorIA(jugador, perfil, planId, azar, lectura = 1) {
  let plan = PLANES_TACTICOS[planId] ?? PLANES_TACTICOS.equilibrado;
  // Un escritorio por tipo de elección (con claves distintas): se reusan en cada elección y se consumen enseguida.
  let techoGuardado = null; // el techo no cambia durante el partido: se calcula la primera vez que hace falta
  const techo = (jugador) => (techoGuardado ??= techoDeAdaptacion(jugador, lectura));
  // Los escritorios del motor rápido y los del detallado van aparte: tienen distintas claves (el rápido no tiene los golpes nuevos).
  const escritorios = { rapido: { saque: {}, recepcion: {}, tercera: {}, peloteo: {} }, detallado: { saque: {}, recepcion: {}, tercera: {}, peloteo: {} } };
  const escritorioDe = (sit) => (sit.detallado ? escritorios.detallado : escritorios.rapido);
  let perfilDetallado = null; // el perfil con los golpes nuevos, armado la primera vez que juega con el motor detallado
  const perfilDe = (sit) => (sit.detallado ? (perfilDetallado ??= perfilAmpliado(perfil, jugador)) : perfil);

  return {
    tipo: 'ia',
    cambiarPlan(nuevoPlanId) { plan = PLANES_TACTICOS[nuevoPlanId] ?? plan; },
    planActual: () => plan,

    elegirSaque(sit) {
      const b = sit.ctxPropio.balance;
      const p = perfilDe(sit);
      const pesos = pesosDeSaqueContraElRival(adaptarPesos(p.saques, b.golpes.saque, b.total, techo(sit.propio), b.unidad, escritorioDe(sit).saque), sit.propio, sit.ctxRival.observaciones, techo(sit.propio), sit.detallado ? efectividadDetallada : efectividadRapida, lectura);
      inclinar(pesos, SAQUES_DETALLADOS, sit);
      return { tipo: azar.elegirPonderado(pesos), zona: zonaDeLaIntencion(sit, azar) ?? elegirZona(azar, sit.propio, sit.rival, plan, p.zonasSaque, b, techo(sit.propio), sit.detallado ? sit.posicionRival : null, lectura) };
    },

    elegirRecepcion(sit) {
      const perf = perfilDe(sit);
      const efect = sit.detallado ? null : EFECTIVIDAD_RECEPCION[sit.saque.tipo]; // en el detallado se mira la pelota que llega
      const lecturaDelSaque = Math.min(1, proporcionDeAtributo(sit.propio.atributos.lecturaTactica) * lectura);
      const pesos = {};
      for (const [tipo, peso] of Object.entries(perf.recepciones)) {
        // Quien lee bien se adapta al saque; la agresividad empuja hacia los golpes de ataque (flip, banana, top y contraataque).
        let p = peso * (1 + (efect ? efect[tipo] : efectividadDeRecepcion(tipo, sit.pelotaQueLlega)) * 4 * lecturaDelSaque);
        if (RECEPCIONES_DE_ATAQUE.has(tipo)) p *= 0.6 + plan.agresividad;
        pesos[tipo] = Math.max(0.02, p);
      }
      const b = sit.ctxPropio.balance;
      const adaptados = adaptarPesos(pesos, b.golpes.recepcion, b.total, techo(sit.propio), b.unidad, escritorioDe(sit).recepcion);
      inclinar(adaptados, RECEPCIONES_DETALLADAS, sit);
      return { tipo: azar.elegirPonderado(quitarImposibles(adaptados, 'recepcion', sit)), zona: zonaDeLaIntencion(sit, azar) ?? elegirZona(azar, sit.propio, sit.rival, plan, perf.zonasJuego, b, techo(sit.propio), sit.detallado ? sit.posicionRival : null, lectura) };
    },

    elegirTercera(sit) {
      const a = plan.agresividad;
      const d = sit.dificultad;
      const pesos = {
        atacarFuerte: Math.max(0.02, (0.55 - d) * 3 * a),
        topSeguro: 1,
        colocar: Math.max(0.05, (d - 0.35) * 3 + (1 - a) * 0.4),
      };
      if (sit.detallado) sumarGolpesNuevos(pesos, 'tercera', sit, plan, lectura);
      const b = sit.ctxPropio.balance;
      const adaptados = adaptarPesos(pesos, b.golpes.tercera, b.total, techo(sit.propio), b.unidad, escritorioDe(sit).tercera);
      inclinar(adaptados, TERCERAS_DETALLADAS, sit);
      return { tipo: azar.elegirPonderado(quitarImposibles(adaptados, 'tercera', sit)), zona: zonaDeLaIntencion(sit, azar) ?? elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasJuego, b, techo(sit.propio), sit.detallado ? sit.posicionRival : null, lectura) };
    },

    elegirPeloteo(sit) {
      const a = plan.agresividad;
      const d = sit.dificultad;
      const defensor = sit.propio.estilo === 'defensor';
      const pesos = {
        ataque: Math.max(0.02, (0.6 - d) * 2.5 * a + (sit.pelotaCortada ? -0.2 : 0)),
        top: Math.max(0.1, 1 - Math.abs(d - 0.5)),
        bloqueo: Math.max(0.05, (d - 0.4) * 2 * (defensor ? 0.4 : 1)),
        corte: defensor ? Math.max(0.2, d * 2.5) : 0.02,
      };
      if (sit.detallado) sumarGolpesNuevos(pesos, 'peloteo', sit, plan, lectura);
      const b = sit.ctxPropio.balance;
      const adaptados = adaptarPesos(pesos, b.golpes.peloteo, b.total, techo(sit.propio), b.unidad, escritorioDe(sit).peloteo);
      if (sit.detallado) pesosContraElGolpeRepetido(adaptados, sit.propio, sit.ctxRival.observaciones, techo(sit.propio), lectura);
      inclinar(adaptados, PELOTEO_DETALLADO, sit);
      return { tipo: azar.elegirPonderado(quitarImposibles(adaptados, 'peloteo', sit)), zona: zonaDeLaIntencion(sit, azar) ?? elegirZona(azar, sit.propio, sit.rival, plan, perfil.zonasJuego, b, techo(sit.propio), sit.detallado ? sit.posicionRival : null, lectura) };
    },
  };
}

/**
 * Cuántos golpes del rival hacen falta para que `lector` vea una tendencia: de 14 con lectura nula a 4 con lectura máxima.
 * `lectura` es el factor de la dificultad cuando lee la IA rival del usuario (1 = como siempre).
 */
export const puntosParaLeer = (lector, lectura = 1) => Math.round(14 - Math.min(1, proporcionDeAtributo(lector.atributos.lecturaTactica) * lectura) * 10);

/**
 * Tendencias que un jugador ya descubrió del rival durante el partido.
 * Cuanta más lectura táctica, menos puntos hacen falta para verlas.
 * @returns {Array<{ tipo, golpe, zona, porcentaje }>}
 */
export function tendenciasDescubiertas(lector, observacionesRival) {
  const minimo = puntosParaLeer(lector);
  const resultado = [];
  for (const tipo of ['saques', 'recepciones']) {
    const obs = observacionesRival[tipo];
    const total = Object.values(obs).reduce((s, n) => s + n, 0);
    if (total < minimo) continue;
    for (const [clave, n] of Object.entries(obs)) {
      const porcentaje = Math.round((n / total) * 100);
      if (porcentaje >= 25) {
        const [golpe, zona] = clave.split(':');
        resultado.push({ tipo, golpe, zona, porcentaje });
      }
    }
  }
  return resultado.sort((x, y) => y.porcentaje - x.porcentaje);
}
