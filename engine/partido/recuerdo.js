// La memoria entre partidos con el mismo rival (v0.64.0, etapa D paso 4). Ver RECUERDO en data/adaptacionIA.js.
// Solo el jugador del usuario lleva cruces (engine/carrera/rivales.js): en cada cruce guarda `recuerdo` con dos cosas, ambas de la libreta del
// partido (engine/partido/libreta.js): lo que el usuario mostró (`observaciones`, lo que el rival pudo leer de él) y cómo le fue al rival con
// cada golpe y cada zona contra él (`balance`, ya con el olvido aplicado). Al arrancar el partido siguiente, la libreta del rival empieza con
// una parte de eso. No gasta azar. Los partidos del mundo no tienen cruces: nada cambia.

import { RECUERDO } from '../../data/adaptacionIA.js';
import { nivelDeLectura } from './ia.js';

const redondear = (x) => Number(x.toFixed(RECUERDO.decimales));

/** Copia `origen` multiplicando por `k` cada número (las tablas de golpes y zonas se recorren enteras). */
function escalar(origen, k) {
  if (typeof origen === 'number') return redondear(origen * k);
  const copia = {};
  for (const clave in origen) copia[clave] = escalar(origen[clave], k);
  return copia;
}

/** Suma a `destino` lo de `origen` multiplicado por `k`, creando las claves que falten. */
function sumarEscalado(destino, origen, k) {
  for (const clave in origen) {
    if (typeof origen[clave] === 'number') destino[clave] = (destino[clave] ?? 0) + origen[clave] * k;
    else sumarEscalado((destino[clave] ??= {}), origen[clave], k);
  }
}

/** Los puntos de una libreta de balance con el olvido ya aplicado (las celdas guardan los puntos con la unidad sin aplicar). */
function balanceNormalizado(balance) {
  const normalizar = (nodo) => {
    if (nodo && typeof nodo.g === 'number') return { g: nodo.g / balance.unidad, p: nodo.p / balance.unidad };
    const copia = {};
    for (const clave in nodo) copia[clave] = normalizar(nodo[clave]);
    return copia;
  };
  return { total: normalizar(balance.total), golpes: normalizar(balance.golpes), zonas: normalizar(balance.zonas) };
}

/** Achica todo en la misma proporción si pasa del tope, para que el recuerdo no crezca sin límite. */
function toparObservaciones(obs) {
  // Solo guarda lo que el rival lee hoy: cómo recibe el usuario (con eso elige el saque). Si más adelante lee otra cosa, se suma acá.
  const util = { cuenta: { recepciones: obs.cuenta.recepciones }, golpes: { recepciones: obs.golpes.recepciones } };
  const total = util.cuenta.recepciones;
  return total > RECUERDO.topeDeObservaciones ? escalar(util, RECUERDO.topeDeObservaciones / total) : escalar(util, 1);
}
function toparBalance(balance) {
  const total = balance.total.g + balance.total.p;
  return total > RECUERDO.topeDeBalance ? escalar(balance, RECUERDO.topeDeBalance / total) : escalar(balance, 1);
}

/**
 * Al terminar un singles del usuario: anota en su cruce con el rival lo que se vio en el partido.
 * @param {object} cruces `usuario.cruces`
 * @param {string} rivalId
 * @param {object} observacionesDelUsuario lo que mostró el usuario (su `ctx.observaciones`)
 * @param {object} balanceDelRival cómo le fue al rival (su `ctx.balance`)
 * @param {number} edad la edad del usuario ahora (para olvidar con los años)
 */
export function guardarRecuerdo(cruces, rivalId, observacionesDelUsuario, balanceDelRival, edad) {
  const ultimo = Object.values(cruces).reduce((m, c) => Math.max(m, c.recuerdo?.orden ?? 0), 0);
  cruces[rivalId].recuerdo = { orden: ultimo + 1, edad, observaciones: toparObservaciones(observacionesDelUsuario), balance: toparBalance(balanceNormalizado(balanceDelRival)) };
  // Guarda a lo sumo a los últimos rivales con los que jugó: el que no vuelve a cruzar no tiene por qué ocupar lugar en el archivo.
  const conRecuerdo = Object.entries(cruces).filter(([, c]) => c.recuerdo);
  if (conRecuerdo.length > RECUERDO.maximoDeRivales) {
    const [id] = conRecuerdo.reduce((viejo, e) => (e[1].recuerdo.orden < viejo[1].recuerdo.orden ? e : viejo));
    delete cruces[id].recuerdo;
  }
}

/**
 * Cuánto del recuerdo entra a la libreta: depende de qué tan bien lee el rival y se achica con los años que pasaron.
 * `lectura` es el factor de la dificultad (1 = como siempre; ver PARTIDO_EN_VIVO.dificultades).
 */
export function pesoDelRecuerdo(recuerdo, rival, edadDelUsuario, lectura = 1) {
  const nivel = Math.min(1, (RECUERDO.pesoMinimo + (RECUERDO.pesoMaximo - RECUERDO.pesoMinimo) * nivelDeLectura(rival)) * lectura);
  return nivel * RECUERDO.olvidoPorAnio ** Math.max(0, edadDelUsuario - recuerdo.edad);
}

/**
 * Antes de arrancar un singles: si el usuario ya jugó contra este rival, la libreta del rival empieza con una parte de lo que recuerda.
 * @param {{ jugador, ctx }} usuario el integrante que lleva cruces
 * @param {{ jugador, ctx }} rival
 * @param {number} [lectura] el factor de la dificultad del rival (1 = como siempre)
 */
export function sembrarRecuerdo(usuario, rival, lectura = 1) {
  const recuerdo = usuario.jugador.cruces?.[rival.jugador.id]?.recuerdo;
  if (!recuerdo) return;
  const peso = pesoDelRecuerdo(recuerdo, rival.jugador, usuario.jugador.edad, lectura);
  if (peso < 0.01) return;
  sumarEscalado(usuario.ctx.observaciones, recuerdo.observaciones, peso);
  sumarEscalado(rival.ctx.balance.total, recuerdo.balance.total, peso);
  sumarEscalado(rival.ctx.balance.golpes, recuerdo.balance.golpes, peso);
  sumarEscalado(rival.ctx.balance.zonas, recuerdo.balance.zonas, peso);
}
