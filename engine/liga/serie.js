// Serie entre dos equipos de la Liga: 5 partidos según el sistema de la categoría (data/liga.js).
// En la fase regular se juegan los 5; en el play-off, hasta que uno gana 3.
// Cada partido suma al ranking (singles y dobles con su coeficiente). Un equipo que no llega al mínimo de
// jugadores da W.O.: pierde todos los partidos y cada jugador presente del rival suma los puntos del W.O.
// Cómo vive cada jugador jugar en equipo pesa en sus nervios y en su estrés (REACCION_EQUIPO).

import { SISTEMAS, SISTEMA_DE_CATEGORIA, LISTA_BUENA_FE, PUNTOS_RANKING_WO_EQUIPO, REACCION_EQUIPO, FORMATO_LIGA } from '../../data/liga.js';
import { jugarPartido, jugarPartidoDobles } from '../partido/partido.js';
import { aplicarEfectosPartido, aplicarEfectosPartidoDobles } from '../partido/efectos.js';
import { aplicarPuntosPartido, aplicarPuntosPartidoDobles } from '../federacion.js';
import { registrarPartidoDeDobles } from '../dobles.js';
import { armarFormacion } from './capitan.js';
import { limitar } from '../util.js';

/**
 * Juega una serie.
 * @param {object} op
 * @param {Array} op.equipos [local, visitante]
 * @param {Array<Array>} op.presentes jugadores que vinieron de cada equipo
 * @param {object} op.azar
 * @param {boolean} [op.playoff]
 * @param {string} op.nombre para el detalle de los partidos
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar (solo singles)
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ ids, ganador: 0|1|null, wo: 0|1|'ambos'|null, partidos: [n, n], sets: [n, n], tantos: [n, n], detalle: Array }}
 */
export function jugarSerie({ equipos, presentes, azar, playoff = false, nombre, jugarPartidoDe, decidirAbandono }) {
  const categoria = equipos[0].categoria;
  const sistema = SISTEMA_DE_CATEGORIA[categoria];
  const def = SISTEMAS[sistema];
  const serie = { ids: equipos.map((e) => e.id), ganador: null, wo: null, partidos: [0, 0], sets: [0, 0], tantos: [0, 0], detalle: [] };

  const faltan = presentes.map((p) => p.length < LISTA_BUENA_FE[sistema].minimo);
  if (faltan[0] || faltan[1]) return serieAlWO(serie, faltan, presentes, playoff);

  const formaciones = presentes.map((p) => armarFormacion(sistema, p));
  const fuera = new Set(); // los que abandonaron lesionados: pierden sus partidos que faltan
  const aGanar = Math.ceil(def.partidos.length / 2);

  for (const partido of def.partidos) {
    if (playoff && Math.max(...serie.partidos) >= aGanar) break;
    const decisivo = serie.partidos[0] === aGanar - 1 && serie.partidos[1] === aGanar - 1 || (playoff && Math.max(...serie.partidos) === aGanar - 1);
    const ajusteNervios = (j) => j.reaccionEquipo * REACCION_EQUIPO.nervios * (decisivo ? REACCION_EQUIPO.factorDecisivo : 1) * (playoff ? REACCION_EQUIPO.factorPlayoff : 1);
    const opciones = { azar, ajusteNervios, decidirAbandono, mejorDe: FORMATO_LIGA.mejorDe, importante: playoff, nombre };

    const lados = partido.tipo === 'single'
      ? partido.lugares.map((lugar, lado) => [formaciones[lado].lugares[lugar]])
      : formaciones.map((f) => (partido.libre ? f.pareja : partido.pareja.map((l) => f.lugares[l])));

    const r = jugarPartidoDeLaSerie(lados, fuera, opciones, jugarPartidoDe);
    sumarPartido(serie, r, lados);
    if (r.abandono) fuera.add(r.abandono.jugadorId);
  }
  serie.ganador = serie.partidos[0] > serie.partidos[1] ? 0 : 1;
  cerrarSerie(serie, presentes, playoff);
  return serie;
}

/** Un partido de la serie: W.O. si alguien ya abandonó; si no, se juega y suma al ranking. */
function jugarPartidoDeLaSerie(lados, fuera, { azar, ajusteNervios, decidirAbandono, mejorDe, importante, nombre }, jugarPartidoDe) {
  const ausente = lados.map((l) => l.some((j) => fuera.has(j.id)));
  const dobles = lados[0].length === 2;
  if (ausente[0] || ausente[1]) {
    const ganador = ausente[0] ? 1 : 0;
    const set = ganador === 0 ? [11, 0] : [0, 11];
    const r = { ganador, sets: Array.from({ length: Math.ceil(mejorDe / 2) }, () => [...set]), wo: { motivo: 'lesion', certificado: true }, dobles };
    if (!(ausente[0] && ausente[1])) puntuar(r, lados, false);
    return r;
  }
  let r;
  if (dobles) {
    r = jugarPartidoDobles({ parejaA: lados[0], parejaB: lados[1], azar, mejorDe, ajusteNervios, decidirAbandono });
    aplicarEfectosPartidoDobles(r, lados[0], lados[1], { importante });
    for (const pareja of lados) registrarPartidoDeDobles(pareja);
  } else {
    const [a, b] = [lados[0][0], lados[1][0]];
    r = jugarPartidoDe?.(a, b, { ronda: 'Serie', nombre }) ?? jugarPartido({ jugadorA: a, jugadorB: b, azar, mejorDe, ajusteNervios, decidirAbandono });
    aplicarEfectosPartido(r, a, b, { importante });
  }
  puntuar(r, lados, true);
  return r;
}

function puntuar(r, lados, restaAlPerdedor) {
  const [ganadores, perdedores] = r.ganador === 0 ? lados : [lados[1], lados[0]];
  if (ganadores.length === 2) aplicarPuntosPartidoDobles(ganadores, perdedores, 'ligaDobles', { restaAlPerdedor });
  else aplicarPuntosPartido(ganadores[0], perdedores[0], 'ligaIndividual', { restaAlPerdedor });
}

function sumarPartido(serie, r, lados) {
  serie.partidos[r.ganador] += 1;
  for (const [a, b] of r.sets) {
    serie.sets[a > b ? 0 : 1] += 1;
    serie.tantos[0] += a;
    serie.tantos[1] += b;
  }
  serie.detalle.push({ ids: lados.map((l) => l.map((j) => j.id)), ganador: r.ganador, sets: r.sets, wo: r.wo ?? null });
}

/** W.O. de un equipo (o de los dos): pierde todos los partidos; los presentes del rival suman al ranking. */
function serieAlWO(serie, faltan, presentes, playoff) {
  const partidos = playoff ? 3 : 5;
  if (faltan[0] && faltan[1]) {
    serie.wo = 'ambos';
    return serie;
  }
  const ganador = faltan[0] ? 1 : 0;
  serie.wo = 1 - ganador;
  serie.ganador = ganador;
  serie.partidos[ganador] = partidos;
  serie.sets[ganador] = partidos * Math.ceil(FORMATO_LIGA.mejorDe / 2);
  serie.tantos[ganador] = serie.sets[ganador] * 11;
  for (const j of presentes[ganador]) j.federacion.puntos += PUNTOS_RANKING_WO_EQUIPO;
  return serie;
}

/**
 * Después de la serie: a cada uno le pesa (o lo alivia) haber jugado para el equipo, el equipo que ganó
 * levanta el ánimo, y la reacción se va suavizando con las series.
 */
function cerrarSerie(serie, presentes, playoff) {
  const jugaron = new Set(serie.detalle.flatMap((d) => d.ids.flat()));
  presentes.forEach((grupo, lado) => {
    for (const j of grupo) {
      if (!jugaron.has(j.id)) continue;
      const reaccion = j.reaccionEquipo;
      j.estado.estres = limitar(j.estado.estres + reaccion * REACCION_EQUIPO.estresPorSerie * (playoff ? REACCION_EQUIPO.factorPlayoff : 1));
      j.estado.animo = limitar(j.estado.animo + (serie.ganador === lado ? 2 : -1));
      j.reaccionEquipo = Math.round((reaccion - Math.sign(reaccion) * Math.min(Math.abs(reaccion), REACCION_EQUIPO.suavizadoPorSerie)) * 1000) / 1000;
      j.historial.seriesEnEquipo += 1;
    }
  });
}
