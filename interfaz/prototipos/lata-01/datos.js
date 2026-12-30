// De lo que contesta la API a lo que muestran las vistas. Funciones puras: no tocan la pantalla.

import { faltaEdad } from '../comun/objetos/piezas.js';

/** Cuánto se ve en la lata: desde qué saldo, en pesos de 2026, vale cada nivel (0 vacía … 5 rebalsa). */
const NIVELES = [[2500000, 5], [600000, 4], [150000, 3], [40000, 2], [1, 1], [-Infinity, 0]];
const SEMANAS_DEL_RITMO = 8; const SEMANAS_QUE_SE_CUENTAN = 104; const SEMANAS_POR_MES = 4.3;
const PASO_DEL_PRESTAMO = 5000;
const FAMILIAS = { apretada: 'Con lo justo', media: 'De clase media', pudiente: 'En buena situación' };
export const ORIGENES = { familia: 'Mi familia', banco: 'El banco' };

export const plata = (valor) => `${valor < 0 ? '−' : ''}$\u00a0${Math.abs(Math.round(valor)).toLocaleString('es-AR')}`;
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const total = (lineas) => lineas.reduce((suma, l) => suma + l.valor, 0);
const ordenadas = (lineas) => lineas.map((l) => ({ clave: l.clave, texto: l.texto, valor: l.valor })).filter((l) => l.valor).sort((a, b) => b.valor - a.valor);

function hojaDe(clave, titulo, { ingresos, gastos }, cierre) {
  const [entro, salio] = [total(ingresos), total(gastos)];
  return { clave, titulo, ingresos: ordenadas(ingresos), gastos: ordenadas(gastos), entro, salio, neto: entro - salio, cierre };
}

/** Si junta o pierde, según las últimas semanas, y para cuánto le alcanza. */
function ritmoDe(semanas, saldo) {
  const ultimas = semanas.slice(-SEMANAS_DEL_RITMO);
  if (ultimas.length < SEMANAS_DEL_RITMO) return null;
  const neto = ultimas.reduce((suma, x) => suma + x.neto.valor, 0) / ultimas.length;
  const porMes = Math.round((neto * SEMANAS_POR_MES) / 500) * 500;
  if (Math.abs(porMes) < 1000) return 'Venís empatado: entra lo mismo que sale.';
  if (porMes > 0) return `A este ritmo juntás unos ${plata(porMes)} por mes.`;
  const alcanza = Math.max(1, Math.floor(saldo / -neto));
  const cuanto = alcanza > SEMANAS_QUE_SE_CUENTAN ? 'más de dos años' : plural(alcanza, 'semana', 'semanas');
  return `A este ritmo perdés unos ${plata(-porMes)} por mes${saldo > 0 ? ` y te alcanza para ${cuanto}` : ''}.`;
}

const deudaDe = ({ origen, pedido, resta, cuota, faltan }) => ({ origen, pedido: pedido.valor, resta: resta.valor, cuota: cuota.valor, semanas: faltan });

/** Cuánta plata se ve en la lata, y lo que vale hoy el saldo en pesos de 2026. */
export function nivelDeLaLata({ saldoNumero: saldo }, { semanas }) {
  const ultima = semanas.findLast((x) => x.saldo.valor);
  const de2026 = Math.round(saldo * (ultima ? ultima.real.valor / ultima.saldo.valor : 1));
  return { de2026, nivel: NIVELES.find(([desde]) => de2026 >= desde)[1] };
}

/** El departamento, la casa y el auto, con lo que falta para cada uno. */
function bienesALaVista({ vivienda, auto }, saldo) {
  return [...vivienda.opciones, auto].map((b) => { const pone = b.hayQuePoner?.valor ?? null; return { ...b, gastoSemanal: b.gastoSemanal.valor, ahorroSemanal: b.ahorroSemanal.valor, precio: b.precio.valor, hayQuePoner: pone, seVendeEn: b.seVendeEn.valor, falta: Math.max(0, pone - saldo) }; });
}

/** `fecha` y `nombre`, el de quien firma un pagaré, salen de una pantalla distinta en cada etapa. */
export function plataALaVista({ economia, historial, bienes, fecha, nombre }) {
  const { saldoNumero: saldo } = economia;
  const { semanas } = historial;
  const { de2026, nivel } = nivelDeLaLata(economia, historial);
  const deudas = economia.prestamos.map(deudaDe);
  const debe = deudas.reduce((suma, d) => suma + d.resta, 0);
  return {
    fecha, saldo: plata(saldo),
    lata: {
      bienes: bienesALaVista(bienes, saldo), faltaEdad: faltaEdad(bienes.auto), saldo, nivel, de2026: semanas.length && Math.abs(de2026) >= 1000 ? de2026 : null, ritmo: ritmoDe(semanas, saldo), enAjuste: economia.enAjuste, debe,
      margen: Number(economia.margenDeDeuda.replace(/\D/g, '')), familia: FAMILIAS[economia.familia.tipo] ?? '', aporte: economia.semana.ingresos.find((i) => i.clave === 'aporteFamiliar')?.valor ?? null,
    },
    libreta: {
      semanas: semanas.map((x) => ({ anio: x.anio, semana: x.semana, saldo: x.saldo.valor, entro: x.ingresos.valor, salio: x.gastos.valor, neto: x.neto.valor })), saldo,
      mejor: historial.mejorSemana && { semana: historial.mejorSemana.semana, anio: historial.mejorSemana.anio, neto: historial.mejorSemana.neto.valor },
      peor: historial.peorSemana && { semana: historial.peorSemana.semana, anio: historial.peorSemana.anio, neto: historial.peorSemana.neto.valor },
      hojas: [hojaDe('semana', 'Semana', economia.semana), hojaDe('anio', 'Año', economia.anio), ...historial.anios.slice(-3).reverse().map((a) => hojaDe(String(a.anio), String(a.anio), a, a.saldo.valor))],
    },
    pagares: {
      debe, firmado: economia.prestamoPedido && { origen: economia.prestamoPedido.origen, monto: economia.prestamoPedido.pedido.valor }, deudas, nombre, fecha,
      ofertas: economia.puedePedir.map(({ origen, maximo, cuotas, tasaAnual, motivo }) => ({ origen, maximo: Math.floor(maximo / PASO_DEL_PRESTAMO) * PASO_DEL_PRESTAMO, paso: PASO_DEL_PRESTAMO, cuotas, tasaAnual, porQueNo: motivo })),
    },
  };
}

/** Lo que se paga por semana de un préstamo: la primera cuota, que con interés es la más alta. */
export const primeraCuota = (monto, { cuotas, tasaAnual }) => monto / cuotas + (monto * tasaAnual) / cuotas;
/** Con cuánto arranca la barra al elegir quién presta. */
export const montoInicial = ({ maximo, paso }) => Math.max(paso, Math.round(maximo / 4 / paso) * paso);
