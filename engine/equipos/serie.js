// Serie entre dos equipos (Liga de Equipos, Copa de Clubes, Campeonato Argentino y ligas de Europa): los partidos del
// sistema (data/series.js). En la fase regular se juegan todos; en el play-off (y en todo el Campeonato Argentino y las
// ligas de Europa), hasta que uno gana más de la mitad. En los sistemas con reemplazos
// (Superliga), el capitán puede poner en un single a un anotado que todavía no jugó, y con la serie ya
// definida a veces mete a un chico con futuro para foguearlo (ver capitan.js).
// Cada partido suma al ranking de la federación (singles y dobles con su coeficiente), salvo en el Campeonato
// Argentino, que es de la FATM. Un equipo que no llega al mínimo de jugadores da W.O.: pierde todos los
// partidos y, si la serie suma al ranking, cada jugador presente del rival suma los puntos del W.O.
// Cómo vive cada jugador jugar en equipo pesa en sus nervios y en su estrés (REACCION_EQUIPO).

import { SISTEMAS, LISTA_BUENA_FE, PUNTOS_RANKING_WO_EQUIPO, REACCION_EQUIPO, MEJOR_DE_SERIE } from '../../data/series.js';
import { jugarPartido, jugarPartidoDobles } from '../partido/partido.js';
import { aplicarEfectosPartido, aplicarEfectosPartidoDobles } from '../partido/efectos.js';
import { registrarTriunfo } from '../reputacion.js';
import { aplicarPuntosPartido, aplicarPuntosPartidoDobles } from '../federacion.js';
import { registrarPartidoDeDobles } from '../dobles.js';
import { armarFormacion, elegirParaElSingle, pedirElDobles } from './capitan.js';
import { tieneDobles } from './sistemas.js';
import { limitar } from '../util.js';

/**
 * Ids de los que jugaron para un equipo en una lista de series (para los títulos de equipo: el plantel que lo ganó).
 * @param {Array} series las de jugarSerie (con ids de los equipos y detalle)
 */
export function integrantesDeLasSeries(series, equipoId) {
  const ids = new Set();
  for (const serie of series) {
    const lado = serie.ids?.indexOf(equipoId) ?? -1;
    if (lado < 0) continue;
    for (const d of serie.detalle) for (const id of d.ids[lado]) ids.add(id);
  }
  return [...ids];
}

/**
 * Lo que un torneo guarda de una serie: el resultado, la semana y quiénes jugaron, sin los partidos.
 * @returns {{ ids, ganador, wo, partidos, sets, tantos, jugadores: [Array<string>, Array<string>], semana: number }}
 */
export function serieParaGuardar({ ids, ganador, wo, partidos, sets, tantos, detalle }, semana) {
  return { ids, ganador, wo, partidos, sets, tantos, jugadores: ids.map((id) => integrantesDeLasSeries([{ ids, detalle }], id)), semana };
}

/**
 * Juega una serie.
 * @param {object} op
 * @param {Array} op.equipos [local, visitante] ({ id, nombre, clubId })
 * @param {Array<Array>} op.presentes jugadores anotados de cada equipo que vinieron
 * @param {string} op.sistema clave de SISTEMAS
 * @param {object} op.azar
 * @param {boolean} [op.playoff] partido importante (más nervios) y se corta al definirse
 * @param {boolean} [op.cortaAlDefinir] se deja de jugar cuando uno gana 3 (por defecto, solo en el play-off)
 * @param {boolean} [op.sumaAlRanking] suma al ranking de la federación (false en el Campeonato Argentino)
 * @param {Array<number>} [op.perfilFormador] de cada equipo, 0 a 1: chance de foguear a un chico (0 = nunca)
 * @param {Array<boolean>} [op.ordenFijo] de cada equipo, si sus presentes ya vienen en el orden de su técnico (ver armarFormacion)
 * @param {string} op.nombre para el detalle de los partidos
 * @param {function} [op.jugarPartidoDe] ver crearFuncionJugar; en los dobles recibe las dos parejas y `modalidad: 'dobles'`. En los dos casos `info.serie` es la
 *   serie en ese momento (v0.87.0): { equipos, presentes, sistema, formaciones, numero: el del partido, aGanar, cortaAlDefinir, respuestaDelCapitan, resultado }.
 *   `resultado` es el mismo objeto que devuelve esta función: trae lo jugado hasta ahí y, cuando la serie termina, el final. Es para mirar, no para tocar
 * @param {{ jugador: object, respuestas: Array }} [op.pedidoDeDobles] quien le pidió el dobles a su capitán; se anota en `respuestas` lo que le contestó
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @param {string} [op.ambito] de la reputación, para los triunfos sobre famosos ('local' en los clubes)
 * @returns {{ ids, ganador: 0|1|null, wo: 0|1|'ambos'|null, partidos: [n, n], sets: [n, n], tantos: [n, n],
 *   detalle: Array, fogueos: Array<string>, abandonos: Array<string> }}
 *   abandonos: ids de quienes abandonaron lesionados
 */
export function jugarSerie({ equipos, presentes, sistema, azar, playoff = false, cortaAlDefinir = playoff, sumaAlRanking = true, perfilFormador = [0, 0], ordenFijo = [false, false], nombre, jugarPartidoDe, decidirAbandono, pedidoDeDobles = null, ambito = 'local' }) {
  const def = SISTEMAS[sistema];
  const serie = { ids: equipos.map((e) => e.id), ganador: null, wo: null, partidos: [0, 0], sets: [0, 0], tantos: [0, 0], detalle: [], fogueos: [], abandonos: [] };

  const faltan = presentes.map((p) => p.length < LISTA_BUENA_FE[sistema].minimo);
  if (faltan[0] || faltan[1]) return serieAlWO(serie, faltan, presentes, { cantidad: def.partidos.length, cortaAlDefinir, sumaAlRanking });

  const formaciones = presentes.map((p, lado) => armarFormacion(sistema, p, { ordenFijo: ordenFijo[lado] }));
  const respuestaDelCapitan = pedidoDeDobles && tieneDobles(sistema) ? atenderElPedido(pedidoDeDobles, { equipos, presentes, sistema, formaciones, ordenFijo, nombre }) : null;
  const jugaron = [new Set(), new Set()];
  const fuera = new Set(); // los que abandonaron lesionados: pierden sus partidos que faltan
  const aGanar = Math.ceil(def.partidos.length / 2);

  for (const [i, partido] of def.partidos.entries()) {
    if (cortaAlDefinir && Math.max(...serie.partidos) >= aGanar) break;
    const decisivo = serie.partidos[0] === aGanar - 1 && serie.partidos[1] === aGanar - 1 || (cortaAlDefinir && Math.max(...serie.partidos) === aGanar - 1);
    const definida = Math.max(...serie.partidos) >= aGanar;
    const ajusteNervios = (j) => j.reaccionEquipo * REACCION_EQUIPO.nervios * (decisivo ? REACCION_EQUIPO.factorDecisivo : 1) * (playoff ? REACCION_EQUIPO.factorPlayoff : 1);

    let fogueo = null;
    const lados = partido.tipo === 'single'
      ? partido.lugares.map((lugar, lado) => {
        const titular = formaciones[lado].lugares[lugar];
        if (!partido.reemplazo) return [titular];
        const suplentes = presentes[lado].filter((j) => !jugaron[lado].has(j.id) && !fuera.has(j.id) && !esTitular(formaciones[lado], j));
        const eleccion = elegirParaElSingle({ titular, suplentes, titularAfuera: fuera.has(titular.id), definida, perfilFormador: perfilFormador[lado], azar });
        if (eleccion.fogueo) fogueo = eleccion.jugador.id;
        return [eleccion.jugador];
      })
      : formaciones.map((f) => (partido.libre ? f.pareja : partido.pareja.map((l) => f.lugares[l])));

    lados.forEach((l, lado) => l.forEach((j) => jugaron[lado].add(j.id)));
    const enSerie = { equipos, presentes, sistema, formaciones, numero: i + 1, aGanar, cortaAlDefinir, respuestaDelCapitan, resultado: serie };
    const opciones = { azar, ajusteNervios, decidirAbandono, importante: playoff, fogueo, nombre, sumaAlRanking, ambito, serie: enSerie };
    const r = jugarPartidoDeLaSerie(lados, fuera, opciones, jugarPartidoDe);
    sumarPartido(serie, r, lados);
    if (fogueo) serie.fogueos.push(fogueo);
    if (r.abandono) {
      fuera.add(r.abandono.jugadorId);
      serie.abandonos.push(r.abandono.jugadorId);
    }
  }
  serie.ganador = serie.partidos[0] > serie.partidos[1] ? 0 : 1;
  cerrarSerie(serie, presentes, playoff);
  return serie;
}

/** El capitán contesta el pedido de quien quiere jugar el dobles y, si acepta, cambia la formación de su equipo (null si no vino a la serie). */
function atenderElPedido({ jugador, respuestas }, { equipos, presentes, sistema, formaciones, ordenFijo, nombre }) {
  const lado = presentes.findIndex((p) => p.includes(jugador));
  if (lado < 0) return null;
  const { formacion, respuesta } = pedirElDobles(sistema, presentes[lado], formaciones[lado], jugador, { ordenFijo: ordenFijo[lado] });
  formaciones[lado] = formacion;
  respuestas.push({ ...respuesta, torneo: nombre, rival: equipos[1 - lado].nombre });
  return respuesta;
}

function esTitular(formacion, jugador) {
  return Object.values(formacion.lugares).includes(jugador) || formacion.pareja?.includes(jugador);
}

/** Un partido de la serie: W.O. si alguien ya abandonó; si no, se juega y (si corresponde) suma al ranking. */
function jugarPartidoDeLaSerie(lados, fuera, { azar, ajusteNervios, decidirAbandono, importante, fogueo, nombre, sumaAlRanking, ambito, serie }, jugarPartidoDe) {
  const mejorDe = MEJOR_DE_SERIE;
  const ausente = lados.map((l) => l.some((j) => fuera.has(j.id)));
  const dobles = lados[0].length === 2;
  if (ausente[0] || ausente[1]) {
    const ganador = ausente[0] ? 1 : 0;
    const set = ganador === 0 ? [11, 0] : [0, 11];
    const r = { ganador, sets: Array.from({ length: Math.ceil(mejorDe / 2) }, () => [...set]), wo: { motivo: 'lesion', certificado: true }, dobles };
    if (sumaAlRanking && !(ausente[0] && ausente[1])) puntuar(r, lados, false);
    return r;
  }
  let r;
  if (dobles) {
    r = jugarPartidoDe?.(lados[0], lados[1], { modalidad: 'dobles', ronda: 'Serie', nombre, mejorDe, ajusteNervios, decidirAbandono, serie })
      ?? jugarPartidoDobles({ parejaA: lados[0], parejaB: lados[1], azar, mejorDe, ajusteNervios, decidirAbandono });
    aplicarEfectosPartidoDobles(r, lados[0], lados[1], { importante });
    for (const pareja of lados) registrarPartidoDeDobles(pareja);
  } else {
    const [a, b] = [lados[0][0], lados[1][0]];
    r = jugarPartidoDe?.(a, b, { ronda: 'Serie', nombre, mejorDe, ajusteNervios, decidirAbandono, serie }) ?? jugarPartido({ jugadorA: a, jugadorB: b, azar, mejorDe, ajusteNervios, decidirAbandono });
    aplicarEfectosPartido(r, a, b, { importante, fogueo });
    registrarTriunfo(r.ganador === 0 ? a : b, r.ganador === 0 ? b : a, ambito);
  }
  if (sumaAlRanking) puntuar(r, lados, true);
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
  serie.detalle.push({ ids: lados.map((l) => l.map((j) => j.id)), ganador: r.ganador, sets: r.sets, wo: r.wo ?? null, ...(r.planDelUsuario ? { planDelUsuario: r.planDelUsuario } : {}) });
}

/** W.O. de un equipo (o de los dos): pierde todos los partidos; los presentes del rival suman al ranking. */
function serieAlWO(serie, faltan, presentes, { cantidad, cortaAlDefinir, sumaAlRanking }) {
  const partidos = cortaAlDefinir ? Math.ceil(cantidad / 2) : cantidad;
  if (faltan[0] && faltan[1]) {
    serie.wo = 'ambos';
    return serie;
  }
  const ganador = faltan[0] ? 1 : 0;
  serie.wo = 1 - ganador;
  serie.ganador = ganador;
  serie.partidos[ganador] = partidos;
  serie.sets[ganador] = partidos * Math.ceil(MEJOR_DE_SERIE / 2);
  serie.tantos[ganador] = serie.sets[ganador] * 11;
  if (sumaAlRanking) for (const j of presentes[ganador]) j.federacion.puntos += PUNTOS_RANKING_WO_EQUIPO;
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
