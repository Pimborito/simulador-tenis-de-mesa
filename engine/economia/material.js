// El material del jugador (v0.53): la calidad de gomas, maderas y pelotas que elige. Es un gasto de la semana (el costo se multiplica
// por `costo` de su calidad, ver `materialDeLaSemana`) que da un plus chico en el partido y en la recuperación (números en `MATERIAL`
// de data/economia.js). Sin elegir, es el básico. Solo el jugador del usuario lo tiene: los del mundo juegan siempre con el básico.

import { MATERIAL } from '../../data/economia.js';
import { materialDeLaSemana } from './costos.js';
import { nivelGeneral } from '../jugador.js';

/** La calidad de material del jugador (`basico` si no eligió). */
export function calidadDeMaterial(jugador) {
  return MATERIAL.calidades[jugador.material] ? jugador.material : 'basico';
}

/** Lo que cuesta por semana una calidad de material al jugador (con su nivel de hoy y su beca). */
export function costoSemanalDeMaterial(partida, calidad) {
  const { usuario, economia } = partida;
  return materialDeLaSemana(economia, nivelGeneral(usuario), Boolean(usuario.beca), calidad);
}

/** Si puede pasar a una calidad: tiene la edad, y plata para sostenerla `semanasDeReserva` semanas sin deber. */
export function puedeUsarMaterial(partida, calidad) {
  const datos = MATERIAL.calidades[calidad];
  if (!datos) return { ok: false, motivo: `No existe la calidad de material "${calidad}"` };
  if (partida.usuario.edad < MATERIAL.edadMinima) return { ok: false, motivo: `El material se elige desde los ${MATERIAL.edadMinima} años` };
  if (calidad === calidadDeMaterial(partida.usuario)) return { ok: false, motivo: 'Ya usás ese material' };
  const reserva = MATERIAL.semanasDeReserva * costoSemanalDeMaterial(partida, calidad);
  if (datos.costo > 1 && partida.economia.saldo < reserva) return { ok: false, motivo: `Para sostener ese material necesitás tener ahorrado el equivalente a ${MATERIAL.semanasDeReserva} semanas de su costo` };
  return { ok: true };
}

/** Cambia la calidad de material (vale desde la semana siguiente). */
export function cambiarDeMaterial(partida, calidad) {
  const r = puedeUsarMaterial(partida, calidad);
  if (!r.ok) return r;
  partida.usuario.material = calidad;
  return { ok: true };
}

/** Lo que suma en el partido (en niveles) el material del jugador. */
export function plusDeMaterial(jugador) {
  return MATERIAL.calidades[calidadDeMaterial(jugador)].plusEnPartido;
}
