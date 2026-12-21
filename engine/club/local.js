// El local del club propio (v0.71): qué mejoras tiene, cuántas aguanta, cuánto cuestan y cuánto rinden. Son funciones puras
// del club y de la cuenta; comprar está en inversiones.js, vender en venta.js. Las mejoras son una lista de ids de MEJORAS
// (data/club.js) en `club.mejoras` y las mesas de torneo, una cuenta en `club.mesasDeTorneo` (cuántas de las mesas lo son).

import { INVERSIONES, MEJORAS } from '../../data/club.js';
import { precio } from '../economia/cuenta.js';

/** Los ids de las mejoras que tiene el club (los clubes del mundo no las traen). */
export const mejorasDelClub = (club) => club.mejoras ?? [];

/** Cuántas de las mesas del club son de torneo. */
export const mesasDeTorneoDelClub = (club) => Math.min(club.mesasDeTorneo ?? 0, club.mesas);

/** Cuántas mejoras aguanta el local: una cada dos mesas. */
export function topeDeMejoras(club) {
  return Math.floor(club.mesas / INVERSIONES.mesasPorMejora);
}

/** Lo que cuestan las mejoras y las mesas de torneo por semana, a precios de 2026 (sin inflación). */
export function mantenimientoDelLocal(club) {
  return mejorasDelClub(club).reduce((s, id) => s + MEJORAS[id].mantenimiento, 0) + mesasDeTorneoDelClub(club) * INVERSIONES.mesaDeTorneo.mantenimiento;
}

/** Puntos de nivel que suma el local al atractivo del club para captar socios. */
export function atractivoDelLocal(club) {
  return mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.atractivo ?? 0), 0) + mesasDeTorneoDelClub(club) * INVERSIONES.mesaDeTorneo.atractivo;
}

/** Lo que rinde el local por socio y por semana (la cantina), a precios de 2026. */
export function ingresoPorSocioDelLocal(club) {
  return mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.ingresoPorSocio ?? 0), 0);
}

/**
 * Cuánto más rinden las sesiones de club por categoría de atributo (v0.72): `{ tecnico, fisico, mental }` como multiplicadores
 * (1,08 es un 8 % más), o `null` si el club no tiene ninguna mejora que lo haga (así los clubes del mundo no cambian en nada).
 */
export function calidadDelLocal(club) {
  const calidad = {};
  for (const id of mejorasDelClub(club)) {
    for (const [categoria, extra] of Object.entries(MEJORAS[id].efectos.calidad ?? {})) calidad[categoria] = (calidad[categoria] ?? 1) + extra;
  }
  return Object.keys(calidad).length ? calidad : null;
}

/** Cuánto rinde un análisis de video entrenando en este club (1 sin sala de video). */
export function multiplicadorDeVideos(club) {
  return 1 + mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.videos ?? 0), 0);
}

/** Lo que suma el local al kinesiólogo fijo del club: `{ progreso, proteccion }` para `sesionDeKinesiologia` (sin mejoras, ni uno ni otro). */
export function ajusteDeKinesiologia(club) {
  const ajuste = { progreso: 1, proteccion: 0 };
  for (const id of mejorasDelClub(club)) {
    const k = MEJORAS[id].efectos.kinesiologia;
    if (k) { ajuste.progreso += k.progreso ?? 0; ajuste.proteccion += k.proteccion ?? 0; }
  }
  return ajuste;
}

/** Lo que cuesta sumar una mesa común (con el salto del local), a precios de hoy. */
export function costoDeMesaNueva(cuenta) {
  return precio(cuenta, INVERSIONES.mesa.comun + INVERSIONES.ampliarLocal.porMesa);
}

/** Lo que cuesta pasar una mesa común a mesa de torneo, a precios de hoy. */
export function costoDeSubirAMesaDeTorneo(cuenta) {
  return precio(cuenta, INVERSIONES.mesa.deTorneo - INVERSIONES.mesa.comun);
}

/** Lo que cuesta instalar una mejora, a precios de hoy. */
export function costoDeMejora(cuenta, id) {
  return precio(cuenta, MEJORAS[id].costo);
}

/** Lo que recupera la caja al vender una mesa, a precios de hoy. */
export function recuperoDeMesa(cuenta, { deTorneo = false } = {}) {
  return precio(cuenta, (deTorneo ? INVERSIONES.mesa.deTorneo : INVERSIONES.mesa.comun) * INVERSIONES.venta.mesas);
}

/** Lo que recupera la caja al vender una mejora, a precios de hoy. */
export function recuperoDeMejora(cuenta, id) {
  return precio(cuenta, MEJORAS[id].costo * INVERSIONES.venta.mejoras);
}

/** Por qué no se puede instalar una mejora, o `null` si se puede. */
export function motivoDeNoInstalar(club, id) {
  const mejora = MEJORAS[id];
  if (!mejora) return `No existe la mejora ${id}`;
  if (mejorasDelClub(club).includes(id)) return `El local ya tiene ${mejora.nombre.toLowerCase()}`;
  if (club.mesas < mejora.mesasMinimas) return `${mejora.nombre} pide un local de ${mejora.mesasMinimas} mesas o más`;
  if (mejorasDelClub(club).length >= topeDeMejoras(club)) return `El local aguanta ${topeDeMejoras(club)} mejoras con ${club.mesas} mesas`;
  return null;
}
