// La mesa vista de arriba, dibujada en la hoja: de metros a la hoja, y cada golpe como una raya de lápiz.

import { MESA, lugarDe, recorridoDe } from '../../../../interfaz/prototipos/partido-01/lugar.js';
import { comoLlega } from '../llegada.js';
import * as sonido from '../sonido.js';
import { animar, suave } from '../tiempo.js';
import { COLORES, cruz, punta, repasada, texto, trazo } from './mano.js';
import { dondeQueda, persona } from './persona.js';

export const HOJA = '0 0 328 520';
const [IZQ, DER, ARRIBA, ABAJO] = [30, 298, 62, 458]; const BORDE = MESA.largo / 2; const AFUERA = 30; // cuánto ocupa un metro fuera de la mesa
const MANOS = { usuario: 'diestra', rival: 'diestra' }; const LADO_DE = { derecha: -1, medio: 0, reves: 1 };
const TINTA_DE = { usuario: COLORES.verde, rival: COLORES.roja };

/** De metros (los de lugar.js) a la hoja. Lo de afuera de la mesa va apretado para que entre. */
export function enLaHoja({ x, y }) {
  const dentro = Math.max(-BORDE, Math.min(BORDE, y)); const sobra = y - dentro;
  return [(IZQ + DER) / 2 + x * ((DER - IZQ) / MESA.ancho), ARRIBA + ((BORDE - dentro) / MESA.largo) * (ABAJO - ARRIBA) - sobra * AFUERA - Math.sign(sobra) * 13];
}
/** Dónde va la marca de cada uno: siempre afuera de la mesa, para no tapar los lados. */
const lugarEn = (quien, posicion) => { const l = lugarDe(quien, posicion ?? { distancia: 0.3, lateral: 0, equilibrio: 1 }, MANOS); return enLaHoja({ x: l.x, y: Math.sign(l.y) * Math.max(BORDE + 0.05, Math.abs(l.y)) }); };

export function mesaVacia() {
  const [a, b, c, d] = [[IZQ, ARRIBA], [DER, ARRIBA], [DER, ABAJO], [IZQ, ABAJO]]; const red = (ARRIBA + ABAJO) / 2; const medio = (IZQ + DER) / 2;
  const rayado = Array.from({ length: 32 }, (_, i) => { const y = ARRIBA + 8 + i * 12; return `<path d="${trazo([IZQ + 4, y + 14], [DER - 4, y - 8], { tiembla: 3 })}" stroke="#2f6fb5" stroke-width="7" opacity=".12"/>`; }).join('');
  return `${rayado}${repasada(a, b, COLORES.tinta, 2.6)}${repasada(b, c, COLORES.tinta, 2.6)}${repasada(c, d, COLORES.tinta, 2.6)}${repasada(d, a, COLORES.tinta, 2.6)}
    <path d="${trazo([medio, ARRIBA], [medio, ABAJO])}" stroke="${COLORES.tinta}" stroke-width="1.4" opacity=".6"/>${repasada([IZQ - 16, red], [DER + 16, red], COLORES.tinta, 3.4)}`;
}

/** Los saques de antes, en lápiz: dónde le cayeron. */
export const saquesViejos = (saques) => saques.map((s) => { const [r] = recorridoDe(s, { ...lugarDe('rival', s.posicion, MANOS) }, null).tramos.slice(1); const [x, y] = enLaHoja(r.hasta); return `<circle cx="${x + (Math.random() - 0.5) * 26}" cy="${y + (Math.random() - 0.5) * 22}" r="4" stroke="${COLORES.lapiz}" stroke-width="1.6" opacity=".6"/>`; }).join('');

/** Las rayas de un punto entero, para dibujarlo de una vez y en chico. */
export const rayasDe = (golpes) => golpes.filter((g) => g.pelota).map((g, i, todos) => { const a = lugarEn(g.quien, g.posicion); const { tramos } = recorridoDe(g, lugarDe(g.quien, g.posicion, MANOS), null); const b = enLaHoja(tramos.at(-2).hasta); return `<path d="${trazo(a, b, { tiembla: 0 })}" stroke="${TINTA_DE[g.quien]}" opacity="${0.35 + 0.65 * ((i + 1) / todos.length)}"/>`; }).join('');

export function crearPlano(svg) {
  svg.innerHTML = `<g>${mesaVacia()}</g><g data-capa="viejos"></g><g data-capa="zonas"></g><g data-capa="rayas"></g><g data-capa="gente"></g><g data-capa="encima"></g>`;
  const capa = Object.fromEntries([...svg.querySelectorAll('[data-capa]')].map((g) => [g.dataset.capa, g]));
  const agregar = (donde, html) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; donde.append(g); return g; };

  /** Traza un camino de a poco, como lo haría un lápiz. */
  async function trazar(d, color, ancho, ms) {
    const g = agregar(capa.rayas, `<path d="${d}" stroke="${color}" stroke-width="${ancho}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`); const p = g.firstChild; sonido.lapiz(ms / 1000);
    await animar(ms, (t) => { p.setAttribute('stroke-dashoffset', 1 - suave(t)); }); p.removeAttribute('stroke-dasharray'); return g;
  }
  /** Cómo está cada uno: el cuerpo y, si fue a buscar una pelota, dónde la toca, de dónde vino y cómo llegó. */
  const parado = (quien, posicion) => ({ cuerpo: lugarEn(quien, posicion) });
  let estan = { usuario: parado('usuario'), rival: parado('rival') };
  const gente = () => { capa.gente.innerHTML = persona('rival', estan.rival) + persona('usuario', estan.usuario); };
  /** Corre hasta donde le va a pegar a la pelota. */
  async function buscar(quien, pelota, llega, ms) {
    const desde = estan[quien].cuerpo; const hasta = dondeQueda(pelota, desde, llega, quien);
    await animar(ms, (t) => { const q = suave(t); estan = { ...estan, [quien]: q < 1 ? { cuerpo: desde.map((v, i) => v + (hasta[i] - v) * q) } : { cuerpo: hasta, pelota, desde, llega } }; gente(); });
  }
  gente();

  return {
    limpiar(viejos = []) {
      for (const que of ['rayas', 'encima', 'zonas']) capa[que].innerHTML = ''; capa.viejos.innerHTML = saquesViejos(viejos);
      estan = { usuario: parado('usuario', { distancia: 0.45, lateral: 0, equilibrio: 1 }), rival: parado('rival', { distancia: 0.2, lateral: 0, equilibrio: 1 }) }; gente();
    },

    /** Dibuja un golpe: la raya hasta donde pica, el rebote punteado hasta donde la va a jugar el otro, y el otro yendo a buscarla. */
    async golpe(golpe, { sigue, rapido }) {
      for (const g of capa.rayas.children) g.setAttribute('opacity', '.28'); capa.encima.innerHTML = '';
      const recibe = golpe.quien === 'usuario' ? 'rival' : 'usuario'; const color = TINTA_DE[golpe.quien]; const { tramos } = recorridoDe(golpe, lugarDe(golpe.quien, golpe.posicion, MANOS), null);
      const mal = golpe.resultado === 'error'; const desde = estan[golpe.quien].pelota ?? estan[golpe.quien].cuerpo; const cae = enLaHoja(mal ? tramos[0].hasta : tramos.at(-2).hasta); const fuerza = golpe.pelota?.velocidad ?? 0.4; const ms = rapido ? 110 : 430 - 210 * fuerza;
      const comba = golpe.pelota?.efecto === 'lateral' ? 34 : 12 * Math.sign(cae[0] - desde[0] || 1); const pelota = sigue && !mal ? lugarEn(recibe, sigue) : null;
      const corre = pelota && buscar(recibe, pelota, comoLlega(golpe), ms * 1.5);
      await trazar(trazo(desde, cae, { comba }), color, 2.4 + 2.8 * fuerza, ms); agregar(capa.rayas, `<path d="${punta([(desde[0] + cae[0]) / 2 + comba * 0.3, (desde[1] + cae[1]) / 2], cae)}" stroke="${color}" stroke-width="${2.6 + 1.6 * fuerza}"/>`);
      if (mal) { capa.encima.innerHTML = cruz(cae, 9, color, 4); return; }
      if (!pelota) return;
      agregar(capa.rayas, `<path d="${trazo(cae, pelota)}" stroke="${COLORES.lapiz}" stroke-width="2" stroke-dasharray="3 6"/>`); await corre;
      capa.encima.innerHTML = `<circle cx="${pelota[0]}" cy="${pelota[1]}" r="7.5" fill="#fffdf6" stroke="${COLORES.tinta}" stroke-width="2.6"/>`;
    },
    /** Qué trae la pelota que espera. */
    anotar(que, golpe) {
      const { tramos } = recorridoDe(golpe, lugarDe(golpe.quien, golpe.posicion, MANOS), null); const [x, y] = enLaHoja(tramos.at(-2).hasta);
      capa.encima.insertAdjacentHTML('beforeend', texto([Math.max(118, Math.min(210, x)), y - 24], que, COLORES.roja, 17, 'middle', -2));
    },

    /** Los tres lados para elegir. `alTocar(clave)` avisa cuál. */
    zonas(zonas, elegida, alTocar) {
      capa.zonas.innerHTML = zonas.map((z) => { const [x, y] = enLaHoja({ x: LADO_DE[z.clave] * 0.5, y: 0.93 }); const si = z.clave === elegida;
        return `<g data-zona="${z.clave}"><ellipse cx="${x}" cy="${y}" rx="40" ry="31" fill="${si || z.abierta ? '#ffd84a' : '#fff'}" fill-opacity="${si ? 0.75 : z.abierta ? 0.42 : 0.28}" stroke="${si ? COLORES.verde : COLORES.tinta}" stroke-width="${si ? 3.6 : 1.9}" ${si ? '' : 'stroke-dasharray="6 5"'} transform="rotate(-3 ${x} ${y})"/>${texto([x, y + 5], { derecha: 'su derecha', medio: 'al medio', reves: 'su revés' }[z.clave], si ? COLORES.verde : COLORES.tinta, 13.5)}</g>`; }).join('');
      for (const g of capa.zonas.children) g.addEventListener('click', () => alTocar(g.dataset.zona));
    },
    sinZonas() { capa.zonas.innerHTML = ''; },
  };
}
