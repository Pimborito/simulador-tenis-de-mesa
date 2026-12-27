// Padrones de las otras afiliadas (Santa Fe, Córdoba, Mendoza…): jugadores completos, como los del mundo, que
// se crean al empezar la partida y siguen año a año (crecen, se retiran, entran chicos nuevos). Así los rivales
// de otras provincias vuelven a cruzarse en cada Nacional. No entrenan semana a semana: una vez por año
// progresan de forma resumida (PROGRESION_PADRON) y su rating se acerca al de los jugadores de su nivel en el
// mundo, como resumen de su circuito provincial. Solo juegan los torneos nacionales de la FATM (Campeonato
// Argentino y Abierto de la República), y llegan a cada uno descansados (descansarPadrones).

import { AFILIADAS, AFILIADA_DEL_MUNDO, EDADES_PADRON, PROGRESION_PADRON } from '../../data/nacional.js';
import { ATRIBUTOS, CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { EDADES_ADULTO_QUE_EMPIEZA, parteDamas } from '../../data/poblacion.js';
import { aceleracionPorPrecocidad } from '../../data/madurez.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { crearJugador, techoMedioAlAzar, nivelGeneral, techoAlcanzable, probabilidadRetiro } from '../jugador.js';
import { factorEdad, factorTecho } from '../progresion.js';
import { crearPerfilTactico } from '../partido/ia.js';
import { limitar } from '../util.js';
import { reiniciarSemanaDeCarga } from '../carga.js';

// Pérdida anual con la edad: la misma que suma un jugador del mundo semana a semana (cierreSemanalAtributos).
const PERDIDA_ANUAL = { fisico: { desde: 29, porAnio: 0.012 * 52 }, tecnico: { desde: 38, porAnio: 0.006 * 52 } };
// Años después del retiro en que se conserva al jugador (igual que en el mundo).
const ANIOS_RETIRADO_GUARDADO = 3;

/** Afiliadas con padrón propio (todas menos la del mundo). */
export function afiliadasConPadron() {
  return Object.keys(AFILIADAS).filter((a) => a !== AFILIADA_DEL_MUNDO);
}

/** Padrones iniciales: { clave: { jugadores: [] } }. */
export function crearPadrones(azar) {
  const padrones = {};
  for (const clave of afiliadasConPadron()) {
    const { jugadores, edades } = AFILIADAS[clave];
    padrones[clave] = { jugadores: [] };
    for (let i = 0; i < jugadores; i++) {
      const edad = Number(azar.elegirPonderado(EDADES_PADRON[edades])) + azar.entero(0, 1);
      padrones[clave].jugadores.push(crearJugadorDePadron(azar, clave, edad, { aniosDeJuego: 0 }));
    }
  }
  return padrones;
}

/**
 * Un jugador de una afiliada: su techo sigue la fuerza de la afiliada.
 * @param {{ aniosDeJuego?: number, principianteAdulto?: boolean, sexo?: 'm'|'f', masTecho?: number }} op sin `sexo`, sale de la parte de damas de su edad; `masTecho`: cuánto techo tiene
 *   de más (o de menos) que los del padrón; con eso no puede ser un fenómeno
 */
export function crearJugadorDePadron(azar, afiliada, edad, { aniosDeJuego, principianteAdulto = false, sexo: elegido = null, masTecho = 0 }) {
  const { fuerza } = AFILIADAS[afiliada];
  const sexo = elegido ?? (azar.chance(parteDamas(edad, aniosDeJuego)) ? 'f' : 'm');
  const inicio = principianteAdulto
    ? { nivelBase: limitar(azar.normal(14, 4), 5, 25), techoMedio: limitar(azar.normal(45 + fuerza, 10), 25, 75), puedeSerFenomeno: false }
    : { techoMedio: techoMedioAlAzar(azar, fuerza + masTecho), ...(masTecho ? { puedeSerFenomeno: false } : {}) };
  const j = crearJugador({ azar, edad, sexo, ...inicio });
  j.afiliada = afiliada;
  j.perfilTactico = crearPerfilTactico(j, azar);
  j.dedicacion = Number(azar.elegirPonderado(PROGRESION_PADRON.dedicacion));
  j.esNpc = true;
  return j;
}

/**
 * Fin de año en los padrones: progresión resumida, rating, cumpleaños, retiros y chicos nuevos.
 * @param {object} padrones
 * @param {object} azar
 * @param {object} op
 * @param {Array} op.jugadoresDelMundo para llevar el rating de cada uno al de su nivel en el mundo
 * @param {number} op.aniosDeJuego años de partida (la parte de damas entre los chicos crece con los años)
 * @param {number} op.anio año que empieza (para guardar cuándo se retiró cada uno)
 */
export function cerrarAnioPadrones(padrones, azar, { jugadoresDelMundo, aniosDeJuego, anio }) {
  const ratingDeNivel = ajustarRatingPorNivel(jugadoresDelMundo);
  for (const [clave, padron] of Object.entries(padrones)) {
    for (const j of padron.jugadores) {
      if (j.retirado) continue;
      // Lo que entrenó en Mirandela ya lo sumó semana a semana: el año resumido cuenta solo la parte que estuvo acá.
      progresarUnAnio(j, 1 - Math.min(SEMANAS_POR_ANIO, j.semanasEnEuropaDelAnio ?? 0) / SEMANAS_POR_ANIO);
      j.semanasEnEuropaDelAnio = 0;
      if (ratingDeNivel) j.elo = Math.round(j.elo + (ratingDeNivel(nivelGeneral(j)) - j.elo) * PROGRESION_PADRON.acercamientoRating);
      j.edad += 1;
      if (azar.chance(probabilidadRetiro(j))) {
        j.retirado = true;
        j.anioRetiro = anio;
      }
    }
    padron.jugadores = padron.jugadores.filter((j) => !j.retirado || anio - j.anioRetiro < ANIOS_RETIRADO_GUARDADO);
    const activos = padron.jugadores.filter((j) => !j.retirado).length;
    for (let i = activos; i < AFILIADAS[clave].jugadores; i++) {
      const adulto = azar.chance(PROGRESION_PADRON.chanceEntraAdulto);
      const edad = adulto ? azar.entero(...EDADES_ADULTO_QUE_EMPIEZA) : azar.entero(8, 11);
      padron.jugadores.push(crearJugadorDePadron(azar, clave, edad, { aniosDeJuego, principianteAdulto: adulto }));
    }
  }
}

/**
 * Su temporada no se simula: llegan a cada torneo nacional descansados y sanos, como vienen de su circuito
 * provincial (lo que les pasó en el torneo anterior no los sigue).
 * @param {Set<string>} [vienenDeJugar] ids de los que jugaron algo esa misma semana: llegan como quedaron
 */
export function descansarPadrones(padrones, vienenDeJugar = new Set()) {
  for (const padron of Object.values(padrones)) {
    for (const j of padron.jugadores) {
      if (vienenDeJugar.has(j.id)) continue;
      Object.assign(j.estado, { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 60, lesion: null, volviendo: null });
      reiniciarSemanaDeCarga(j);
    }
  }
}

/**
 * Un año de entrenamiento resumido: sube según talento, edad y distancia al techo; baja con la edad.
 * @param {number} [parte] del año que entrenó por su cuenta (1 = todo; menos si pasó semanas en Mirandela)
 */
export function progresarUnAnio(j, parte = 1) {
  const { mejoraAnual } = PROGRESION_PADRON;
  for (const clave of CLAVES_ATRIBUTOS) {
    const categoria = ATRIBUTOS[clave].categoria;
    const actual = j.atributos[clave];
    const techo = techoAlcanzable(j, clave);
    const mejora = mejoraAnual * parte * (j.dedicacion / 3) * j.talento * aceleracionPorPrecocidad(clave, j.precocidad) *
      factorTecho(actual, techo) * factorEdad(categoria, j.edad);
    let nuevo = Math.max(actual, Math.min(techo, actual + mejora));
    const perdida = PERDIDA_ANUAL[categoria];
    if (perdida && j.edad > perdida.desde) nuevo -= (j.edad - perdida.desde) * perdida.porAnio;
    j.atributos[clave] = Math.max(1, Math.round(nuevo * 10) / 10);
  }
}

/**
 * Rating esperado según el nivel, ajustado con los jugadores del mundo que ya jugaron bastante (recta por
 * mínimos cuadrados). null si no hay datos suficientes.
 */
function ajustarRatingPorNivel(jugadores) {
  const muestra = jugadores.filter((j) => !j.retirado && j.historial.partidosJugados >= 20);
  if (muestra.length < 30) return null;
  const xs = muestra.map(nivelGeneral);
  const ys = muestra.map((j) => j.elo);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let cov = 0;
  let varx = 0;
  xs.forEach((x, i) => { cov += (x - mx) * (ys[i] - my); varx += (x - mx) ** 2; });
  const pendiente = varx ? cov / varx : 0;
  return (nivel) => my + pendiente * (nivel - mx);
}
