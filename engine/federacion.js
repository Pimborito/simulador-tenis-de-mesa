// Ranking de la federación: el ranking visible de puntos y posición que define la división de cada jugador
// y se usa para los sorteos. El nivel real de cada jugador (ELO, engine/ranking.js) sigue oculto.

import { interpolar } from './util.js';
import {
  DIVISIONES, TAMANIOS_DIVISION, RANKEADOS_REFERENCIA, PUNTAJE_INICIAL_NUEVO, DISTRIBUCION_REAL_PUNTAJES, FECHAS_PARA_INACTIVO, TABLA_PUNTOS, COEFICIENTES_COMPETENCIA, TORNEOS_PARA_DESEMPATE,
} from '../data/ranking.js';

/**
 * Datos de federación de un jugador nuevo: entra con 500 puntos en la última división
 * y no figura en el ranking hasta que juegue su primer Todo Competidor.
 * - puntos: puntaje vivo, con decimales, que se mueve partido a partido.
 * - puntosPublicados: puntaje entero del último ranking publicado; es la referencia para calcular
 *   los puntos de cada partido y para los sorteos.
 * - resultados: mejores resultados de las últimas fechas jugadas (la más reciente primero), para desempatar.
 */
export function crearFichaFederacion(puntos = PUNTAJE_INICIAL_NUEVO) {
  return {
    puntos, puntosPublicados: Math.round(puntos), posicion: null, division: 'octava',
    fechasSinJugar: 0, inactivo: true, resultados: [],
  };
}

/**
 * Puntos que mueve un partido según la tabla y el coeficiente de la competencia: devuelve { suma, resta }.
 * Se usan los puntajes del último ranking publicado, no los que van cambiando durante la fecha.
 */
export function puntosDelPartido(ganador, perdedor, competencia) {
  return puntosSegunTabla(ganador.federacion.puntosPublicados, perdedor.federacion.puntosPublicados, competencia);
}

/**
 * Aplica los puntos de un partido. Un W.O. con certificado médico no le resta al ausente (el rival suma igual).
 * @param {object} [op]
 * @param {boolean} [op.restaAlPerdedor]
 */
export function aplicarPuntosPartido(ganador, perdedor, competencia, { restaAlPerdedor = true } = {}) {
  return aplicarAPareja([ganador], [perdedor], puntosDelPartido(ganador, perdedor, competencia), restaAlPerdedor);
}

/**
 * Dobles: se promedia el puntaje de cada pareja, se busca en la tabla como si fuera un single, y los dos
 * integrantes suman o restan lo mismo (el coeficiente de la competencia de dobles ya lleva el ×0,5).
 */
export function puntosDelPartidoDobles(parejaGanadora, parejaPerdedora, competencia) {
  const promedio = (pareja) => (pareja[0].federacion.puntosPublicados + pareja[1].federacion.puntosPublicados) / 2;
  return puntosSegunTabla(promedio(parejaGanadora), promedio(parejaPerdedora), competencia);
}

export function aplicarPuntosPartidoDobles(parejaGanadora, parejaPerdedora, competencia, { restaAlPerdedor = true } = {}) {
  return aplicarAPareja(parejaGanadora, parejaPerdedora, puntosDelPartidoDobles(parejaGanadora, parejaPerdedora, competencia), restaAlPerdedor);
}

function puntosSegunTabla(pg, pp, competencia) {
  const coeficiente = COEFICIENTES_COMPETENCIA[competencia];
  if (!coeficiente) throw new Error(`Competencia desconocida: ${competencia}`);
  const tramo = TABLA_PUNTOS.find((t) => Math.abs(pg - pp) <= t.hasta);
  const valor = pg >= pp ? tramo.esperado : tramo.sorpresa;
  return { suma: valor * coeficiente.ganado, resta: valor * coeficiente.perdido };
}

function aplicarAPareja(ganadores, perdedores, { suma, resta }, restaAlPerdedor) {
  for (const g of ganadores) g.federacion.puntos += suma;
  if (restaAlPerdedor) for (const p of perdedores) p.federacion.puntos = Math.max(0, p.federacion.puntos - resta);
  return { suma, resta };
}

/**
 * Compara dos resultados de una fecha: { divisionIndice (null en torneos por edad), nivel (1 = campeón) }.
 * Entre divisiones distintas vale más la superior; si no, la mejor posición.
 */
function compararResultado(a, b) {
  if (a.divisionIndice !== null && b.divisionIndice !== null && a.divisionIndice !== b.divisionIndice) {
    return a.divisionIndice - b.divisionIndice;
  }
  if (a.divisionIndice !== null && b.divisionIndice === null) return -1;
  if (a.divisionIndice === null && b.divisionIndice !== null) return 1;
  return a.nivel - b.nivel;
}

/** Mejor resultado de un jugador entre los torneos que jugó en una fecha. */
export function mejorResultado(resultados) {
  return [...resultados].sort(compararResultado)[0];
}

/**
 * Desempate a igual puntaje (normativa 4.1.3): mejor posición en el último torneo jugado; si jugaron
 * divisiones distintas, primero el de la superior; si sigue el empate, los torneos anteriores.
 */
function desempatar(a, b) {
  const ra = a.federacion.resultados;
  const rb = b.federacion.resultados;
  for (let i = 0; i < Math.max(ra.length, rb.length); i++) {
    if (!ra[i]) return 1;
    if (!rb[i]) return -1;
    const c = compararResultado(ra[i], rb[i]);
    if (c !== 0) return c;
  }
  return 0;
}

/**
 * Después de cada fecha se guardan los resultados para el desempate. Solo las Súper Series de
 * Todo Competidor definen quién está activo (dato del usuario, 10/12/2026): quien la jugó vuelve
 * a figurar; quien no, suma una fecha sin jugar y con 2 seguidas queda inactivo (conserva el puntaje).
 * Las fechas de Menores y Maxi suman puntos pero no cambian la actividad.
 * @param {Array} jugadores todos los jugadores con ficha
 * @param {Map} jugaron id => mejor resultado de la fecha ({ divisionIndice, nivel })
 * @param {{ cuentaParaActividad: boolean }} op
 */
export function registrarFecha(jugadores, jugaron, { cuentaParaActividad }) {
  for (const j of jugadores) {
    if (j.retirado) continue;
    const f = j.federacion;
    if (jugaron.has(j.id)) f.resultados = [jugaron.get(j.id), ...f.resultados].slice(0, TORNEOS_PARA_DESEMPATE);
    if (!cuentaParaActividad) continue;
    if (jugaron.has(j.id)) {
      f.fechasSinJugar = 0;
      f.inactivo = false;
    } else {
      f.fechasSinJugar += 1;
      if (f.fechasSinJugar >= FECHAS_PARA_INACTIVO) f.inactivo = true;
    }
  }
}

/**
 * Publica el ranking: redondea los puntajes al entero más cercano y recalcula posiciones y divisiones.
 * Tamaños de división: ver tamaniosDeDivision.
 * Los inactivos no figuran: su división se calcula por puntaje con los cortes actuales,
 * para saber dónde juegan si vuelven.
 * @returns {{ cortes: Array<{ division, puntosMinimos }>, rankeados: number }}
 */
export function recalcularRanking(jugadores) {
  for (const j of jugadores) {
    if (j.retirado) continue;
    j.federacion.puntos = Math.max(0, Math.round(j.federacion.puntos));
    j.federacion.puntosPublicados = j.federacion.puntos;
  }
  const activos = jugadores
    .filter((j) => !j.retirado && !j.federacion.inactivo)
    .sort((a, b) => b.federacion.puntosPublicados - a.federacion.puntosPublicados || desempatar(a, b));
  const ultimoPuestoDe = tamaniosDeDivision(activos.length);

  const cortes = [];
  let d = 0;
  activos.forEach((j, i) => {
    while (d < DIVISIONES.length - 1 && i >= ultimoPuestoDe[d]) d++;
    const division = DIVISIONES[d];
    j.federacion.posicion = i + 1;
    j.federacion.division = division;
    const ultimo = cortes[cortes.length - 1];
    if (!ultimo || ultimo.division !== division) cortes.push({ division, puntosMinimos: j.federacion.puntosPublicados });
    else ultimo.puntosMinimos = j.federacion.puntosPublicados;
  });

  for (const j of jugadores) {
    if (j.retirado || !j.federacion.inactivo) continue;
    j.federacion.posicion = null;
    const corte = cortes.find((c) => j.federacion.puntosPublicados >= c.puntosMinimos);
    j.federacion.division = corte?.division ?? 'octava';
  }
  return { cortes, rankeados: activos.length };
}

/**
 * Último puesto (sin incluir) de cada división, en el orden de DIVISIONES.
 * Honor tiene siempre 24. Si hay menos rankeados que en el ranking real, las demás divisiones
 * (menos 8va, que es el resto) se achican en proporción; con más, quedan con su tamaño real.
 */
export function tamaniosDeDivision(rankeados) {
  const fijosReales = RANKEADOS_REFERENCIA - TAMANIOS_DIVISION.honor;
  const escala = Math.min(1, Math.max(0, rankeados - TAMANIOS_DIVISION.honor) / fijosReales);
  const limites = [];
  let acumulado = 0;
  for (const division of DIVISIONES) {
    const tamanio = TAMANIOS_DIVISION[division];
    if (tamanio === null) acumulado = Infinity;
    else acumulado += division === 'honor' ? tamanio : Math.round(tamanio * escala);
    limites.push(acumulado);
  }
  return limites;
}

/**
 * Puntajes del mundo inicial: los jugadores que ya compiten se ordenan por nivel y cada uno recibe
 * el puntaje del lugar equivalente en la distribución real (con una pequeña variación).
 * Los que todavía no compiten conservan el puntaje de entrada y quedan inactivos.
 */
export function asignarPuntajesIniciales(compitiendo, nivelDe, azar) {
  const orden = [...compitiendo].sort((a, b) => nivelDe(b) - nivelDe(a));
  orden.forEach((jugador, i) => {
    const percentil = orden.length > 1 ? (i / (orden.length - 1)) * 100 : 50;
    const base = interpolar(DISTRIBUCION_REAL_PUNTAJES, percentil);
    jugador.federacion.puntos = Math.max(0, Math.round(base * (1 + azar.normal(0, 0.03))));
    jugador.federacion.inactivo = false;
  });
}

/** División inmediata superior (la que se puede jugar además de la propia), o null en Honor. */
export function divisionSuperior(division) {
  const i = DIVISIONES.indexOf(division);
  return i > 0 ? DIVISIONES[i - 1] : null;
}
