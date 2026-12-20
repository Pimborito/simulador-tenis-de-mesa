// Inversiones del club propio (v0.29; v0.71: mesas de torneo, mejoras con nombre y financiar): sumar mesas, pasarlas a mesas de
// torneo e instalar las mejoras del catálogo (MEJORAS de data/club.js). Se pagan de la caja del club, que tiene que tener la plata:
// salvo que el dueño pida financiar, y entonces el banco presta lo que falta (nunca con la caja en rojo). Valores en data/club.js.
// Vender está en venta.js.

import { INVERSIONES } from '../../data/club.js';
import { asentar } from '../economia/cuenta.js';
import { pedirPrestamoDelClub } from './caja.js';
import { costoDeMesaNueva, costoDeSubirAMesaDeTorneo, costoDeMejora, mesasDeTorneoDelClub, mejorasDelClub, motivoDeNoInstalar } from './local.js';

const clubDe = (partida) => partida.mundo.clubes.find((c) => c.id === partida.club.clubId);

/** Cobra una inversión de la caja del club; con `financiar`, el banco presta lo que falta. @returns {{ ok: boolean, motivo?: string, costo: number }} */
function cobrarInversion(partida, costo, financiar) {
  const caja = partida.club.caja;
  if (caja.saldo < costo) {
    if (!financiar) return { ok: false, motivo: 'La caja del club no alcanza', costo };
    if (caja.saldo < 0) return { ok: false, motivo: 'La caja del club está en rojo: no se financia una inversión', costo };
    const prestamo = pedirPrestamoDelClub(partida, caja, Math.ceil(costo - caja.saldo));
    if (!prestamo.ok) return { ok: false, motivo: `La caja del club no alcanza y ${prestamo.motivo.charAt(0).toLowerCase()}${prestamo.motivo.slice(1)}`, costo };
  }
  asentar(caja, 'gasto', 'inversion', costo);
  return { ok: true, costo };
}

/** Suma mesas comunes al local. @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function agregarMesas(partida, cantidad, { financiar = false } = {}) {
  const club = clubDe(partida);
  if (!Number.isInteger(cantidad) || cantidad < 1) return { ok: false, motivo: 'Cantidad inválida' };
  if (club.mesas + cantidad > INVERSIONES.ampliarLocal.maximoDeMesas) return { ok: false, motivo: `El local no da para más de ${INVERSIONES.ampliarLocal.maximoDeMesas} mesas` };
  const pago = cobrarInversion(partida, cantidad * costoDeMesaNueva(partida.economia), financiar);
  if (!pago.ok) return pago;
  club.mesas += cantidad;
  for (const p of club.profes) if (!p.usuario) p.cupo = club.mesas * 4;
  return pago;
}

/** Pasa mesas comunes a mesas de torneo (más atractivo y más mantenimiento). @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function subirMesasATorneo(partida, cantidad, { financiar = false } = {}) {
  const club = clubDe(partida);
  if (!Number.isInteger(cantidad) || cantidad < 1) return { ok: false, motivo: 'Cantidad inválida' };
  const comunes = club.mesas - mesasDeTorneoDelClub(club);
  if (cantidad > comunes) return { ok: false, motivo: comunes === 0 ? 'Todas las mesas ya son de torneo' : `Solo ${comunes} mesas son comunes` };
  const pago = cobrarInversion(partida, cantidad * costoDeSubirAMesaDeTorneo(partida.economia), financiar);
  if (!pago.ok) return pago;
  club.mesasDeTorneo = mesasDeTorneoDelClub(club) + cantidad;
  return pago;
}

/** Instala una mejora del catálogo en el local. @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function instalarMejora(partida, id, { financiar = false } = {}) {
  const club = clubDe(partida);
  const motivo = motivoDeNoInstalar(club, id);
  if (motivo) return { ok: false, motivo };
  const pago = cobrarInversion(partida, costoDeMejora(partida.economia, id), financiar);
  if (!pago.ok) return pago;
  club.mejoras = [...mejorasDelClub(club), id];
  return pago;
}
