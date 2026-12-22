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

/** El monto máximo que le prestan de un origen (0 si no puede). */
export function maximoDePrestamo(cuenta, origen, edad) {
  if (origen === 'familia') return edad < edadMaximaDeAyuda() ? Math.floor(cuenta.familia.ayudaDisponible) : 0;
  const banco = PRESTAMOS.banco;
  if (edad < banco.edadMinima || ingresoMedio(cuenta) < precio(cuenta, banco.ingresoMinimoSemanal)) return 0;
  const yaDebe = cuenta.prestamos.filter((p) => p.origen === 'banco').reduce((s, p) => s + p.restante, 0);
  return Math.max(0, Math.floor(ingresoMedio(cuenta) * banco.semanasDeIngreso - yaDebe));
}

/**
 * Pide un préstamo. El resultado es un registro de lo que se otorgó (una copia): la deuda viva está en cuenta.prestamos.
 * @returns {{ ok: boolean, motivo?: string, prestamo?: object }}
 */
export function pedirPrestamo(cuenta, origen, monto, edad) {
  if (!PRESTAMOS[origen]) return { ok: false, motivo: `Origen desconocido: ${origen}` };
  const maximo = maximoDePrestamo(cuenta, origen, edad);
  if (monto <= 0) return { ok: false, motivo: 'Monto inválido' };
  if (monto > maximo) return { ok: false, motivo: maximo > 0 ? `Solo le prestan hasta ${maximo}` : 'No le prestan' };
  const datos = PRESTAMOS[origen];
  const prestamo = { origen, principal: monto, restante: monto, cuotaDeCapital: monto / datos.cuotas, tasaAnual: datos.tasaAnual };
  cuenta.prestamos.push(prestamo);
  if (origen === 'familia') cuenta.familia.ayudaDisponible -= monto;
  asentar(cuenta, 'ingreso', 'prestamo', monto);
  return { ok: true, prestamo: { ...prestamo } };
}

/** La cuota de la semana de cada préstamo (capital e interés); los terminados se sacan. */
export function cobrarCuotas(cuenta) {
  for (const p of cuenta.prestamos) {
    const capital = Math.min(p.restante, p.cuotaDeCapital);
    asentar(cuenta, 'gasto', 'cuotaDePrestamo', capital);
    asentar(cuenta, 'gasto', 'interesDePrestamo', p.restante * p.tasaAnual / SEMANAS_POR_ANIO);
    p.restante -= capital;
  }
  cuenta.prestamos = cuenta.prestamos.filter((p) => p.restante > 1);
}
