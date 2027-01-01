// Las decisiones del dueño en la semana (v0.29), dentro de decisiones.club de la semana del entrenador:
//   cuotaFactor (0,6 a 1,8 de la cuota estándar), contratar: [nivel de cada profe], despedir: [ids], mesas: n,
//   mesasDeTorneo: n (pasa n mesas comunes a de torneo), renovarMesas: true y renovarMejoras: [ids] (v0.73: vuelven a condición 1), mejorar: [ids de MEJORAS], venderMesas: n, venderMejoras: [ids], financiar: true (v0.71: el banco presta lo que falta para estas inversiones),
//   turnos: [{ dia, franja }] (v0.75: de 3 a 7 turnos de entrenamiento que ofrece el club), administrador: true | false, kinesiologo: true | false, communityManager: true | false (v0.41), inscripciones: { liga, copa }, retirar: monto | 'todo',
//   camisetas: { marca, parteDelClub: 1 | 0.5 | 0, auspiciante?: true, patron? } (v0.175.0, engine/club/encargoDeCamisetas.js),
//   parteDelSueldo: 1 | 0.5 | 0 (v0.127.0: cuánto de su sueldo saca el dueño), aportar: monto, prestamo: monto, publicar: cuántas veces publica por el club (v0.41; una acción cada vez), salir: 'vender' | 'cerrar'
// Cada decisión de gestión gasta una acción de la semana (ADMINISTRACION.accionesPorSemana si hay administrador: ninguna).
// Retirar y aportar plata o elegir cuánto sueldo saca no gastan tiempo. Devuelve lo que pasó, para los avisos.

import { INGRESOS } from '../../data/club.js';
import { limitar } from '../util.js';
import { contratarProfe, despedirProfe, ponerAdministrador, ponerKinesiologo } from './personal.js';
import { agregarMesas, subirMesasATorneo, instalarMejora, renovarMesas, renovarMejora } from './inversiones.js';
import { venderMesas, venderMejora } from './venta.js';
import { aportarAlClub, elegirParteDelSueldo, parteDelSueldo, pedirPrestamoDelClub } from './caja.js';
import { salirDelClub } from './fundar.js';
import { elegirTurnos } from './turnos.js';
import { encargarCamisetas } from './encargoDeCamisetas.js';
import { ponerCommunityManagerDelClub, anotarPublicacionesDelClub } from '../redes/club.js';

/**
 * @param {Function} hacer (costo, motivo) => boolean, el presupuesto de acciones de la semana
 * @returns {{ hechos: Array<string>, avisos: Array<string>, retirar: number|string|null, salio: object|null }}
 */
export function aplicarDecisionesDelClub(partida, d, hacer) {
  const resultado = { hechos: [], avisos: [], retirar: null, salio: null };
  if (!partida.club || !d) return resultado;
  const propio = partida.club;
  const gestion = (motivo) => propio.administrador || hacer(1, motivo);
  const intentar = (r, hecho) => (r.ok ? resultado.hechos.push(hecho) : resultado.avisos.push(r.motivo));

  if (d.salir) {
    resultado.salio = salirDelClub(partida, d.salir);
    resultado.hechos.push(d.salir);
    return resultado;
  }
  if (d.administrador !== undefined && !!d.administrador !== !!propio.administrador) intentar(ponerAdministrador(partida, d.administrador), d.administrador ? 'administrador' : 'sinAdministrador');
  if (d.kinesiologo !== undefined && !!d.kinesiologo !== !!propio.kinesiologo) intentar(ponerKinesiologo(partida, d.kinesiologo), d.kinesiologo ? 'kinesiologo' : 'sinKinesiologo');
  if (d.communityManager !== undefined && !!d.communityManager !== propio.redes.communityManager) intentar(ponerCommunityManagerDelClub(partida, d.communityManager), d.communityManager ? 'communityManager' : 'sinCommunityManager');
  if (d.publicar) {
    let publicadas = 0;
    for (let i = 0; i < d.publicar; i++) if (hacer(1, 'publicar por el club')) publicadas += 1;
    if (anotarPublicacionesDelClub(partida, publicadas)) resultado.hechos.push('publicacion');
  }
  if (d.inscripciones) {
    propio.inscripciones = { liga: d.inscripciones.liga ?? propio.inscripciones.liga, copa: d.inscripciones.copa ?? propio.inscripciones.copa };
    const club = partida.mundo.clubes.find((c) => c.id === propio.clubId);
    club.liga = propio.inscripciones.liga;
    club.copa = propio.inscripciones.copa ? 'habitual' : 'ninguna';
  }
  if (d.cuotaFactor !== undefined && Math.abs(d.cuotaFactor - propio.cuotaFactor) > 1e-9 && gestion('cambiar la cuota')) {
    propio.cuotaFactor = limitar(d.cuotaFactor, INGRESOS.cuotaMinima, INGRESOS.cuotaMaxima);
    resultado.hechos.push('cuota');
  }
  if (d.parteDelSueldo !== undefined && d.parteDelSueldo !== parteDelSueldo(partida)) intentar(elegirParteDelSueldo(partida, d.parteDelSueldo), 'sueldo');
  if (d.turnos && gestion('cambiar los turnos')) intentar(elegirTurnos(partida, d.turnos), 'turnos');
  if (d.prestamo) intentar(pedirPrestamoDelClub(partida, propio.caja, d.prestamo), 'prestamo');
  if (d.aportar) { const m = aportarAlClub(partida, d.aportar); if (m > 0) resultado.hechos.push('aporte'); }
  // Primero los despidos: así con el plantel completo se puede cambiar un profe en la misma semana (v0.176.0).
  for (const id of d.despedir ?? []) if (gestion('despedir a un profe')) intentar(despedirProfe(partida, id), 'despido');
  for (const nivel of d.contratar ?? []) if (gestion('contratar un profe')) intentar(contratarProfe(partida, { nivel }), 'contrato');
  // Primero se vende (la plata entra a la caja) y después se invierte.
  for (const id of d.venderMejoras ?? []) if (gestion('vender una mejora')) intentar(venderMejora(partida, id), 'ventaDeMejora');
  if (d.venderMesas && gestion('vender mesas')) {
    const r = venderMesas(partida, d.venderMesas);
    intentar(r, 'ventaDeMesas');
    if (r.ok && r.seFueron.length) resultado.avisos.push(`Se fueron ${r.seFueron.length} socios por el cupo`);
  }
  const financiar = Boolean(d.financiar);
  if (d.mesas && gestion('sumar mesas')) intentar(agregarMesas(partida, d.mesas, { financiar }), 'mesas');
  if (d.mesasDeTorneo && gestion('pasar mesas a torneo')) intentar(subirMesasATorneo(partida, d.mesasDeTorneo, { financiar }), 'mesasDeTorneo');
  if (d.renovarMesas && gestion('renovar las mesas')) intentar(renovarMesas(partida, { financiar }), 'renovacionDeMesas');
  for (const id of d.renovarMejoras ?? []) if (gestion('renovar una mejora')) intentar(renovarMejora(partida, id, { financiar }), 'renovacionDeMejora');
  for (const id of d.mejorar ?? []) if (gestion('mejorar el local')) intentar(instalarMejora(partida, id, { financiar }), 'mejora');
  if (d.camisetas && gestion('encargar las camisetas')) {
    const r = encargarCamisetas(partida, d.camisetas);
    intentar(r, 'camisetas');
    if (r.ok && d.camisetas.auspiciante && !r.auspiciante) resultado.avisos.push('No apareció un auspiciante para las camisetas');
    if (r.ok && r.seFueron.length) resultado.avisos.push(`Se fueron ${r.seFueron.length} socios que no quisieron pagar las camisetas`);
  }
  resultado.retirar = d.retirar ?? null;
  return resultado;
}
