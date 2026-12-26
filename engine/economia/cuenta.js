// La cuenta del usuario (v0.27): el saldo en pesos (puede ser negativo hasta el margen), el índice de inflación que
// mueve todos los precios, los préstamos y lo asentado en la semana y en el año. Está en partida.economia y es un
// objeto común (se guarda tal cual). Los valores están en data/economia.js.

import { INFLACION, DEUDA, FAMILIAS, HISTORIAL_DE_LA_CUENTA } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';

// Lo que entra pero no es ingreso propio (no cuenta para pedir un préstamo al banco).
const NO_PROPIOS = new Set(['aporteFamiliar', 'prestamo', 'ayudaDeLaFamilia']);

/** Una cuenta nueva para una familia de un tipo, con lo que ya tenga ahorrado (en pesos de 2026). Al renacer sigue el índice de inflación del mundo (por defecto, 1: precios de 2026). */
export function crearCuenta({ familia, anio, indice = 1, ahorros = 0 }) {
  const datos = FAMILIAS[familia];
  return {
    indice, saldo: Math.round(ahorros * indice), anio,
    familia: { tipo: familia, ayudaDisponible: Math.round(datos.ayudaAnual * indice) },
    prestamos: [], enAjuste: false,
    semana: { ingresos: {}, gastos: {} }, recientes: [],
    anual: { ingresos: {}, gastos: {} }, anios: [], historial: [],
    picoDeDeuda: 0, totales: { ingresos: 0, gastos: 0 },
  };
}

/** Inflación del año de juego. */
export function inflacionDelAnio(anio) {
  return INFLACION.porAnio[anio] ?? INFLACION.despues;
}

/** Lo que vale hoy un precio de 2026 (o de cuando se creó la cuenta). */
export function precio(cuenta, base) {
  return Math.round(base * cuenta.indice);
}

/**
 * Anota en `cuenta.historial` cómo cerró una semana: { anio, semana, saldo, ingresos, gastos, indice } (los montos de la semana en pesos de ese día;
 * el `indice` sirve para pasarlos a pesos de 2026). Guarda las últimas `HISTORIAL_DE_LA_CUENTA.semanas`.
 */
export function anotarSemana(cuenta, anio, semana) {
  const suma = (lado) => Math.round(Object.values(cuenta.semana[lado]).reduce((s, m) => s + m, 0));
  cuenta.historial.push({ anio, semana, saldo: Math.round(cuenta.saldo), ingresos: suma('ingresos'), gastos: suma('gastos'), indice: Math.round(cuenta.indice * 10000) / 10000 });
  if (cuenta.historial.length > HISTORIAL_DE_LA_CUENTA.semanas) cuenta.historial.splice(0, cuenta.historial.length - HISTORIAL_DE_LA_CUENTA.semanas);
}

/** Cada semana el índice sube lo que corresponde a un 52avo de la inflación del año. */
export function avanzarIndice(cuenta, anio) {
  cuenta.indice *= (1 + inflacionDelAnio(anio)) ** (1 / SEMANAS_POR_ANIO);
}

/** Asienta una entrada o una salida de la semana (monto positivo). Devuelve el monto. */
export function asentar(cuenta, tipo, concepto, monto) {
  const m = Math.round(monto);
  if (m <= 0) return 0;
  const lado = tipo === 'ingreso' ? 'ingresos' : 'gastos';
  cuenta.saldo += tipo === 'ingreso' ? m : -m;
  cuenta.semana[lado][concepto] = (cuenta.semana[lado][concepto] ?? 0) + m;
  cuenta.anual[lado][concepto] = (cuenta.anual[lado][concepto] ?? 0) + m;
  cuenta.totales[lado] += m;
  return m;
}

/** Lo que entra en una semana por esfuerzo propio (sueldo, changas, premios, contrato). */
export function ingresoPropioDeLaSemana(cuenta) {
  return Object.entries(cuenta.semana.ingresos).filter(([c]) => !NO_PROPIOS.has(c)).reduce((s, [, m]) => s + m, 0);
}

/** Ingreso propio medio de las últimas semanas. */
export function ingresoMedio(cuenta) {
  const r = cuenta.recientes;
  return r.length ? r.reduce((s, m) => s + m, 0) / r.length : 0;
}

/** Hasta cuánto puede deber sin que haya que ajustar: lo que banca la familia más semanas de su ingreso medio. */
export function margenDeDeuda(cuenta) {
  // El margen de la familia está en pesos de 2026 y sube con el índice; el ingreso medio ya está en pesos de hoy (v0.31: antes se
  // le aplicaba el índice dos veces y, con los años, el margen crecía como el cuadrado de la inflación y la quiebra no llegaba nunca).
  return Math.round(FAMILIAS[cuenta.familia.tipo].margen * cuenta.indice + DEUDA.margenPorIngreso * ingresoMedio(cuenta));
}

/**
 * Un presupuesto para decidir qué se puede pagar antes de la semana: con saldo negativo no se paga nada que no sea fijo y
 * lo que se pide no puede pasar de lo que hay. Pedir descuenta de lo disponible (no asienta: lo asienta lo que de verdad
 * pasó).
 */
export function crearPresupuesto(cuenta) {
  let disponible = cuenta.saldo;
  return {
    pedir(monto) {
      if (monto <= 0) return true;
      if (disponible < monto) return false;
      disponible -= monto;
      return true;
    },
    get disponible() { return disponible; },
  };
}

/** Pesos con puntos de miles, para los avisos y las pruebas. */
export function pesos(monto) {
  const redondo = Math.round(monto);
  return `${redondo < 0 ? '-' : ''}$ ${Math.abs(redondo).toLocaleString('es-AR')}`;
}
