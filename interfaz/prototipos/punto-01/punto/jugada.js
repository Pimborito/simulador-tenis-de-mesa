// Pasa los golpes del guion a una línea de tiempo: por dónde va la pelota, qué gesto hace cada uno y dónde está parado en cada momento.
import { GESTOS } from '../escena/jugador.js';
import { tramosDelGolpe, tramo, lugarEn } from './vuelo.js';

const BASE = { usuario: { x: 0.12, y: -2.15 }, rival: { x: 0.12, y: 2.2 } };
const VUELTA = 0.4; // segundos que tarda en acomodarse después de pegarle
const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mezclar = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

/**
 * @param {Array<object>} golpes los de guion.js
 * @param {{ usuario, rival }} jugadores para saber a qué altura le pega cada gesto y dónde se paran
 * @param {number} [desdeCuando] los gestos nuevos no pueden arrancar antes de este momento (cuando se eligió)
 */
export function armarJugada(golpes, jugadores, desdeCuando = 0) {
  const contacto = (g) => ({ x: g.x, y: g.y, z: jugadores[g.quien].altura(g.gesto) });
  const primero = contacto(golpes[0]);
  const tramos = [tramo({ x: primero.x + 0.02, y: primero.y + 0.03, z: primero.z - 0.02 }, primero, 0.9, 1, 'plano', { dura: 0.86, caida: 11, giro: 3, suena: 'golpe' })];
  const momentos = [];
  golpes.forEach((g, i) => {
    const t = tramos.at(-1).fin;
    tramos.at(-1).suena = 'golpe';
    tramos.at(-1).fuerza = g.velocidad / 11.5;
    momentos.push({ ...g, t });
    tramos.push(...tramosDelGolpe(g, contacto(g), golpes[i + 1] && contacto(golpes[i + 1]), t));
  });

  const caminos = {};
  for (const quien of ['usuario', 'rival']) {
    const base = jugadores[quien].pies('bloqueo', BASE[quien]);
    const suyos = momentos.filter((m) => m.quien === quien);
    const paradas = [{ t: 0, lugar: suyos[0]?.saque ? jugadores[quien].pies('bloqueo', suyos[0]) : base }];
    const gestos = [];
    for (const m of suyos) {
      const { antes, despues } = GESTOS[m.gesto];
      const lugar = jugadores[quien].pies(m.gesto, m);
      const arranca = Math.max(m.t - antes, m.t > desdeCuando ? desdeCuando : 0);
      gestos.push({ gesto: m.gesto, arranca, pega: m.t, termina: m.t + despues, antes });
      paradas.push({ t: m.t - 0.06, lugar }, { t: m.t + 0.1, lugar }, { t: m.t + 0.1 + VUELTA, lugar: mezclar(lugar, base, 0.5) });
    }
    const ultimo = momentos.at(-1);
    if (ultimo.final === 'pasa' && ultimo.quien !== quien) { // se tira a buscarla y no llega
      const pasa = lugarEn(tramos, ultimo.t + 0.42);
      const quieto = paradas.at(-1);
      paradas.push({ t: Math.max(quieto.t, ultimo.t + 0.16), lugar: quieto.lugar }, { t: ultimo.t + 0.75, lugar: { x: quieto.lugar.x + (pasa.x - quieto.lugar.x) * 0.48, y: quieto.lugar.y } });
    }
    caminos[quien] = { paradas, gestos };
  }
  return {
    tramos, momentos, dura: tramos.at(-1).fin,
    pelota: (t) => lugarEn(tramos, t),
    pies(quien, t) {
      const { paradas } = caminos[quien];
      const i = paradas.findIndex((p) => p.t > t);
      if (i <= 0) return i === 0 ? paradas[0].lugar : paradas.at(-1).lugar;
      const [a, b] = [paradas[i - 1], paradas[i]];
      return mezclar(a.lugar, b.lugar, suave((t - a.t) / (b.t - a.t)));
    },
    accion(quien, t) {
      const { gestos } = caminos[quien];
      const de = (g) => (g === 'bloqueo' ? 1 : 0);
      const actual = gestos.find((g) => t >= g.arranca && t <= g.termina);
      if (actual) return { gesto: actual.gesto, t: t < actual.pega ? ((t - actual.arranca) / (actual.pega - actual.arranca)) * actual.antes : actual.antes + t - actual.pega };
      const antes = gestos.filter((g) => g.termina < t).at(-1);
      const sigue = gestos.find((g) => g.arranca > t);
      const a = de((antes ?? sigue)?.gesto); const b = sigue ? de(sigue.gesto) : 0.5;
      const desde = antes?.termina ?? 0;
      return { gesto: null, mezcla: a + (b - a) * suave((t - desde) / Math.max(0.08, Math.min(0.3, (sigue?.arranca ?? Infinity) - desde))) };
    },
  };
}
