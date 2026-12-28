// Dónde empieza una vida (v0.116.0): las zonas que se ofrecen al crear al jugador, los clubes de cada una y cómo le queda la plata en cada club con su
// familia. CABA se ofrece partida en tres (ZONAS_DE_CABA de data/carrera.js), solo para elegir: los viajes la siguen contando como una sola zona. Una zona
// sin club ofrece el más cercano. Funciones puras; las usan crearUsuario (engine/carrera/partida.js) y la API.

import { ZONAS_GEO, distanciaKm } from '../../data/geografia.js';
import { ARRANQUES, DE_AYUDANTE, EMPEZAR, ZONAS_DE_CABA } from '../../data/carrera.js';
import { INDEPENDENCIA } from '../../data/economia.js';
import { crearCuenta } from '../economia/cuenta.js';
import { aporteSemanal, gastoDeVida } from '../economia/familia.js';
import { cuotaDelClub, ingresoDeLaFranja, materialDeLaSemana } from '../economia/costos.js';
import { franjasDeLaCombinacion } from './estudioYTrabajo.js';

/** El club más cercano a una zona (a igual distancia, el más grande). */
export function clubMasCercano(mundo, zona) {
  return [...mundo.clubes].filter((c) => !c.cerrado).sort((a, b) => distanciaKm(zona, a.zona) - distanciaKm(zona, b.zona) || b.mesas - a.mesas)[0];
}

/** La zona del mapa de una zona que se ofrece (las de CABA son todas la misma), o null si no existe. */
export const zonaDelMapa = (clave) => (ZONAS_DE_CABA[clave] ? 'caba' : ZONAS_GEO[clave] ? clave : null);

/** Los clubes donde se puede empezar viviendo en una zona: los suyos, del que tiene más mesas al que tiene menos, o el más cercano si no hay ninguno. */
export function clubesParaEmpezar(mundo, clave) {
  const zona = zonaDelMapa(clave);
  const parte = ZONAS_DE_CABA[clave]?.zonaCopa;
  const suyos = mundo.clubes.filter((c) => !c.cerrado && c.zona === zona && (!parte || c.zonaCopa === parte)).sort((a, b) => b.mesas - a.mesas);
  return suyos.length ? suyos : [clubMasCercano(mundo, zona)];
}

/** Las zonas que se ofrecen, cada una con sus clubes: [{ clave, nombre, clubes }]. */
export function zonasParaEmpezar(mundo) {
  const { caba, ...demas } = ZONAS_GEO;
  return Object.entries({ ...ZONAS_DE_CABA, ...demas }).map(([clave, { nombre }]) => ({ clave, nombre, clubes: clubesParaEmpezar(mundo, clave) }));
}

/**
 * El club donde empieza: el que eligió, que tiene que ser de su zona, o el que le toca.
 * @returns {{ zona: string, club: object }} la zona del mapa y el club
 */
export function dondeEmpieza(mundo, clave, clubId = null) {
  const zona = zonaDelMapa(clave);
  if (!zona) throw new Error(`Zona desconocida: ${clave}`);
  const clubes = clubesParaEmpezar(mundo, clave);
  const club = clubId ? clubes.find((c) => c.id === clubId) : clubes[0];
  if (!club) throw new Error('Ese club no es de la zona elegida');
  return { zona, club };
}

/** La edad con la que empieza (de grande y de ayudante, la que elija desde la mínima). */
export function edadParaEmpezar(arranque, edad) {
  const { edad: minima, edadMaxima = Infinity } = ARRANQUES[arranque];
  return arranque === 'deGrande' || arranque === DE_AYUDANTE.arranque ? Math.min(edadMaxima, Math.max(minima, edad ?? minima)) : minima;
}

/** Con qué trabajo empieza: de grande ya se mantiene, medio día mientras su familia todavía lo ayuda y después completo. */
export const trabajoAlEmpezar = (arranque, edad) => (arranque !== 'deGrande' ? 'nada' : edadParaEmpezar(arranque, edad) < INDEPENDENCIA.hastaEdad ? 'medio' : 'completo');

/** La cuenta con la que empieza: la de su familia y, de grande o de ayudante, lo que lleva ahorrado (menos si su pasado lo dice). */
export const cuentaParaEmpezar = (arranque, { familia, anio, indice = 1, pasado }) =>
  crearCuenta({ familia, anio, indice, ahorros: ahorrosParaEmpezar(arranque, pasado) });
export const ahorrosParaEmpezar = (arranque, pasado) => DE_AYUDANTE.pasados[pasado]?.ahorros ?? ARRANQUES[arranque].ahorros ?? 0;

/** Cómo es un club de grande, por su nivel: la clave de EMPEZAR.tamanos. */
export const tamanoDelClub = (club) => EMPEZAR.tamanos.find((t) => club.nivel < t.hasta).clave;

/**
 * Cómo le queda la plata de cada semana en un club con su familia. Al que empieza de chico se lo mira a la edad en que su familia ya pone todo el aporte, que
 * es cuando empieza a competir en serio.
 * @param {{ familia: string, edad: number, trabajo?: string, indice?: number }} op `edad` y `trabajo`: con los que empieza; `indice`: el de inflación (1: precios de 2026)
 * @returns {{ cuota: number, queda: number, alcance: string }} pesos por semana y la clave de EMPEZAR.alcance
 */
export function comoLeQueda(club, { familia, edad, trabajo = 'nada', indice = 1 }) {
  const persona = { familia, edad: Math.max(edad, EMPEZAR.edadDeReferencia), beca: null };
  const cuenta = crearCuenta({ familia, anio: 0, indice });
  const cuota = cuotaDelClub(cuenta, club, persona);
  const sueldo = franjasDeLaCombinacion('nada', trabajo).trabajo * ingresoDeLaFranja(cuenta, 'trabajo');
  const queda = aporteSemanal(cuenta, persona.edad) + sueldo - cuota - materialDeLaSemana(cuenta, EMPEZAR.nivelDeReferencia, false) - gastoDeVida(cuenta, persona.edad);
  return { cuota, queda, alcance: EMPEZAR.alcance.find((a) => queda >= a.desde * indice).clave };
}
