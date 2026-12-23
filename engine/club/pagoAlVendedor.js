// Las cuotas al dueño anterior de un club comprado (v0.105.0; valores en PAGO_AL_VENDEDOR de data/club.js). La deuda está entre los préstamos de la caja, con origen `vendedor`,
// y se paga con lo que hay en la caja: si no alcanza, la cuota queda atrasada (`atrasadas`) y la deuda no baja. Con demasiadas atrasadas el vendedor se queda con el club
// (`devolverAlVendedor` de fundar.js).

import { PAGO_AL_VENDEDOR } from '../../data/club.js';
import { armarPrestamo, cobrarCuota, cuotaDeLaSemana } from '../economia/prestamos.js';

/** La deuda con el dueño anterior, o undefined si no tiene. */
export const deudaConElVendedor = (caja) => caja.prestamos.find((p) => p.origen === 'vendedor');

/** Anota lo que se le queda debiendo al comprar. */
export function deberleAlVendedor(caja, monto) {
  caja.prestamos.push({ ...armarPrestamo('vendedor', monto, PAGO_AL_VENDEDOR), atrasadas: 0 });
}

const cuota = (p) => { const { capital, interes } = cuotaDeLaSemana(p); return capital + interes; };

/** Lo que hay que juntar en la caja para ponerse al día con las atrasadas (0 si no debe ninguna). */
export function loQueFaltaParaPonerseAlDia(caja) {
  const p = deudaConElVendedor(caja);
  return p?.atrasadas ? Math.ceil(cuota(p) * p.atrasadas) : 0;
}

/**
 * Paga la cuota de la semana y, si le alcanza, las atrasadas.
 * @returns {Array} frenos: `vendedorReclama` al atrasarse (la primera y cuando faltan pocas para perderlo) y `vendedorSeQuedaConElClub` al llegar al límite
 */
export function pagarAlVendedor(caja) {
  const p = deudaConElVendedor(caja);
  if (!p) return [];
  const debia = p.atrasadas;
  p.atrasadas += 1;
  while (p.atrasadas > 0 && p.restante > 0 && caja.saldo >= cuota(p)) {
    cobrarCuota(caja, p);
    p.atrasadas -= 1;
  }
  if (p.restante <= 1) {
    caja.prestamos = caja.prestamos.filter((x) => x !== p);
    return [];
  }
  const { seAvisaCon, seLoQuedaCon } = PAGO_AL_VENDEDOR;
  if (p.atrasadas >= seLoQuedaCon) return [{ tipo: 'vendedorSeQuedaConElClub', atrasadas: p.atrasadas, pagado: Math.round(p.principal - p.restante), debia: Math.round(p.restante) }];
  if (p.atrasadas > debia && seAvisaCon.includes(p.atrasadas)) return [{ tipo: 'vendedorReclama', atrasadas: p.atrasadas, limite: seLoQuedaCon, faltan: loQueFaltaParaPonerseAlDia(caja) }];
  return [];
}
