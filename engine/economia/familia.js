// La familia del jugador (v0.27): su situación decide cuánto lo sostiene mientras es chico (el aporte de cada semana) y
// cuánto puede ayudar de más (préstamos y rescates). Con la edad el aporte baja y la vida pasa a pagarla él. Cada familia tiene además un
// beneficio y una contra (v0.116.0, `trato`), que salen de `usuario.familia`: la clave de su familia, la misma de la cuenta. Los valores están
// en data/economia.js.

import { FAMILIAS, INDEPENDENCIA, GASTOS_FIJOS, APORTE_ADAPTATIVO } from '../../data/economia.js';
import { VIDA } from '../../data/carrera.js';
import { precio } from './cuenta.js';

/** El tipo de familia, sorteado por el peso de cada una. */
export function sortearFamilia(azar) {
  return azar.elegirPonderado(Object.fromEntries(Object.entries(FAMILIAS).map(([tipo, f]) => [tipo, f.peso])));
}

const SIN_TRATO = {};

/** Lo que cambia por su familia mientras lo sostiene (vacío si ya se independizó o es un jugador del mundo). */
export function tratoDeLaFamilia({ familia, edad }) {
  return familia && edad < INDEPENDENCIA.hastaEdad ? FAMILIAS[familia].trato : SIN_TRATO;
}

/** Qué parte del aporte le sigue poniendo: menos si su familia esperaba que estudiara y no sigue (si retoma, aunque sea a medio ritmo, vuelve entero; el que empieza de grande no los dejó). */
export function parteDelAportePorEstudio(usuario) {
  const enEdad = usuario.edad >= VIDA.finEscuela && usuario.edad < VIDA.esperanQueEstudieHasta;
  return enEdad && usuario.vida?.dejoLosEstudios ? tratoDeLaFamilia(usuario).aporteSinFacultad ?? 1 : 1;
}

/** 0 hasta los 18 años y 1 a los 24: cuánto se independizó. */
export function independencia(edad) {
  const { desdeEdad, hastaEdad } = INDEPENDENCIA;
  return Math.min(1, Math.max(0, (edad - desdeEdad) / (hastaEdad - desdeEdad)));
}

/** Qué parte de su aporte pone la familia a esa edad (de chico, menos; ver `aportePorEdad` en data/economia.js). */
export function parteDelAportePorEdad(tipo, edad) {
  const tramos = FAMILIAS[tipo].aportePorEdad;
  return tramos.filter(([desde]) => edad >= desde).at(-1)?.[1] ?? 1;
}

/**
 * Lo que pone la familia esta semana. Con `gastoHabitual` (lo que gasta el jugador por semana, en pesos de hoy) el aporte
 * sigue lo que gasta: si el saldo ya pasa de la reserva, solo cubre lo que se gastó (ver APORTE_ADAPTATIVO). `parte`: ver
 * parteDelAportePorEstudio.
 */
export function aporteSemanal(cuenta, edad, gastoHabitual = null, parte = 1) {
  const f = FAMILIAS[cuenta.familia.tipo];
  const tope = precio(cuenta, f.aporteSemanal * parteDelAportePorEdad(cuenta.familia.tipo, edad) * (1 - independencia(edad)) * parte);
  if (gastoHabitual === null || cuenta.saldo <= APORTE_ADAPTATIVO.reservaSemanas * gastoHabitual) return tope;
  return Math.min(tope, Math.round(gastoHabitual * APORTE_ADAPTATIVO.cubreDelGasto));
}

/** Lo que cuesta vivir esta semana (a pleno desde la independencia). */
export function gastoDeVida(cuenta, edad) {
  return precio(cuenta, GASTOS_FIJOS.vidaSemanal * independencia(edad));
}

/** Hasta qué edad ayuda la familia con préstamos y rescates. */
export function edadMaximaDeAyuda() {
  return INDEPENDENCIA.hastaEdad + 2;
}

/** Cada año la ayuda se renueva (menos lo que todavía se le debe a la familia). */
export function renovarAyuda(cuenta, edad) {
  const deuda = cuenta.prestamos.filter((p) => p.origen === 'familia').reduce((s, p) => s + p.restante, 0);
  const tope = edad < edadMaximaDeAyuda() ? precio(cuenta, FAMILIAS[cuenta.familia.tipo].ayudaAnual) : 0;
  cuenta.familia.ayudaDisponible = Math.max(0, tope - deuda);
}
