// Qué cuota aceptan los socios del club propio (v0.103.0; valores en SOCIOS.cuota de data/club.js). Cuanto mejor es el club y más conocido el dueño, más cara la
// puede cobrar. Pasarse no echa a nadie en el momento: en cada libro de pases se van más socios y entran menos. Son funciones puras.

import { INGRESOS, SOCIOS } from '../../data/club.js';
import { limitar } from '../util.js';
import { atractivoDelLocal } from './local.js';

const C = SOCIOS.cuota;
const clubDe = ({ mundo, club }) => mundo.clubes.find((c) => c.id === club.clubId);

/** Hasta qué cuota (en veces la estándar) les parece justa a los socios. */
export function cuotaQueAceptan(partida) {
  const club = clubDe(partida);
  const nivel = club.nivel + atractivoDelLocal(club) - C.nivelDeReferencia;
  return limitar(1 + nivel * C.porNivel + partida.entrenador.prestigio * C.porPrestigio + (partida.club.redes?.visibilidad ?? 0) * C.porVisibilidad, C.minima, C.maxima);
}

/** Cuánto se pasa la cuota de hoy (0 si no se pasa). */
export const excesoDeCuota = (partida, factor = partida.club.cuotaFactor) => Math.max(0, factor - cuotaQueAceptan(partida));

/** La chance de que un socio se vaya en cada libro de pases por la cuota. */
export const chanceDeIrsePorLaCuota = (partida, factor) => Math.min(C.maximoQueSeVa, excesoDeCuota(partida, factor) * C.seVanPorExceso);

/** Cuánto pesa la cuota en los que podrían venir: 1 con la que aceptan, más con una barata y menos con una cara. */
export const atractivoDeLaCuota = (partida) => Math.exp(-C.atractivo * (partida.club.cuotaFactor - cuotaQueAceptan(partida)));

/** Cómo es la cuota para los socios: `barata`, `justa` o `cara`. */
export function comoEsLaCuota(partida) {
  const diferencia = partida.club.cuotaFactor - cuotaQueAceptan(partida);
  return diferencia > C.margen ? 'cara' : diferencia < -C.margen ? 'barata' : 'justa';
}

/** La cuota que pondría un dueño prudente: la que aceptan, algo más con el club lleno y algo menos con lugar de sobra. Sube o baja de a un paso. */
export function cuotaPrudente(partida, ocupacion) {
  const objetivo = cuotaQueAceptan(partida) + (ocupacion > 0.9 ? C.paso : ocupacion < 0.55 ? -C.paso : 0);
  const falta = objetivo - partida.club.cuotaFactor;
  return Math.abs(falta) < C.paso ? partida.club.cuotaFactor : limitar(partida.club.cuotaFactor + Math.sign(falta) * C.paso, INGRESOS.cuotaMinima, INGRESOS.cuotaMaxima);
}
