// Los turnos de entrenamiento de un club (v0.75): en qué días y franjas de la semana se entrena. Son funciones puras del club: el turno de un
// club sale de su id (no se guarda y no cambia con los años), salvo el de un club propio, cuyo dueño puede elegirlos (`club.turnos`, una lista de
// `{ dia, franja }`). Valen solo para el usuario: restringen su plantilla (engine/carrera/vida.js) y no cambian nada de los jugadores del mundo.
// Los datos están en data/turnos.js.

import { estaEnMirandela } from '../internacional/mirandela.js';
import { TURNOS } from '../../data/turnos.js';
import { CLUBES_INSTITUCIONALES } from '../../data/clubes.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';

const hash = (texto) => { let h = 0; for (const c of String(texto)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** La clave de una franja de la semana, `lunes:tarde`. */
export const claveDeTurno = (dia, franja) => `${dia}:${franja}`;

/** Los turnos que tiene un club por su id: los primeros de uno de los órdenes, tantos como le toquen. */
export function turnosPorDefecto(club) {
  const h = hash(club.id);
  const tipo = CLUBES_INSTITUCIONALES.includes(club.id) ? TURNOS.institucionales : TURNOS.privados;
  const cantidad = tipo.base + (h >>> 3) % tipo.variacion;
  return TURNOS.ordenes[h % TURNOS.ordenes.length].slice(0, cantidad).map(([dia, franja]) => ({ dia, franja }));
}

/** Los turnos del club: los que eligió su dueño o, si no, los de su id. */
export const turnosDelClub = (club) => club.turnos ?? turnosPorDefecto(club);

/** Si el club entrena en ese día y esa franja. */
export const esTurnoDelClub = (club, dia, franja) => turnosDelClub(club).some((t) => t.dia === dia && t.franja === franja);

/** Los turnos del club del usuario, o null si no hay restricción (sin club en el mundo, o en Mirandela, donde los turnos los arma el centro). */
export function turnosDelUsuario(mundo, usuario) {
  if (estaEnMirandela(mundo, usuario)) return null;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  return club && !club.cerrado ? turnosDelClub(club) : null;
}

/** Los turnos escritos para mostrar: `lunes tarde, miercoles tarde`. */
export const textoDeTurnos = (turnos) => turnos.map((t) => `${t.dia} ${t.franja}`).join(', ');

/** El dueño de un club propio elige sus turnos: de 3 a 7, sin repetir. @returns {{ ok: boolean, motivo?: string }} */
export function elegirTurnos(partida, turnos) {
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  if (!Array.isArray(turnos) || turnos.length < TURNOS.minimo || turnos.length > TURNOS.maximo) return { ok: false, motivo: `Un club abre entre ${TURNOS.minimo} y ${TURNOS.maximo} turnos por semana` };
  const claves = new Set();
  for (const t of turnos) {
    if (!DIAS.includes(t?.dia) || !FRANJAS.includes(t?.franja)) return { ok: false, motivo: `Turno inválido: ${JSON.stringify(t)}. Días: ${DIAS.join(', ')}; franjas: ${FRANJAS.join(', ')}` };
    claves.add(claveDeTurno(t.dia, t.franja));
  }
  if (claves.size !== turnos.length) return { ok: false, motivo: 'Hay turnos repetidos' };
  club.turnos = turnos.map(({ dia, franja }) => ({ dia, franja }));
  return { ok: true };
}
