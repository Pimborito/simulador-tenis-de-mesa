// La mesa vista de arriba, dibujada en la hoja: cada golpe es una raya de lápiz y el otro va a buscarla.

import { ladoEnLaMesa } from '../../../../engine/partido/mesa.js';
import { MESA, lugarDe, recorridoDe } from '../../partido-01/lugar.js';
import { comoLlega, cuantaPresion } from '../llegada.js';
import { animar, suave } from '../tiempo.js';
import { COLORES, cruz, punta, repasada, texto, trazo } from './mano.js';
import { medidasDe } from './medidas.js';
import { dondeQueda, persona } from './persona.js';

const BORDE = MESA.largo / 2; const TINTA_DE = { usuario: COLORES.verde, rival: COLORES.roja };
const X_DE = { izquierda: -1, centro: 0, derecha: 1 }; const NOMBRE_DEL_LADO = { derecha: 'su derecha', medio: 'al medio', reves: 'su revés' };
const PICA = { corta: 0.45, media: 0.86, larga: 1.2 }; // a cuánto de la red pica del otro lado
const APRIETA = [1, 1.15, 1.35, 1.6]; const TIEMBLA = [2.2, 6, 13, 22]; // cuánto más fuerte marca el lápiz y cuánto le tiembla, según lo tenso del punto
const PARADOS = { usuario: { distancia: 0.45, lateral: 0, equilibrio: 1 }, rival: { distancia: 0.2, lateral: 0, equilibrio: 1 } };
const APARTADO = { x: 0.85, y: 0.35 }; // en dobles, a cuánto del medio y de la punta de la mesa espera el que no la juega, en metros

const FRENADO = 0.8; // en qué parte del camino se para el lápiz cuando no se sabe si entra

const parejo = medidasDe('pc');
/** El lugar de quien pega un golpe, en metros. `golpe`: uno de la cancha, con su lado y su mano. */
const lugarDelQuePega = ({ lado, mano, posicion }) => lugarDe(lado, posicion, { [lado]: mano });
/** Dónde va la marca de cada uno: siempre afuera de la mesa, para no tapar los lados. */
const lugarEn = (m, { lado, mano }, posicion) => { const l = lugarDe(lado, posicion, { [lado]: mano }); return m.enLaHoja({ x: l.x, y: Math.sign(l.y) * Math.max(BORDE + 0.05, Math.abs(l.y)) }); };
const dondeCae = (m, golpe) => { const { tramos } = recorridoDe({ ...golpe, quien: golpe.lado }, lugarDelQuePega(golpe), null); return m.enLaHoja((golpe.resultado === 'error' ? tramos[0] : tramos.at(-2)).hasta); };

/** Un punto entero en chiquito: verde si lo ganó, rojo si lo perdió. */
export function dibujito({ golpes, ganoElUsuario }) {
  const { izquierda: a, derecha: b, arriba: c, abajo: d, red } = parejo; const buenos = golpes.filter((g) => g.pelota);
  const rayas = buenos.map((g, i) => `<path d="${trazo(lugarEn(parejo, g, g.posicion), dondeCae(parejo, g), { tiembla: 0 })}" opacity="${0.35 + 0.65 * ((i + 1) / buenos.length)}"/>`).join('');
  return `<svg class="dibujito ${ganoElUsuario ? 'gana' : 'pierde'}" viewBox="14 40 300 440"><rect x="${a}" y="${c}" width="${b - a}" height="${d - c}"/><path d="M${a - 16} ${red}H${b + 16}"/><g>${rayas}</g></svg>`;
}

function mesaVacia({ izquierda: i, derecha: d, arriba: a, abajo: b, centro, red }) {
  const rayado = Array.from({ length: Math.floor((b - a - 12) / 12) }, (_, n) => { const y = a + 8 + n * 12; return `<path d="${trazo([i + 4, y + 14], [d - 4, y - 8], { tiembla: 3 })}" stroke="#2f6fb5" stroke-width="7" opacity=".12"/>`; }).join('');
  return `${rayado}${[[[i, a], [d, a]], [[d, a], [d, b]], [[d, b], [i, b]], [[i, b], [i, a]]].map(([p, q]) => repasada(p, q, COLORES.tinta, 2.6)).join('')}
    <path d="${trazo([centro, a], [centro, b])}" stroke="${COLORES.tinta}" stroke-width="1.4" opacity=".6"/>${repasada([i - 16, red], [d + 16, red], COLORES.tinta, 3.4)}`;
}
/** Los saques de antes, en lápiz: dónde le cayeron. */
const saquesViejos = (m, saques) => saques.map((s) => { const [x, y] = dondeCae(m, s); return `<circle cx="${x + (Math.random() - 0.5) * 26}" cy="${y + (Math.random() - 0.5) * 22}" r="4" stroke="${COLORES.lapiz}" stroke-width="1.6" opacity=".6"/>`; }).join('');

/** @param {object} cancha quién es quién en la mesa (cancha.js) */
export function crearPlano(svg, vista, cancha) {
  const m = medidasDe(vista); svg.setAttribute('viewBox', m.caja);
  svg.innerHTML = `<g>${mesaVacia(m)}</g>${['viejos', 'zonas', 'amague', 'rayas', 'gente', 'encima'].map((c) => `<g data-capa="${c}"></g>`).join('')}`;
  const capa = Object.fromEntries([...svg.querySelectorAll('[data-capa]')].map((g) => [g.dataset.capa, g])); let tension = 0;
  const agregar = (donde, html) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; donde.append(g); return g; };
  const escribir = ([x, y], que, color = COLORES.roja) => texto([Math.max(m.izquierda + 86, Math.min(m.derecha - 86, x)), y], que, color, 17, 'middle', -2);

  /** Traza un camino de a poco, como lo haría un lápiz. */
  async function trazar(d, color, ancho, ms, frena) {
    const g = agregar(capa.rayas, `<path d="${d}" stroke="${color}" stroke-width="${ancho}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`); const p = g.firstChild;
    const hasta = (de, a, dura) => animar(dura, (t) => { p.setAttribute('stroke-dashoffset', 1 - (de + (a - de) * suave(t))); });
    if (frena) { await hasta(0, FRENADO, ms * FRENADO); await frena(); await hasta(FRENADO, 1, ms * (1 - FRENADO)); } else await hasta(0, 1, ms);
    p.removeAttribute('stroke-dasharray');
  }
  /** Cómo está cada uno: el cuerpo y, si fue a buscar una pelota, dónde la toca, de dónde vino y cómo llegó. */
  let estan; const dibujados = [...cancha.jugadores].reverse(); // él al final, encima de todos
  const gente = () => { capa.gente.innerHTML = dibujados.map((j) => persona(j, estan[j.clave])).join(''); };
  /** Donde espera en dobles el que no la juega: de un costado (-1 o 1) y un paso atrás. */
  const aparte = ({ lado }, costado) => m.enLaHoja({ x: costado * APARTADO.x, y: (lado === 'usuario' ? -1 : 1) * (BORDE + APARTADO.y) });
  /** Antes del saque. `rueda`: en dobles, el orden de los cuatro; los dos primeros se paran a jugar y sus compañeros, a un costado. */
  function enSuLugar(rueda) {
    const espera = (j) => (rueda ? rueda.indexOf(j.clave) > 1 : cancha.dobles && j.quien !== (j.lado === 'usuario' ? 'usuario' : cancha.delLado('rival')[0].quien));
    estan = Object.fromEntries(cancha.jugadores.map((j) => [j.clave, { cuerpo: espera(j) ? aparte(j, j.lado === 'usuario' ? 1 : -1) : lugarEn(m, j, PARADOS[j.lado]) }])); gente();
  }
  /** Corre hasta donde le va a pegar a la pelota. */
  async function buscar(quien, pelota, { llega, presion }, ms) {
    const desde = estan[quien].cuerpo; const hasta = dondeQueda(pelota, desde, llega, cancha.de(quien).lado);
    await animar(ms, (t) => { const q = suave(t); estan = { ...estan, [quien]: q < 1 ? { cuerpo: desde.map((v, i) => v + (hasta[i] - v) * q), presion } : { cuerpo: hasta, pelota, desde, llega, presion } }; gente(); });
  }
  /** Después de pegarle vuelve a su lugar, o hasta donde le da el tiempo: es donde lo va a encontrar la próxima. */
  async function volver(quien, posicion, ms) {
    const { cuerpo: desde, llega } = estan[quien]; const hasta = lugarEn(m, cancha.de(quien), posicion);
    await animar(ms, (t) => { const q = suave(t); estan = { ...estan, [quien]: { cuerpo: desde.map((v, i) => v + (hasta[i] - v) * q), llega, vuelve: desde, presion: cuantaPresion(posicion) } }; gente(); });
  }
  /** En dobles, el compañero del que la va a jugar se corre para el otro lado, y el que pegó se queda donde está. */
  async function hacerLugar(quien, pelota, pego, ms) {
    estan = { ...estan, [pego]: { cuerpo: estan[pego].cuerpo } };
    const otro = cancha.delLado(cancha.de(quien).lado).find((j) => j.clave !== quien); const desde = estan[otro.clave].cuerpo; const hasta = aparte(otro, pelota[0] >= m.centro ? -1 : 1);
    await animar(ms, (t) => { const q = suave(t); estan = { ...estan, [otro.clave]: { cuerpo: desde.map((v, i) => v + (hasta[i] - v) * q) } }; gente(); });
  }
  const desdeDonde = (quien) => estan[quien].pelota ?? estan[quien].cuerpo;
  /** Por dónde de la mesa se ve cada lado del que la recibe, según con qué mano juega. */
  const xDelLado = (zona, mano) => X_DE[ladoEnLaMesa(zona, mano, false)];
  enSuLugar();

  return {
    limpiar(viejos = [], aprieta = 0, rueda = null) { tension = aprieta; for (const que of ['rayas', 'encima', 'zonas', 'amague']) capa[que].innerHTML = ''; capa.viejos.innerHTML = saquesViejos(m, viejos); enSuLugar(rueda); },

    /**
     * Dibuja un golpe: la raya hasta donde pica, el rebote punteado hasta donde la va a jugar el otro, el otro yendo a buscarla y el que le pegó volviendo a su lugar.
     * @param {{ sigue: object|null, vuelve: object|null, vuelo: number, dicho?: string, frena?: () => Promise }} op `sigue`: la posición del que la va a jugar; `vuelve`: a dónde llega a volver
     *   el que le pegó; `frena`: qué esperar con el lápiz parado a punto de llegar; `vuelo`: cuánto más lento que lo normal; `dicho`: lo que se escribe al lado
     */
    async golpe(golpe, { sigue, vuelve, vuelo, dicho, frena }) {
      for (const g of capa.rayas.children) g.setAttribute('opacity', '.28'); capa.encima.innerHTML = '';
      const { jugador: pega, para: recibe, lado } = golpe; const color = TINTA_DE[lado]; const mal = golpe.resultado === 'error';
      const desde = desdeDonde(pega); const cae = dondeCae(m, golpe); const fuerza = golpe.pelota?.velocidad ?? 0.4; const ms = (430 - 210 * fuerza) * vuelo;
      const comba = golpe.pelota?.efecto === 'lateral' ? 34 : 12 * Math.sign(cae[0] - desde[0] || 1); const pelota = sigue && !mal ? lugarEn(m, cancha.de(recibe), sigue) : null;
      if (dicho) capa.encima.innerHTML = escribir([m.centro, m.red + (lado === 'usuario' ? 34 : -22)], dicho, color);
      const corre = pelota && Promise.all([buscar(recibe, pelota, { llega: comoLlega(golpe, sigue), presion: cuantaPresion(sigue) }, ms * 1.5), cancha.dobles ? hacerLugar(recibe, pelota, pega, ms * 1.5) : vuelve && volver(pega, vuelve, ms * 1.5)]);
      await trazar(trazo(desde, cae, { comba, tiembla: TIEMBLA[tension] }), color, (2.4 + 2.8 * fuerza) * APRIETA[tension], ms, frena);
      agregar(capa.rayas, `<path d="${punta([(desde[0] + cae[0]) / 2 + comba * 0.3, (desde[1] + cae[1]) / 2], cae)}" stroke="${color}" stroke-width="${(2.6 + 1.6 * fuerza) * APRIETA[tension]}"/>`);
      if (mal) { capa.encima.insertAdjacentHTML('beforeend', cruz(cae, 9, color, 4)); return; }
      if (!pelota) return;
      agregar(capa.rayas, `<path d="${trazo(cae, pelota)}" stroke="${COLORES.lapiz}" stroke-width="2" stroke-dasharray="3 6"/>`); await corre;
      capa.encima.insertAdjacentHTML('beforeend', `<circle cx="${pelota[0]}" cy="${pelota[1]}" r="7.5" fill="#fffdf6" stroke="${COLORES.tinta}" stroke-width="2.6"/>`);
    },
    /** Dónde cae un golpe, en la pantalla. */
    enPantalla(golpe) { const [x, y] = dondeCae(m, golpe); const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()); return [p.x, p.y]; },
    /** Qué trae la pelota que espera. */
    anotar(que, golpe) { const [x, y] = dondeCae(m, golpe); capa.encima.insertAdjacentHTML('beforeend', escribir([x, y - 24], que)); },

    /** Los lados para elegir y, en puntitos, por dónde iría el golpe elegido. `mano`: la del que la recibe. `alTocar(clave)` avisa cuál. */
    zonas(zonas, elegida, pelota, mano, alTocar) {
      const [rx, ry] = m.lado;
      capa.zonas.innerHTML = zonas.map((z) => { const [x, y] = m.enLaHoja({ x: xDelLado(z.clave, mano) * 0.5, y: 0.93 }); const si = z.clave === elegida;
        return `<g data-zona="${z.clave}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${si || z.abierta ? '#ffd84a' : '#fff'}" fill-opacity="${si ? 0.75 : z.abierta ? 0.42 : 0.28}" stroke="${si ? COLORES.verde : COLORES.tinta}" stroke-width="${si ? 3.6 : 1.9}" ${si ? '' : 'stroke-dasharray="6 5"'} transform="rotate(-3 ${x} ${y})"/>${z.profe ? `<ellipse cx="${x}" cy="${y}" rx="${rx + 6}" ry="${ry + 6}" stroke="${COLORES.profe}" stroke-width="3.4" transform="rotate(4 ${x} ${y})"/>` : ''}${texto([x, y + 5], NOMBRE_DEL_LADO[z.clave], si ? COLORES.verde : COLORES.tinta, m.letra)}</g>`; }).join('');
      for (const g of capa.zonas.children) g.addEventListener('click', () => alTocar(g.dataset.zona));
      capa.amague.innerHTML = zonas.filter((z) => (elegida ? z.clave === elegida : pelota)).map((z) => `<path d="${trazo(desdeDonde('usuario'), m.enLaHoja({ x: xDelLado(z.clave, mano) * 0.42, y: PICA[pelota?.profundidad ?? 'media'] }), { comba: pelota?.efecto === 'lateral' ? 34 : 12 * xDelLado(z.clave, mano), tiembla: 0 })}" stroke="${COLORES.verde}" stroke-width="${elegida ? 4.4 : 3}" stroke-dasharray="1 10" opacity="${elegida ? 1 : 0.55}"/>`).join('');
    },
    sinZonas() { capa.zonas.innerHTML = ''; capa.amague.innerHTML = ''; },
  };
}
