// Lo que la API todavía no dice de los préstamos: en cuántas cuotas, con qué interés y por qué no te prestan (pedido al motor del 22/12/2026).

import { PRESTAMOS } from '../../../../data/economia.js';
import { precio } from '../../../../engine/economia/cuenta.js';
import { SEMANAS_POR_ANIO } from '../../../../data/calendario.js';

function porQueNo(partida, origen) {
  const { economia, usuario } = partida;
  if (origen === 'familia') return 'Tu familia ya no te puede prestar más';
  const { edadMinima, ingresoMinimoSemanal } = PRESTAMOS.banco;
  if (usuario.edad < edadMinima) return `El banco te presta desde los ${edadMinima} años`;
  return `El banco te pide ingresos propios de al menos $ ${Math.round(precio(economia, ingresoMinimoSemanal)).toLocaleString('es-AR')} por semana`;
}

export function condicionesDePrestamo(partida) {
  return {
    ok: true,
    ofertas: Object.fromEntries(Object.entries(PRESTAMOS).map(([origen, { cuotas, tasaAnual }]) => [origen, { cuotas, tasaAnual, porQueNo: porQueNo(partida, origen) }])),
    deudas: partida.economia.prestamos.map((p) => ({ origen: p.origen, pedido: p.principal, resta: p.restante, cuota: p.cuotaDeCapital + (p.restante * p.tasaAnual) / SEMANAS_POR_ANIO, semanas: Math.ceil(p.restante / p.cuotaDeCapital) })),
  };
}
