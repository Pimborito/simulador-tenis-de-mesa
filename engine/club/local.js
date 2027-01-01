// El local del club propio (v0.71): qué mejoras tiene, cuántas aguanta, cuánto cuestan y cuánto rinden. Son funciones puras
// del club y de la cuenta; comprar está en inversiones.js, vender en venta.js. Las mejoras son una lista de ids de MEJORAS
// (data/club.js) en `club.mejoras` y las mesas de torneo, una cuenta en `club.mesasDeTorneo` (cuántas de las mesas lo son).

import { INVERSIONES, MEJORAS, DESGASTE } from '../../data/club.js';
import { precio } from '../economia/cuenta.js';
import { mejorasEnObra, motivoPorLaObraGrande, rendimientoPorLasObras, semanasDeMejora } from './obras.js';

/** Los ids de las mejoras que tiene el club (los clubes del mundo no las traen). */
export const mejorasDelClub = (club) => club.mejoras ?? [];

/** La condición de las mesas del club, de 0 a 1 (1 si nunca se gastaron o no se lleva cuenta). */
export const condicionDeMesas = (club) => club.condicion?.mesas ?? 1;

/** La condición de una mejora del local, de 0 a 1. */
export const condicionDeMejora = (club, id) => club.condicion?.mejoras?.[id] ?? 1;

/** Cuántas de las mesas del club son de torneo. */
export const mesasDeTorneoDelClub = (club) => Math.min(club.mesasDeTorneo ?? 0, club.mesas);

/** Cuántas mejoras aguanta el local: una cada dos mesas y, con el local en su tamaño máximo, todas (v0.178.1). */
export function topeDeMejoras(club) {
  return club.mesas >= INVERSIONES.ampliarLocal.maximoDeMesas ? Object.keys(MEJORAS).length : Math.floor(club.mesas / INVERSIONES.mesasPorMejora);
}

/** Las mesas que piden esa cantidad de mejoras: lo contrario de `topeDeMejoras`. */
export const mesasParaMejoras = (cantidad) => Math.min(cantidad * INVERSIONES.mesasPorMejora, INVERSIONES.ampliarLocal.maximoDeMesas);

/** Lo que cuestan las mejoras y las mesas de torneo por semana, a precios de 2026 (sin inflación). */
export function mantenimientoDelLocal(club) {
  return mejorasDelClub(club).reduce((s, id) => s + MEJORAS[id].mantenimiento, 0) + mesasDeTorneoDelClub(club) * INVERSIONES.mesaDeTorneo.mantenimiento;
}

/** Puntos de nivel que suma el local al atractivo del club para captar socios. */
export function atractivoDelLocal(club) {
  const deLasMejoras = mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.atractivo ?? 0) * condicionDeMejora(club, id), 0);
  return deLasMejoras + mesasDeTorneoDelClub(club) * INVERSIONES.mesaDeTorneo.atractivo - (1 - condicionDeMesas(club)) * DESGASTE.atractivoPerdidoDeMesas;
}

/** Lo que rinde el local por socio y por semana (la cantina), a precios de 2026. */
export function ingresoPorSocioDelLocal(club) {
  return mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.ingresoPorSocio ?? 0) * condicionDeMejora(club, id), 0);
}

/**
 * Cuánto más rinden las sesiones de club por categoría de atributo (v0.72): `{ tecnico, fisico, mental }` como multiplicadores
 * (1,08 es un 8 % más), o `null` si el club no tiene ninguna mejora que lo haga (así los clubes del mundo no cambian en nada).
 * Con el piso en obra todo rinde un poco menos (v0.176.0).
 */
export function calidadDelLocal(club) {
  const calidad = {};
  for (const id of mejorasDelClub(club)) {
    for (const [categoria, extra] of Object.entries(MEJORAS[id].efectos.calidad ?? {})) calidad[categoria] = (calidad[categoria] ?? 1) + extra * condicionDeMejora(club, id);
  }
  const obra = rendimientoPorLasObras(club);
  if (obra < 1) for (const categoria of ['tecnico', 'fisico', 'mental']) calidad[categoria] = (calidad[categoria] ?? 1) * obra;
  return Object.keys(calidad).length ? calidad : null;
}

/** Cuánto rinde un análisis de video entrenando en este club (1 sin sala de video). */
export function multiplicadorDeVideos(club) {
  return 1 + mejorasDelClub(club).reduce((s, id) => s + (MEJORAS[id].efectos.videos ?? 0) * condicionDeMejora(club, id), 0);
}

/** Lo que suma el local al kinesiólogo fijo del club: `{ progreso, proteccion }` para `sesionDeKinesiologia` (sin mejoras, ni uno ni otro). */
export function ajusteDeKinesiologia(club) {
  const ajuste = { progreso: 1, proteccion: 0 };
  for (const id of mejorasDelClub(club)) {
    const k = MEJORAS[id].efectos.kinesiologia;
    if (k) { ajuste.progreso += (k.progreso ?? 0) * condicionDeMejora(club, id); ajuste.proteccion += Math.round((k.proteccion ?? 0) * condicionDeMejora(club, id)); }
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

/** Lo que recupera la caja al vender una mesa, a precios de hoy y según su condición (1 si es nueva). */
export function recuperoDeMesa(cuenta, { deTorneo = false, condicion = 1 } = {}) {
  return precio(cuenta, (deTorneo ? INVERSIONES.mesa.deTorneo : INVERSIONES.mesa.comun) * INVERSIONES.venta.mesas * condicion);
}

/** Lo que recupera la caja al vender una mejora, a precios de hoy y según su condición. */
export function recuperoDeMejora(cuenta, id, { condicion = 1 } = {}) {
  return precio(cuenta, MEJORAS[id].costo * INVERSIONES.venta.mejoras * condicion);
}

/** Lo que cuesta renovar todas las mesas del club: la fracción del precio de hoy por lo gastado de cada una. */
export function costoDeRenovarMesas(cuenta, club) {
  const deTorneo = mesasDeTorneoDelClub(club);
  const precios = (club.mesas - deTorneo) * INVERSIONES.mesa.comun + deTorneo * INVERSIONES.mesa.deTorneo;
  return precio(cuenta, precios * DESGASTE.renovacion.mesas * (1 - condicionDeMesas(club)));
}

/** Lo que cuesta renovar una mejora: la fracción de su costo por lo gastado. */
export function costoDeRenovarMejora(cuenta, club, id) {
  return precio(cuenta, MEJORAS[id].costo * DESGASTE.renovacion.mejoras * (1 - condicionDeMejora(club, id)));
}

/** Lo que costaría hoy dejar todo el local como nuevo: las mesas y cada mejora, por lo gastado. */
export const costoDeRenovarTodo = (cuenta, club) => costoDeRenovarMesas(cuenta, club) + mejorasDelClub(club).reduce((s, id) => s + costoDeRenovarMejora(cuenta, club, id), 0);

/** Por qué no se puede instalar una mejora, o `null` si se puede. */
export function motivoDeNoInstalar(club, id) {
  const mejora = MEJORAS[id];
  if (!mejora) return `No existe la mejora ${id}`;
  if (mejorasDelClub(club).includes(id)) return `El local ya tiene ${mejora.nombre.toLowerCase()}`;
  if (club.mesas < mejora.mesasMinimas) return `${mejora.nombre} pide un local de ${mejora.mesasMinimas} mesas o más`;
  if (mejorasEnObra(club).includes(id)) return `${mejora.nombre} ya está en obra`;
  if (mejorasDelClub(club).length + mejorasEnObra(club).length >= topeDeMejoras(club)) return `El local aguanta ${topeDeMejoras(club)} mejoras con ${club.mesas} mesas`;
  return motivoPorLaObraGrande(club, semanasDeMejora(id));
}
