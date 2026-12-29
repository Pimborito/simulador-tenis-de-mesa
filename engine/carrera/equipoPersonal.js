// El equipo personal del jugador (v0.132.0; números en data/equipoPersonal.js): un entrenador y un sparring propios, en tres niveles. Entrenan con él en los turnos de su club o
// de Mirandela, de a poco le corren el techo y en los partidos lo ayudan desde el banco. Cobran cada semana y, si la cuenta queda en rojo, se van.
//
// `usuario.equipoPersonal` (opcional): { nivel: 'enFormacion' | 'conExperiencia' | 'elite', desde: { anio, semana } }. Al pasar a entrenador lo deja.

import { conNivelMinimo } from '../progresion.js';
import { EQUIPO_PERSONAL as E } from '../../data/equipoPersonal.js';
import { precio } from '../economia/cuenta.js';
import { correrElTecho } from '../techoGanado.js';
import { clubDe, nivelGrupoClub } from '../mundo.js';
import { contextoDeEntrenamientoDelUsuario } from '../internacional/mirandela.js';
import { comoEstaConElGrupo } from './grupoDeCompetencia.js';
import { profeDelJugador } from './profe.js';

export const NIVELES_DEL_EQUIPO = Object.keys(E.niveles);
export const nivelDeSuEquipo = (usuario) => usuario.equipoPersonal?.nivel ?? null;
const suEquipo = (usuario) => E.niveles[nivelDeSuEquipo(usuario)] ?? null;

export const sueldoDelEquipo = (cuenta, nivel) => (nivel ? precio(cuenta, E.niveles[nivel].sueldoSemanal) : 0);

/** Con quién entrena en los turnos sin contar a su equipo: el profe y los compañeros de su club, o los del centro si está en Mirandela. @returns {{ profe, nivelSparring }} */
export function sinSuEquipo(partida) {
  const { mundo, usuario } = partida;
  const centro = contextoDeEntrenamientoDelUsuario(mundo, usuario);
  if (centro) return centro;
  const grupo = comoEstaConElGrupo(partida);
  return { profe: profeDelJugador(clubDe(mundo, usuario), usuario), nivelSparring: grupo?.adentro ? grupo.nivel : nivelGrupoClub(mundo, usuario.clubId) };
}

/** Con quién entrena en los turnos: su entrenador y su sparring, si son mejores que los que ya tiene ahí. @returns {{ profe, nivelSparring }} */
export function conSuEquipo(usuario, { profe, nivelSparring }) {
  const equipo = suEquipo(usuario);
  if (!equipo) return { profe, nivelSparring };
  return { profe: profe && conNivelMinimo(profe, equipo.entrenador), nivelSparring: Math.max(nivelSparring ?? 0, equipo.sparring) };
}

/** Lo que le deja al techo la semana, si entrenó en algún turno. */
export function semanaConSuEquipo(usuario, { sesionesDeClub }) {
  const equipo = suEquipo(usuario);
  if (equipo && sesionesDeClub) correrElTecho(usuario, { tope: equipo.techo, semanas: E.semanasDelTecho });
}

/** Por qué no puede tener ese equipo hoy (null si puede). */
export function motivoDeNoTenerEquipo({ usuario, economia }, nivel) {
  if (nivelDeSuEquipo(usuario) === nivel) return 'Ya es tu equipo';
  if (usuario.edad < E.edadMinima) return `Se puede desde los ${E.edadMinima} años`;
  if (economia.saldo < sueldoDelEquipo(economia, nivel) * E.semanasParaContratar) return `Hay que tener guardadas ${E.semanasParaContratar} semanas de su sueldo`;
  return null;
}

/** Contrata un equipo (reemplaza al que tenga) o, con `null`, lo deja. @returns {{ ok: boolean, motivo?: string }} */
export function elegirEquipoPersonal(partida, nivel) {
  const { usuario, mundo } = partida;
  if (nivel === null) {
    if (!usuario.equipoPersonal) return { ok: false, motivo: 'No tenés un equipo personal' };
    delete usuario.equipoPersonal;
    return { ok: true };
  }
  if (!E.niveles[nivel]) return { ok: false, motivo: `No hay un equipo "${nivel}". Los que hay: ${NIVELES_DEL_EQUIPO.join(', ')}` };
  const motivo = motivoDeNoTenerEquipo(partida, nivel);
  if (motivo) return { ok: false, motivo };
  usuario.equipoPersonal = { nivel, desde: { anio: mundo.anio, semana: mundo.semana } };
  return { ok: true };
}

/** El sueldo de la semana: con la cuenta en rojo, se van. @returns {{ sueldo: number, frenos: Array }} */
export function pagarAlEquipoPersonal({ usuario, economia }) {
  const nivel = nivelDeSuEquipo(usuario);
  if (!nivel) return { sueldo: 0, frenos: [] };
  if (economia.saldo >= 0) return { sueldo: sueldoDelEquipo(economia, nivel), frenos: [] };
  delete usuario.equipoPersonal;
  return { sueldo: 0, frenos: [{ tipo: 'equipoPersonalSeVa', nivel }] };
}
