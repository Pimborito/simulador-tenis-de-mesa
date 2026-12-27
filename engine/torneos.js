// Torneos: piezas comunes (zonas todos contra todos, llaves de eliminación directa) y el torneo de las
// Súper Series (zonas de 3 o 4, pasan los 2 primeros a una llave). El Grand Slam (grandSlam.js) arma
// sus instancias con las mismas piezas.
// Las categorías por edad están en data/categorias.js y los cuadros de cada fecha se arman en circuito.js.
//
// Resultado de cada jugador: { id, puesto (texto), nivel }. El nivel dice hasta dónde llegó:
// 1 campeón, 2 final, 3 semifinal, 4 cuartos, 5 octavos… y los eliminados en zona siguen después de
// la última ronda de la llave (3º de zona y 4º de zona). Con el nivel se reparten los puntos de la
// Carrera de Campeones (data/ranking.js) y se desempata el ranking.

import { jugarPartido } from './partido/partido.js';
import { aplicarEfectosPartido } from './partido/efectos.js';
import { aplicarPuntosPartido } from './federacion.js';
import { registrarTriunfo } from './reputacion.js';
import { resultadoPorWO, daWOSinChances } from './wo.js';
import { CHANCES_WO } from '../data/wo.js';

/** Valor de siembra por defecto: el último ranking publicado. */
export function siembraFederacion(jugador) {
  return jugador.federacion?.puntosPublicados ?? jugador.elo;
}

/**
 * Crea la función que juega un partido de un torneo: simula (o deja jugar a la interfaz), aplica
 * efectos y puntos de ranking, y lo anota en la lista de partidos. Los W.O. (ausentes de la fecha o
 * quien da W.O. sin chances en su último partido de zona) no se juegan: el que se presentó gana con
 * sets 11-0 y suma sus puntos; el ausente resta, salvo con certificado. Sin efectos sobre el estado.
 * @param {object} op
 * @param {string|null} op.competencia clave de COEFICIENTES_COMPETENCIA, o null si no suma al ranking
 * @param {function} [op.jugarPartidoDe] (jugadorA, jugadorB, info) => resultado | null (null = simular). En los dobles y el mixto (v0.86.0, engine/equipos/serie.js y
 *   engine/nacional/sistemaFatm.js) recibe las dos parejas en vez de los dos jugadores y `info.modalidad` ('dobles' | 'mixto'); en una serie de equipos, también `info.serie` (ver jugarSerie). Si el usuario tiene un plan táctico llega en `info.plan`, y el resultado lo devuelve en `planDelUsuario` (engine/carrera/planTactico.js)
 * @param {Map} [op.ausencias] id => { motivo, certificado, partidos } (ver ausenciasDeLaFecha); se descuentan
 *   los partidos perdidos de quien llegó tarde
 * @param {function} [op.decidirAbandono] para el jugador del usuario, ver jugarPartido
 * @param {function} [op.puntuar] (ganador, perdedor, { restaAlPerdedor }) => void, para un ranking propio
 *   (por ejemplo el rating del TMT); por defecto, el de la federación si hay competencia
 * @param {string} [op.ambito] ámbito de la reputación en el que cuenta ganarle a un famoso (ver engine/reputacion.js)
 * @returns {function(a, b, ronda, opciones?): ganador}
 *   opciones: { mejorDe = 5, sinChances: ids de quienes ya no pueden pasar la zona }
 */
export function crearFuncionJugar({ azar, nombre, partidos, competencia = null, importante = false, jugarPartidoDe, ausencias = new Map(), decidirAbandono, puntuar, ambito = 'local' }) {
  const puntuarPartido = puntuar ?? (competencia ? (g, p, op) => aplicarPuntosPartido(g, p, competencia, op) : null);
  const ausenciaEn = (j) => {
    const a = ausencias.get(j.id);
    return a && a.partidos > 0 ? a : null;
  };
  return (a, b, ronda, { mejorDe = 5, sinChances = [] } = {}) => {
    const wo = woDelPartido(a, b, ausenciaEn, sinChances, azar);
    let r;
    if (wo) {
      r = resultadoPorWO(a, b, wo.ganador, mejorDe, wo.ausencia);
      for (const j of [a, b]) { const aus = ausencias.get(j.id); if (aus) aus.partidos -= 1; }
    } else {
      r = jugarPartidoDe?.(a, b, { ronda, nombre, mejorDe, decidirAbandono }) ?? jugarPartido({ jugadorA: a, jugadorB: b, azar, mejorDe, decidirAbandono });
      aplicarEfectosPartido(r, a, b, { importante });
      registrarTriunfo(r.ganador === 0 ? a : b, r.ganador === 0 ? b : a, ambito);
      if (r.abandono) retirarDelTorneo(r.ganador === 0 ? b : a, ausencias, azar);
    }
    if (puntuarPartido && !(wo?.ambos)) {
      const [ganador, perdedor] = r.ganador === 0 ? [a, b] : [b, a];
      puntuarPartido(ganador, perdedor, { restaAlPerdedor: !r.wo?.certificado });
    }
    partidos.push({ ronda, aId: a.id, bId: b.id, ganadorId: r.ganadorId, sets: r.sets, wo: r.wo ?? null, abandono: r.abandono ?? null, ...(r.planDelUsuario ? { planDelUsuario: r.planDelUsuario } : {}) });
    return r.ganador === 0 ? a : b;
  };
}

/**
 * Quien abandonó lesionado da W.O. en lo que le queda del torneo. No cuenta como ausente de toda la fecha
 * (jugó), así que sus partidos jugados valen como siempre.
 */
function retirarDelTorneo(jugador, ausencias, azar) {
  // Un número finito (no Infinity): Infinity es "faltó a toda la fecha" (ver marcarAusentes).
  ausencias.set(jugador.id, { motivo: 'lesion', certificado: azar.chance(CHANCES_WO.certificado), partidos: 99, porAbandono: true });
}

/**
 * W.O. de un partido, si hay: { ganador (lado que se presentó), ausencia, ambos }.
 * Si faltan los dos, pasa el primero y nadie suma ni resta.
 */
function woDelPartido(a, b, ausenciaEn, sinChances, azar) {
  const ausencias = [a, b].map((j) => ausenciaEn(j) ?? (sinChances.includes(j.id) && daWOSinChances(j, azar) ? { motivo: 'sinChances', certificado: false } : null));
  if (!ausencias[0] && !ausencias[1]) return null;
  if (ausencias[0] && ausencias[1]) return { ganador: 0, ausencia: ausencias[1], ambos: true };
  const ausente = ausencias[0] ? 0 : 1;
  return { ganador: 1 - ausente, ausencia: ausencias[ausente], ambos: false };
}

/**
 * Reparte jugadores ya ordenados (mejor primero) en zonas por serpiente. Con exclusión por club:
 * en cada vuelta de la serpiente, cada jugador va a la primera zona libre de esa vuelta donde no haya
 * nadie de su club; si no hay ninguna, a la que le tocaba (pasa cuando un club tiene más jugadores
 * que zonas). Sirve también para parejas y equipos (cualquier cosa con id).
 * @param {object} [op]
 * @param {function} [op.grupoDe] (participante) => a qué grupo pertenece para la exclusión (por defecto, su
 *   club; en el Campeonato Argentino, su afiliada)
 * @returns {Array<Array>} zonas
 */
export function armarZonas(ordenados, cantidadZonas, { exclusionPorClub = true, grupoDe = (j) => j.clubId } = {}) {
  const zonas = Array.from({ length: cantidadZonas }, () => []);
  for (let inicio = 0, vuelta = 0; inicio < ordenados.length; inicio += cantidadZonas, vuelta++) {
    const libres = Array.from({ length: cantidadZonas }, (_, i) => (vuelta % 2 === 0 ? i : cantidadZonas - 1 - i));
    for (const jugador of ordenados.slice(inicio, inicio + cantidadZonas)) {
      const grupo = exclusionPorClub ? grupoDe(jugador) : null;
      const sinConflicto = grupo
        ? libres.find((z) => !zonas[z].some((otro) => grupoDe(otro) === grupo))
        : undefined;
      const destino = sinConflicto ?? libres[0];
      libres.splice(libres.indexOf(destino), 1);
      zonas[destino].push(jugador);
    }
  }
  return zonas.filter((z) => z.length);
}

/**
 * Juega una zona todos contra todos, por fechas (cada uno juega un partido por fecha). Con el método del
 * círculo, en una zona de 4 queda 1 contra 4 y 2 contra 3, después 1 contra 3 y 2 contra 4, y al final
 * 1 contra 2 y 3 contra 4, como en los torneos reales.
 * Antes de la última fecha se marca a quien ya no puede pasar (puede dar W.O., ver crearFuncionJugar).
 * @param {object} [op]
 * @param {number} [op.pasan] cuántos pasan de la zona (2 en las Súper Series, 3 en el Grand Slam y el TMT)
 * @param {number} [op.mejorDe] sets de cada partido (5; 3 en el TMT)
 * @param {Array} [op.fechas] cruces de cada fecha ([[a, b], …] por fecha), si la zona tiene un orden propio
 *   (el sistema FATM); por defecto, el método del círculo
 * @returns {Array} la zona ordenada por partidos ganados (desempate por siembra)
 */
export function jugarZona(zona, jugar, nombreZona, valorSiembra = siembraFederacion, { pasan = 2, mejorDe = 5, fechas = fechasDeZona(zona) } = {}) {
  const victorias = new Map(zona.map((j) => [j.id, 0]));
  fechas.forEach((cruces, f) => {
    const esUltima = f === fechas.length - 1;
    const sinChances = esUltima ? zona.filter((j) => yaNoPasa(j, zona, victorias, pasan)).map((j) => j.id) : [];
    for (const [x, y] of cruces) {
      const g = jugar(x, y, nombreZona, { sinChances, mejorDe });
      victorias.set(g.id, victorias.get(g.id) + 1);
    }
  });
  return [...zona].sort((x, y) => victorias.get(y.id) - victorias.get(x.id) || valorSiembra(y) - valorSiembra(x));
}

/** Fechas de una zona por el método del círculo (con un lugar libre si son impares). */
function fechasDeZona(zona) {
  const lugares = zona.length % 2 ? [...zona, null] : [...zona];
  const n = lugares.length;
  const fechas = [];
  for (let f = 0; f < n - 1; f++) {
    const cruces = [];
    for (let i = 0; i < n / 2; i++) {
      const x = lugares[i];
      const y = lugares[n - 1 - i];
      if (x && y) cruces.push([x, y]);
    }
    fechas.push(cruces);
    lugares.splice(1, 0, lugares.pop()); // rota todos menos el primero
  }
  return fechas;
}

/** Ya no pasa: aunque gane su último partido, hay al menos `pasan` jugadores con más victorias. */
function yaNoPasa(j, zona, victorias, pasan) {
  const maximo = victorias.get(j.id) + 1;
  return zona.filter((o) => o !== j && victorias.get(o.id) > maximo).length >= pasan;
}

/**
 * Juega una llave de eliminación directa. Los entrantes vienen ya ubicados en su orden de cruce
 * (1 contra 2, 3 contra 4…); un lugar en null es un bye (el rival pasa sin jugar), y si son impares,
 * el último pasa sin jugar esa ronda.
 * @param {object} [op]
 * @param {number} [op.nivelInicial] nivel del campeón (1 en una llave principal; 6 en la Elite B)
 * @param {number} [op.mejorDe7Desde] cantidad de jugadores desde la que se juega al mejor de 7
 *   (4 = desde semifinales); por defecto, todo al mejor de 5
 * @param {function} [op.mejorDeSegun] (lugaresDeLaRonda) => sets de cada partido; reemplaza a mejorDe7Desde
 * @returns {{ campeon, resultados: Array<{ id, puesto, nivel }>, rondas: number }}
 *   rondas: cuántas rondas tuvo (sirve para ubicar a los eliminados en zona después de la llave)
 */
export function jugarLlave(entrantes, jugar, { nivelInicial = 1, mejorDe7Desde = 0, mejorDeSegun, sufijo = '' } = {}) {
  let ronda = [...entrantes];
  const rondas = ronda.length > 1 ? Math.ceil(Math.log2(ronda.length)) : 0;
  const resultados = [];
  let numeroRonda = 0;
  while (ronda.length > 1) {
    const nombreRonda = nombreDeRonda(ronda.length) + sufijo;
    const nivelPerdedor = nivelInicial + rondas - numeroRonda;
    const mejorDe = mejorDeSegun ? mejorDeSegun(ronda.length) : ronda.length <= mejorDe7Desde ? 7 : 5;
    const siguiente = [];
    for (let i = 0; i < ronda.length; i += 2) {
      const a = ronda[i];
      const b = ronda[i + 1];
      if (!a || !b) { siguiente.push(a ?? b ?? null); continue; }
      const g = jugar(a, b, nombreRonda, { mejorDe });
      resultados.push({ id: (g === a ? b : a).id, puesto: nombreRonda, nivel: nivelPerdedor });
      siguiente.push(g);
    }
    ronda = siguiente;
    numeroRonda++;
  }
  const campeon = ronda[0] ?? null;
  if (campeon) resultados.push({ id: campeon.id, puesto: `Campeón${sufijo}`, nivel: nivelInicial });
  return { campeon, resultados, rondas };
}

/**
 * Ordena los que pasan de zona para la llave: los de un puesto de zona contra los del otro puesto de
 * otra zona (por ejemplo, 1ros contra 2dos dados vuelta), para que no se crucen los de la misma zona.
 */
export function cruzarParaLlave(mejores, segundos) {
  const contra = [...segundos].reverse();
  const cruces = [];
  for (let i = 0; i < Math.max(mejores.length, contra.length); i++) cruces.push(mejores[i], contra[i]);
  return cruces.filter(Boolean);
}

/**
 * Torneo de una Súper Serie: zonas de 3 o 4 por serpiente (con exclusión por club), pasan los 2
 * primeros de cada zona a la llave.
 * @param {object} op
 * @param {Array} op.participantes jugadores
 * @param {object} op.azar
 * @param {string} op.nombre
 * @param {boolean} [op.importante]
 * @param {string|null} [op.competencia] clave de COEFICIENTES_COMPETENCIA si suma al ranking; null si no
 * @param {function} [op.valorSiembra] (jugador) => número para sembrar; por defecto, el último ranking publicado
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar
 * @param {Map} [op.ausencias] ver crearFuncionJugar
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ nombre, campeonId, posiciones: Array<{ id, puesto, nivel, wo? }>, partidos: Array }}
 *   wo: true si faltó a toda la fecha (ver marcarAusentes)
 */
export function jugarTorneo({ participantes, azar, nombre, importante = false, competencia = null, valorSiembra = siembraFederacion, jugarPartidoDe, ausencias = new Map(), decidirAbandono }) {
  const partidos = [];
  const jugar = crearFuncionJugar({ azar, nombre, partidos, competencia, importante, jugarPartidoDe, ausencias, decidirAbandono });

  const sembrados = [...participantes].sort((x, y) => valorSiembra(y) - valorSiembra(x));
  const zonas = armarZonas(sembrados, Math.max(1, Math.round(sembrados.length / 3.5)));
  const ordenadas = zonas.map((zona, zi) => jugarZona(zona, jugar, `Zona ${zi + 1}`, valorSiembra));

  const llave = jugarLlave(cruzarParaLlave(ordenadas.map((z) => z[0]), ordenadas.map((z) => z[1])), jugar);
  const posiciones = [...llave.resultados];
  for (const zona of ordenadas) {
    zona.slice(2).forEach((j, i) => posiciones.push({ id: j.id, puesto: `${i + 3}º de zona`, nivel: llave.rondas + 2 + i }));
  }
  posiciones.sort((a, b) => a.nivel - b.nivel);
  marcarAusentes(posiciones, ausencias);
  return { nombre, campeonId: llave.campeon.id, posiciones, partidos };
}

/**
 * Marca con wo: true a quienes faltaron a toda la fecha (no a quien solo llegó tarde): no cuentan como
 * resultado de la fecha y en la Carrera de Campeones suman el punto del W.O.
 */
export function marcarAusentes(posiciones, ausencias) {
  for (const p of posiciones) {
    const a = ausencias.get(p.id);
    if (a && a.partidos === Infinity) p.wo = true;
  }
}

export function nombreDeRonda(cantidad) {
  if (cantidad <= 2) return 'Final';
  if (cantidad <= 4) return 'Semifinal';
  if (cantidad <= 8) return 'Cuartos de final';
  if (cantidad <= 16) return 'Octavos de final';
  return `Ronda de ${2 ** Math.ceil(Math.log2(cantidad))}`;
}
