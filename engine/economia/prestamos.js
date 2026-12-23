// Préstamos (v0.27). De la familia: sin interés, hasta lo que le quede de ayuda (hasta cierta edad). Del banco: desde
// los 18, con ingresos propios, hasta unas semanas de ingreso medio, con interés sobre lo que se debe. Se devuelven en
// cuotas de capital iguales cada semana (con el interés del banco encima), pase lo que pase con el saldo.

import { PRESTAMOS } from '../../data/economia.js';
import { asentar, ingresoMedio, precio } from './cuenta.js';
import { edadMaximaDeAyuda } from './familia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';

/** Lo que se le debe a la familia y al banco. */
export function deudaTotal(cuenta) {
  return cuenta.prestamos.reduce((s, p) => s + p.restante, 0);
}

/**
 * En qué condiciones le presta hoy un origen.
 * @returns {{ origen, maximo: number, cuotas: number, tasaAnual: number, motivo: string|null }} cuotas: semanas en que se devuelve; motivo: por qué no le presta
 *   nada (`edad`, `ingresos`, `sinAyuda` o `yaDebe`), o null si le presta
 */
export function condicionesDePrestamo(cuenta, origen, edad) {
  const { cuotas, tasaAnual } = PRESTAMOS[origen];
  const conMaximo = (maximo, siNoQueda) => ({ origen, maximo, cuotas, tasaAnual, motivo: maximo > 0 ? null : siNoQueda });
  if (origen === 'familia') return edad < edadMaximaDeAyuda() ? conMaximo(Math.floor(cuenta.familia.ayudaDisponible), 'sinAyuda') : conMaximo(0, 'edad');
  const banco = PRESTAMOS.banco;
  if (edad < banco.edadMinima) return conMaximo(0, 'edad');
  if (ingresoMedio(cuenta) < ingresoQuePideElBanco(cuenta)) return conMaximo(0, 'ingresos');
  const yaDebe = cuenta.prestamos.filter((p) => p.origen === 'banco').reduce((s, p) => s + p.restante, 0);
  return conMaximo(Math.max(0, Math.floor(ingresoMedio(cuenta) * banco.semanasDeIngreso - yaDebe)), 'yaDebe');
}

/** Lo que hay que ganar por semana para que preste el banco. */
export const ingresoQuePideElBanco = (cuenta) => precio(cuenta, PRESTAMOS.banco.ingresoMinimoSemanal);

/** El monto máximo que le prestan de un origen (0 si no puede). */
export const maximoDePrestamo = (cuenta, origen, edad) => condicionesDePrestamo(cuenta, origen, edad).maximo;

/** La deuda de un préstamo de ese monto, como queda en la cuenta al recibirlo. */
export function armarPrestamo(origen, monto, { cuotas, tasaAnual } = PRESTAMOS[origen]) {
  return { origen, principal: monto, restante: monto, cuotaDeCapital: monto / cuotas, tasaAnual };
}

/** Lo que se paga esta semana de un préstamo: el capital y el interés sobre lo que falta. */
export function cuotaDeLaSemana(p) {
  return { capital: Math.min(p.restante, p.cuotaDeCapital), interes: p.restante * p.tasaAnual / SEMANAS_POR_ANIO };
}

/** Cuántas cuotas le faltan. */
export const cuotasQueFaltan = (p) => Math.ceil(p.restante / p.cuotaDeCapital - 1e-6);

/**
 * Pide un préstamo. El resultado es un registro de lo que se otorgó (una copia): la deuda viva está en cuenta.prestamos.
 * @returns {{ ok: boolean, motivo?: string, prestamo?: object }}
 */
export function pedirPrestamo(cuenta, origen, monto, edad) {
  if (!PRESTAMOS[origen]) return { ok: false, motivo: `Origen desconocido: ${origen}` };
  const maximo = maximoDePrestamo(cuenta, origen, edad);
  if (monto <= 0) return { ok: false, motivo: 'Monto inválido' };
  if (monto > maximo) return { ok: false, motivo: maximo > 0 ? `Solo le prestan hasta ${maximo}` : 'No le prestan' };
  const prestamo = armarPrestamo(origen, monto);
  cuenta.prestamos.push(prestamo);
  if (origen === 'familia') cuenta.familia.ayudaDisponible -= monto;
  asentar(cuenta, 'ingreso', 'prestamo', monto);
  return { ok: true, prestamo: { ...prestamo } };
}

/** Paga una cuota de un préstamo (capital e interés). La deuda con el dueño anterior de un club se asienta aparte. */
export function cobrarCuota(cuenta, p) {
  const { capital, interes } = cuotaDeLaSemana(p);
  if (p.origen === 'vendedor') {
    asentar(cuenta, 'gasto', 'cuotaAlVendedor', capital);
    asentar(cuenta, 'gasto', 'interesAlVendedor', interes);
  } else {
    asentar(cuenta, 'gasto', 'cuotaDePrestamo', capital);
    asentar(cuenta, 'gasto', 'interesDePrestamo', interes);
  }
  p.restante -= capital;
}

/** La cuota de la semana de cada préstamo, pase lo que pase con el saldo; los terminados se sacan. */
export function cobrarCuotas(cuenta, prestamos = cuenta.prestamos) {
  for (const p of prestamos) cobrarCuota(cuenta, p);
  cuenta.prestamos = cuenta.prestamos.filter((p) => p.restante > 1);
}
