// La familia del jugador (v0.27): su situación decide cuánto lo sostiene mientras es chico (el aporte de cada semana) y
// cuánto puede ayudar de más (préstamos y rescates). Con la edad el aporte baja y la vida pasa a pagarla él. Los valores
// están en data/economia.js.

import { FAMILIAS, INDEPENDENCIA, GASTOS_FIJOS, APORTE_ADAPTATIVO } from '../../data/economia.js';
import { precio } from './cuenta.js';

/** El tipo de familia, sorteado por el peso de cada una. */
export function sortearFamilia(azar) {
  return azar.elegirPonderado(Object.fromEntries(Object.entries(FAMILIAS).map(([tipo, f]) => [tipo, f.peso])));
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
 * sigue lo que gasta: si el saldo ya pasa de la reserva, solo cubre lo que se gastó (ver APORTE_ADAPTATIVO).
 */
export function aporteSemanal(cuenta, edad, gastoHabitual = null) {
  const f = FAMILIAS[cuenta.familia.tipo];
  const tope = precio(cuenta, f.aporteSemanal * parteDelAportePorEdad(cuenta.familia.tipo, edad) * (1 - independencia(edad)));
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
