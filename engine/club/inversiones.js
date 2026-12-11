// Inversiones del club propio (v0.29): mesas nuevas y mejoras del local. Se pagan de la caja del club (que tiene que tener
// la plata: no se invierte a deuda). Valores en data/club.js (INVERSIONES).

import { INVERSIONES } from '../../data/club.js';
import { asentar, precio } from '../economia/cuenta.js';
import { crearPresupuesto } from '../economia/cuenta.js';

const MAXIMO_DE_MEJORAS = 3;

/** Suma mesas al local. @returns {{ ok: boolean, motivo?: string, costo?: number }} */
export function agregarMesas(partida, cantidad) {
  const { mundo, economia, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  if (cantidad < 1) return { ok: false, motivo: 'Cantidad inválida' };
  if (club.mesas + cantidad > INVERSIONES.ampliarLocal.maximoDeMesas) return { ok: false, motivo: `El local no da para más de ${INVERSIONES.ampliarLocal.maximoDeMesas} mesas` };
  const costo = precio(economia, cantidad * (INVERSIONES.mesaNueva + INVERSIONES.ampliarLocal.porMesa));
  if (!crearPresupuesto(propio.caja).pedir(costo)) return { ok: false, motivo: 'La caja del club no alcanza', costo };
  asentar(propio.caja, 'gasto', 'inversion', costo);
  club.mesas += cantidad;
  for (const p of club.profes) if (!p.usuario) p.cupo = club.mesas * 4;
  return { ok: true, costo };
}

/** Mejora el local (vestuario, piso, iluminación): el club atrae más. */
export function mejorarElLocal(partida) {
  const { mundo, economia, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  if ((club.mejoras ?? 0) >= MAXIMO_DE_MEJORAS) return { ok: false, motivo: 'El local ya tiene todas las mejoras' };
  const costo = precio(economia, INVERSIONES.mejorarElLocal.costo);
  if (!crearPresupuesto(propio.caja).pedir(costo)) return { ok: false, motivo: 'La caja del club no alcanza', costo };
  asentar(propio.caja, 'gasto', 'inversion', costo);
  club.mejoras = (club.mejoras ?? 0) + 1;
  return { ok: true, costo };
}
