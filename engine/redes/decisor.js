// Decisor automático de las redes y los sponsors (v0.41): publica lo que piden los contratos (y una por semana para crecer),
// contrata un community manager cuando la fama y la plata lo permiten, acepta las ofertas que caben y rechaza las demás. Lo usan
// los decisores de la carrera, del entrenador y del club (y las pruebas de vidas); sirve de sugerencia para las pantallas. No es
// parte de las reglas: todo se puede decidir a mano con las funciones de redes.js y club.js.

import { REDES, REDES_DEL_CLUB, SPONSORS } from '../../data/redes.js';
import { GASTOS } from '../../data/club.js';
import { precio } from '../economia/cuenta.js';
import {
  famaDeLaPersona, publicacionesNecesarias, contratarCommunityManager, despedirCommunityManager, aceptarSponsor, rechazarSponsors,
} from './redes.js';
import { famaDelClub, publicacionesNecesariasDelClub, aceptarAuspicio, rechazarAuspicios } from './club.js';

// Cómo decide: cuántas publicaciones hace por semana aunque no las pida un contrato, desde qué fama contrata un community
// manager y con cuántas semanas de su sueldo en la cuenta.
const PERFIL = { publicacionesPorSemana: 1, communityManagerDesdeFama: 15, semanasDeSueldoDeReserva: 26, semanasParaDespedirlo: 4, famaParaPublicarElEntrenador: SPONSORS.escalones.comercio.fama };

/**
 * Cuántas veces publica esta semana (y, si corresponde, contrata o despide al community manager). El jugador publica siempre
 * una; el entrenador, que gasta una acción de su semana, solo si ya tiene fama para sponsors o contratos que lo piden.
 * @returns {number}
 */
export function publicacionesDeLaSemana(partida) {
  const { usuario, redes, economia } = partida;
  if (usuario.edad < REDES.edadMinima) return 0;
  const sueldo = precio(economia, REDES.communityManager.sueldoSemanal);
  // Al entrenador las marcas le pagan menos: lo contrata recién cuando sus contratos lo pagan solos.
  const loPaganLasMarcas = partida.etapa !== 'entrenador' || redes.contratos.reduce((suma, c) => suma + precio(economia, c.pagoSemanal), 0) > sueldo;
  if (!redes.communityManager && loPaganLasMarcas && famaDeLaPersona(partida) >= PERFIL.communityManagerDesdeFama && economia.saldo > sueldo * PERFIL.semanasDeSueldoDeReserva) contratarCommunityManager(partida);
  else if (redes.communityManager && economia.saldo < sueldo * PERFIL.semanasParaDespedirlo) despedirCommunityManager(partida);
  const base = partida.etapa === 'entrenador' && !redes.contratos.length && famaDeLaPersona(partida) < PERFIL.famaParaPublicarElEntrenador ? 0 : PERFIL.publicacionesPorSemana;
  const delCm = redes.communityManager ? REDES.communityManager.publicacionesPorSemana : 0;
  return Math.max(base - delCm, publicacionesNecesarias(partida));
}

/** Acepta las ofertas de marcas que caben (la que más paga primero) y rechaza el resto. @returns {Array<string>} lo que decidió */
export function responderSponsors(partida) {
  const hechos = [];
  for (const o of [...partida.redes.ofertas].sort((a, b) => b.pagoSemanal - a.pagoSemanal)) {
    if (aceptarSponsor(partida, o.id).ok) hechos.push(`sponsor:${o.marca}`);
  }
  rechazarSponsors(partida);
  return hechos;
}

/** Lo mismo con los auspicios del club propio. */
export function responderAuspicios(partida) {
  const hechos = [];
  if (!partida.club) return hechos;
  for (const o of [...partida.club.redes.ofertas].sort((a, b) => b.pagoSemanal - a.pagoSemanal)) {
    if (aceptarAuspicio(partida, o.id).ok) hechos.push(`auspicio:${o.marca}`);
  }
  rechazarAuspicios(partida);
  return hechos;
}

/**
 * Qué decide el dueño por las redes del club: cuántas veces publica y si tiene community manager (solo un club con muchos
 * socios y la caja con reserva, porque su sueldo pesa como el de un profe).
 * @param {number} reserva la caja que tiene que quedar de reserva (CAJA.reservaDeSemanas de gastos fijos)
 * @param {number} socios
 */
export function decisionesDeRedesDelClub(partida, { reserva, socios }) {
  const { redes, caja } = partida.club;
  const d = {};
  const conFama = famaDelClub(partida) >= REDES_DEL_CLUB.escalones.comercio.fama;
  d.publicar = Math.max(redes.contratos.length || conFama ? PERFIL.publicacionesPorSemana : 0, publicacionesNecesariasDelClub(partida));
  const sueldoDelCm = GASTOS.sueldoDelCommunityManager;
  if (!redes.communityManager && conFama && socios >= 20 && caja.saldo > reserva * 1.5 + precio(partida.economia, sueldoDelCm)) d.communityManager = true;
  else if (redes.communityManager && caja.saldo < reserva * 0.3) d.communityManager = false;
  return d;
}
