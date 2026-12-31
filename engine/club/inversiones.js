// Inversiones del club propio (v0.29; v0.71: mesas de torneo, mejoras con nombre y financiar): sumar mesas, pasarlas a mesas de
// torneo e instalar las mejoras del catálogo (MEJORAS de data/club.js). Se pagan de la caja del club, que tiene que tener la plata:
// salvo que el dueño pida financiar, y entonces el banco presta lo que falta (nunca con la caja en rojo). Valores en data/club.js.
// v0.73: también renovar lo gastado (mesas y mejoras vuelven a condición 1). v0.176.0: las mejoras que tardan más de una semana quedan en obra (obras.js).
// Vender está en venta.js.

import { INVERSIONES } from '../../data/club.js';
import { asentar } from '../economia/cuenta.js';
import { pedirPrestamoDelClub } from './caja.js';
import { costoDeMesaNueva, costoDeSubirAMesaDeTorneo, costoDeMejora, costoDeRenovarMesas, costoDeRenovarMejora, condicionDeMesas, mesasDeTorneoDelClub, mejorasDelClub, motivoDeNoInstalar } from './local.js';
import { condicionDelClub } from './desgaste.js';
import { empezarObra, semanasDeMejora } from './obras.js';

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
  const c = condicionDelClub(club);
  c.mesas = (condicionDeMesas(club) * club.mesas + cantidad) / (club.mesas + cantidad); // las mesas nuevas vienen en condición 1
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

/** Instala una mejora del catálogo en el local, o empieza su obra: se paga entera ahora. @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function instalarMejora(partida, id, { financiar = false } = {}) {
  const club = clubDe(partida);
  const motivo = motivoDeNoInstalar(club, id);
  if (motivo) return { ok: false, motivo };
  const pago = cobrarInversion(partida, costoDeMejora(partida.economia, id), financiar);
  if (!pago.ok) return pago;
  empezarObra(club, { que: 'mejora', id, semanas: semanasDeMejora(id) }, { anio: partida.mundo.anio, semana: partida.mundo.semana });
  return pago;
}

/** Renueva las mesas del local (vuelven a condición 1). @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function renovarMesas(partida, { financiar = false } = {}) {
  const club = clubDe(partida);
  if (condicionDeMesas(club) >= 1) return { ok: false, motivo: 'Las mesas están como nuevas' };
  const pago = cobrarInversion(partida, costoDeRenovarMesas(partida.economia, club), financiar);
  if (!pago.ok) return pago;
  condicionDelClub(club).mesas = 1;
  return pago;
}

/** Renueva una mejora del local (vuelve a condición 1). @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function renovarMejora(partida, id, { financiar = false } = {}) {
  const club = clubDe(partida);
  if (!mejorasDelClub(club).includes(id)) return { ok: false, motivo: 'El local no tiene esa mejora' };
  if (!(club.condicion?.mejoras?.[id] < 1)) return { ok: false, motivo: 'Esa mejora está como nueva' };
  const pago = cobrarInversion(partida, costoDeRenovarMejora(partida.economia, club, id), financiar);
  if (!pago.ok) return pago;
  delete condicionDelClub(club).mejoras[id];
  return pago;
}
