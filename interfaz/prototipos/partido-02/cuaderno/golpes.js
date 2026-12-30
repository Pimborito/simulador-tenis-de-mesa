// Los golpes para elegir: en columnas, por lo que se busca, y cada uno con la pelota dibujada de costado (de dónde sale, por dónde pasa y dónde pica). Casi no hay que leer.

import { SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO } from '../../../../data/golpes.js';
import { COLORES, cruz } from './mano.js';

const DE_LA_FASE = { saque: SAQUES_DETALLADOS, recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };
/** La pelota que deja un golpe. */
export const pelotaDe = (fase, clave) => DE_LA_FASE[fase][clave].pelota;

const POR_LO_QUE_BUSCA = { atacar: 'Atacar', seguir: 'Seguir', aguantar: 'Aguantar' };
const POR_EL_LARGO = { corta: 'Cortos', media: 'A media mesa', larga: 'Largos' };
/** Qué se busca con cada golpe; los que no están son para aguantar. */
const BUSCA = {
  recepcion: { atacar: ['top', 'flip', 'banana', 'contraataque'], seguir: ['tocarCorto', 'empujarLargo'] },
  tercera: { atacar: ['atacarFuerte', 'flip', 'banana'], seguir: ['topSeguro', 'salidaConEfecto', 'colocar'] },
  peloteo: { atacar: ['ataque', 'contraataque', 'remate', 'topDePotencia', 'flip', 'banana'], seguir: ['top', 'salidaConEfecto', 'bloqueoActivo', 'corteAgresivo'] },
};
export const columnaDe = (fase, clave) => (fase === 'saque' ? pelotaDe(fase, clave).profundidad : BUSCA[fase].atacar.includes(clave) ? 'atacar' : BUSCA[fase].seguir.includes(clave) ? 'seguir' : 'aguantar');

/** El camino de cada golpe: de dónde sale, a dónde tira la curva y dónde pica. Exagerado, para distinguirlos de un vistazo. */
const CAMINOS = {
  ataque: [14, 12, 56, 10, 99], atacarFuerte: [14, 12, 56, 10, 99], contraataque: [20, 17, 60, 9, 100], remate: [14, -5, 50, 8, 90], topDePotencia: [0, 22, 46, -12, 99], top: [14, 20, 58, -6, 95], topSeguro: [14, 20, 58, -8, 94],
  salidaConEfecto: [14, 19, 60, -13, 87], bloqueoActivo: [24, 14, 56, 13, 90], corteAgresivo: [6, 8, 64, 7, 96], bloqueo: [24, 15, 52, 12, 78], bloqueoRecepcion: [24, 15, 52, 12, 80], corte: [0, 10, 58, -4, 96], cortePesado: [6, 10, 58, -8, 97],
  globo: [0, 20, 52, -34, 97], toqueCorto: [30, 20, 56, 10, 72], tocarCorto: [30, 20, 56, 10, 72], empujarLargo: [26, 19, 60, 6, 96], colocar: [22, 16, 58, 6, 82], flip: [32, 19, 58, 6, 84], banana: [32, 21, 60, -6, 84],
};
const PICA = { corta: 74, media: 84, larga: 100 }; const FRENTE = { rasante: 11, media: 5, alta: -6 };
/** El saque pica primero del lado propio. */
const caminoDelSaque = ({ profundidad, altura, velocidad }) => { const propio = profundidad === 'larga' ? 27 : 40; return `M8 12Q${propio - 9} 13 ${propio} 25Q64 ${FRENTE[altura] + 4 * velocidad} ${PICA[profundidad]} 25${profundidad === 'corta' ? 'Q81 13 88 25' : ''}`; };

/** Para qué lado gira una pelota que va hacia la derecha: con topspin como las agujas del reloj, cortada al revés y lateral sobre sí misma. */
const GIROS = { topeado: 'M4 -5a5 5 0 1 0 2 5M6 -8l-1 4l-4 -1', cortado: 'M-4 -5a5 5 0 1 1 -2 5M-6 -8l1 4l4 -1', lateral: 'M-6 -1a7 3 0 1 0 12 0M9 -4l-3 3l-3 -3' };
/** La flechita del efecto, centrada en su lugar. */
export const giroDibujado = (efecto, ancho = 2) => (GIROS[efecto] ? `<path d="${GIROS[efecto]}" stroke="${COLORES.roja}" stroke-width="${ancho}"/>` : '');
const PLANOS = 0.5; // con menos efecto que esto no se dibuja la flechita

export function deCostado(fase, clave) {
  const pelota = pelotaDe(fase, clave); const [x, y, cx, cy, pica] = CAMINOS[clave] ?? []; const d = fase === 'saque' ? caminoDelSaque(pelota) : `M${x} ${y}Q${cx} ${cy} ${pica} 25`;
  return `<svg class="de-costado" viewBox="0 -9 112 38"><path d="M20 26H108" stroke="${COLORES.tinta}" stroke-width="2"/><path d="M64 26V16" stroke="${COLORES.tinta}" stroke-width="2.4"/>
    <path d="${d}" stroke="${COLORES.verde}" stroke-width="${1.5 + 2.4 * pelota.velocidad}" ${pelota.velocidad < 0.3 ? 'stroke-dasharray="2 6"' : ''}/><circle cx="${x ?? 8}" cy="${y ?? 12}" r="3" fill="${COLORES.tinta}"/>
    ${pelota.intensidad >= PLANOS ? `<g transform="translate(96 1)">${giroDibujado(pelota.efecto)}</g>` : ''}</svg>`;
}

/** Lo que se da cuenta el jugador, dibujado sobre el nombre: tachado le queda mal, con tilde le queda bien y con un ojo, el rival ya se lo espera. */
export const PISTAS = {
  mal: { dicho: 'le queda mal', dibujo: '<svg class="tacha" viewBox="0 0 100 14" preserveAspectRatio="none"><path d="M1 9Q50 2 99 6"/></svg>' },
  bien: { dicho: 'le queda bien', dibujo: '<svg class="marca" viewBox="0 0 20 16"><path d="M2 9l5 5L18 2"/></svg>' },
  espera: { dicho: 'ya se lo espera', dibujo: '<svg class="marca ojo" viewBox="0 0 24 16"><path d="M1 8Q12 -3 23 8Q12 19 1 8Z"/><circle cx="12" cy="8" r="3.4"/></svg>' },
};
export const riesgoDibujado = (n) => (n ? `<em class="riesgo r${n}">${[1, 2, 3, 4, 5].map((i) => `<u class="${i <= n ? 'x' : ''}"></u>`).join('')}</em>` : '');

/** Las tres columnas. `golpes`: los de loQueSeOfrece (eleccion.js). */
export function columnas(fase, golpes, elegido) {
  const titulos = fase === 'saque' ? POR_EL_LARGO : POR_LO_QUE_BUSCA; const grupos = Object.keys(titulos).map((c) => golpes.filter((g) => columnaDe(fase, g.clave) === c)); const filas = Math.max(...grupos.map((g) => g.length));
  return `<div class="golpes filas${filas}">${Object.entries(titulos).map(([clave, titulo], i) => `<div class="columna ${clave}"><h3>${titulo}</h3>${grupos[i].map((g) => `<button data-golpe="${g.clave}" class="${g.pista ?? ''} ${g.profe ? 'del-profe' : ''} ${g.clave === elegido ? 'si' : ''}" aria-label="${g.nombre}${g.pista ? `, ${PISTAS[g.pista].dicho}` : ''}${g.profe ? ', lo que dijo el profe' : ''}">${deCostado(fase, g.clave)}<b>${g.nombre}${PISTAS[g.pista]?.dibujo ?? ''}</b>${riesgoDibujado(g.riesgo)}</button>`).join('')}</div>`).join('')}</div>`;
}

/** El detalle simple: lo que se busca con el golpe, cada cosa con su dibujo. La mesa de "mover" se ve desde arriba, con el rival marcado. */
const BUSCAR = {
  atacar: `<path d="M20 26H108M64 26V16" stroke="${COLORES.tinta}" stroke-width="2"/><path d="M8 2L94 23" stroke="${COLORES.roja}" stroke-width="4.6"/><path d="M81 13L95 23L78 25" stroke="${COLORES.roja}" stroke-width="3.4"/>`,
  asegurar: `<path d="M20 26H108M64 26V16" stroke="${COLORES.tinta}" stroke-width="2"/><path d="M10 18Q48 -19 90 23" stroke="${COLORES.verde}" stroke-width="3"/><path d="M79 21L90 24L90 12" stroke="${COLORES.verde}" stroke-width="2.6"/>`,
  mover: `<path d="M34 -6H90V34H34ZM34 14H90" stroke="${COLORES.tinta}" stroke-width="1.8"/>${cruz([45, 3], 4.5, COLORES.roja, 2.6)}<path d="M52 36Q66 26 80 4" stroke="#966000" stroke-width="3.2"/><path d="M70 7L81 3L81 15" stroke="#966000" stroke-width="2.8"/>`,
};
export const intenciones = (lista, elegida) => `<div class="intenciones">${lista.map((i) => `<button data-intencion="${i.clave}" class="${i.clave} ${i.clave === elegida ? 'si' : ''}"><svg viewBox="0 -9 112 46">${BUSCAR[i.clave]}</svg><b>${i.nombre}</b><span>${i.texto}</span></button>`).join('')}</div>`;
