// El personal del club propio (v0.29): contratar y despedir profes (cobran por semana según su nivel) y el administrador, que
// se ocupa de la gestión del club para que el dueño no gaste tiempo de su semana. Valores en data/club.js (GASTOS).

import { GASTOS } from '../../data/club.js';
import { crearProfe } from '../mundo.js';
import { precio } from '../economia/cuenta.js';
import { limitar } from '../util.js';
import { aplicarActividad } from '../estado.js';
import { sesionDeKinesiologia } from '../lesiones.js';
import { sociosDelClub } from './lugar.js';
import { ajusteDeKinesiologia } from './local.js';

/** Cuántos profes (sin el dueño) puede sostener el club: uno cada tres mesas, más uno. */
export function maximoDeProfes(club) {
  return Math.ceil(club.mesas / 3) + 1;
}

/** Contrata un profe de un nivel pedido (el nivel real sale algo disperso). */
export function contratarProfe(partida, { nivel }) {
  const { mundo, azar, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  if (club.profes.filter((p) => !p.usuario).length >= maximoDeProfes(club)) return { ok: false, motivo: 'El club no necesita más profes por ahora' };
  const profe = crearProfe(club, azar);
  profe.nivel = Math.round(limitar(nivel + azar.normal(0, 4), GASTOS.nivelDeProfe.minimo, GASTOS.nivelDeProfe.maximo));
  profe.contratado = true;
  club.profes.push(profe);
  // El dueño deja de ser el que recibe a todos los socios nuevos.
  const del = club.profes.find((p) => p.usuario);
  if (del) del.soloAsignados = true;
  return { ok: true, profe };
}

/** El sueldo semanal de un profe, a precios de hoy. */
export function sueldoDeProfe(partida, profe) {
  return precio(partida.economia, GASTOS.sueldoDeProfe.base + GASTOS.sueldoDeProfe.porPuntoDeNivel * profe.nivel);
}

/** Lo que cuesta despedirlo, a precios de hoy. */
export const indemnizacionDeProfe = (partida, profe) => sueldoDeProfe(partida, profe) * GASTOS.semanasDeIndemnizacion;

/** Los niveles que se pueden pedir al contratar, cada uno con lo que cobraría (el que llega sale unos puntos arriba o abajo). */
export function nivelesQueSePiden(partida) {
  const { minimo, maximo, paso } = GASTOS.nivelDeProfe;
  return Array.from({ length: Math.floor((maximo - minimo) / paso) + 1 }, (_, i) => minimo + i * paso).map((nivel) => ({ nivel, sueldo: sueldoDeProfe(partida, { nivel }) }));
}

/** Despide a un profe: sus alumnos pasan a otros (con su indemnización). */
export function despedirProfe(partida, profeId) {
  const { mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const profe = club.profes.find((p) => p.id === profeId);
  if (!profe || profe.usuario) return { ok: false, motivo: 'Ese profe no se puede despedir' };
  if (club.profes.length <= 1) return { ok: false, motivo: 'El club se queda sin profes' };
  const indemnizacion = indemnizacionDeProfe(partida, profe);
  club.profes = club.profes.filter((p) => p.id !== profeId);
  for (const j of mundo.jugadores) if (j.profeId === profeId) j.profeId = null;
  const solos = club.profes.filter((p) => !p.usuario).length === 0;
  const del = club.profes.find((p) => p.usuario);
  if (del && solos) del.soloAsignados = false;
  propio.caja.saldo -= indemnizacion;
  propio.caja.anual.gastos.indemnizaciones = (propio.caja.anual.gastos.indemnizaciones ?? 0) + indemnizacion;
  return { ok: true, indemnizacion };
}

/** Pone o saca al administrador. */
export function ponerAdministrador(partida, si) {
  partida.club.administrador = si ? { nivel: 50 } : null;
  return { ok: true };
}

/** Pone o saca al kinesiólogo del club (v0.39). */
export function ponerKinesiologo(partida, si) {
  partida.club.kinesiologo = Boolean(si);
  return { ok: true };
}

/**
 * Con kinesiólogo en el club, una sesión gratis por semana a cada socio lesionado o volviendo de una lesión (los alumnos del
 * dueño entre ellos). Se llama antes de que el mundo avance la semana.
 * @returns {number} cuántos socios atendió
 */
export function sesionesDelKinesiologo(partida) {
  if (!partida.club?.kinesiologo) return 0;
  const ajuste = ajusteDeKinesiologia(partida.mundo.clubes.find((c) => c.id === partida.club.clubId)); // la sala de kinesiología (v0.72)
  let atendidos = 0;
  for (const j of sociosDelClub(partida.mundo, partida.club.clubId)) {
    if (!j.estado.lesion && !j.estado.volviendo) continue;
    aplicarActividad(j, 'kinesiologia');
    sesionDeKinesiologia(j, ajuste);
    atendidos += 1;
  }
  return atendidos;
}
