// Si al club propio le conviene sumar una mesa (v0.127.0; valores en CRECER de data/club.js): cuánto cuesta, cuánto dejaría por semana con sus lugares ocupados y en
// cuánto se paga. Solo informa: la suma el dueño (engine/club/inversiones.js), con la caja, con plata propia o con el banco. `otraMesa` no toca nada.

import { CRECER, GASTOS, INGRESOS, INVERSIONES, SOCIOS } from '../../data/club.js';
import { precio } from '../economia/cuenta.js';
import { cuentaDelClub, cuotaDeSocio, gestionDelDueño } from './caja.js';
import { costoDeMesaNueva, ingresoPorSocioDelLocal } from './local.js';
import { cupoDeSocios, sociosDelClub } from './lugar.js';

/** Lo que deja un socio por semana, a precios de hoy: su cuota, la cantina y las clases que toman los socios de hoy, en promedio. */
function loQueDejaUnSocio(partida, club, socios) {
  const { economia, club: propio } = partida;
  const conClases = socios.filter((j) => j.tomaClases && j.edad >= 8).length / Math.max(1, socios.length);
  return cuotaDeSocio(economia, club, propio.cuotaFactor) * INGRESOS.cobranza + precio(economia, ingresoPorSocioDelLocal(club) + conClases * INGRESOS.clasePrivada * INGRESOS.comisionDeClases);
}

/**
 * La cuenta de una mesa más.
 * @returns {{ lleno: boolean, entra: boolean, costo: number, deja: number, semanas: number|null, conviene: boolean }} `entra`: el local da para otra; `deja`: por semana, con sus
 *   lugares ocupados y sin contar un profe más; `semanas`: en cuántas se paga (null si no deja nada); `conviene`: está lleno, entra otra, deja plata y el club paga lo que gasta
 */
export function otraMesa(partida) {
  const { economia, mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const socios = sociosDelClub(mundo, club.id);
  const lleno = socios.length >= cupoDeSocios(club) * CRECER.llenoDesde;
  const entra = club.mesas < INVERSIONES.ampliarLocal.maximoDeMesas;
  const costo = costoDeMesaNueva(economia);
  const gasto = precio(economia, (GASTOS.alquilerPorMesa * (GASTOS.zonaDelAlquiler[club.zona] ?? 1) + GASTOS.mantenimientoPorMesa) * gestionDelDueño(partida));
  const deja = SOCIOS.porMesa * loQueDejaUnSocio(partida, club, socios) - gasto;
  return { lleno, entra, costo, deja, semanas: deja > 0 ? Math.ceil(costo / deja) : null, conviene: lleno && entra && deja > 0 && cuentaDelClub(partida).alcanza };
}

/** Avisa que el club se llenó y le conviene otra mesa, una vez por cada tamaño del local (`club.avisoDeOtraMesa`, opcional: con cuántas mesas avisó). @returns {Array} el freno `clubLleno` */
export function avisarSiConvieneOtraMesa(partida) {
  const { club: propio, mundo } = partida;
  const { mesas } = mundo.clubes.find((c) => c.id === propio.clubId);
  if (propio.avisoDeOtraMesa === mesas) return [];
  const { conviene, costo, deja, semanas } = otraMesa(partida);
  if (!conviene) return [];
  propio.avisoDeOtraMesa = mesas;
  return [{ tipo: 'clubLleno', mesas, socios: sociosDelClub(mundo, propio.clubId).length, costo: Math.round(costo), dejaPorSemana: Math.round(deja), semanas }];
}
