// Lo que cuesta y lo que da cada cosa (v0.27), en pesos de hoy (ya con el índice de inflación de la cuenta). Los precios
// de base están en data/economia.js. Acá no se toca la cuenta: solo se calculan montos.

import { GASTOS_FIJOS, PRECIOS, INGRESO_POR_FRANJA, PREMIOS, MONEDA, SEMANAS_POR_MES } from '../../data/economia.js';
import { COSTO_DEL_TORNEO } from '../../data/internacional/circuito.js';
import { precio } from './cuenta.js';

/** La cuota semanal del club (con beca en ese club, no se paga). */
export function cuotaDelClub(cuenta, club, usuario) {
  if (!club || usuario.beca?.clubId === club.id) return 0;
  return precio(cuenta, GASTOS_FIJOS.cuotaDelClub.base + GASTOS_FIJOS.cuotaDelClub.porNivelDelClub * club.nivel);
}

/** El material de la semana (gomas, maderas, pelotas): crece con el nivel; con beca, la mitad. */
export function materialDeLaSemana(cuenta, nivelDelJugador, conBeca) {
  const base = GASTOS_FIJOS.material.base + GASTOS_FIJOS.material.porNivelDelJugador * nivelDelJugador;
  return precio(cuenta, conBeca ? base / 2 : base);
}

/** Lo que cuesta anotarse a un tipo de evento (0 si no cuesta). */
export function costoDeInscripcion(cuenta, tipo) {
  return precio(cuenta, PRECIOS.inscripcion[tipo] ?? 0);
}

/** Un torneo de afuera según adónde hay que ir (ver COSTO_DEL_TORNEO, en dólares). */
export function costoDeTorneoInternacional(cuenta, destino) {
  return precio(cuenta, (COSTO_DEL_TORNEO[destino] ?? 0) * MONEDA.dolar);
}

/** Lo que costó un viaje anotado en el historial (los torneos por destino; la vuelta de Europa trae su costo en dólares). */
export function costoDelViaje(cuenta, viaje) {
  return COSTO_DEL_TORNEO[viaje.destino] !== undefined ? costoDeTorneoInternacional(cuenta, viaje.destino) : precio(cuenta, viaje.costo * MONEDA.dolar);
}

/** El destino de un torneo del calendario internacional (como lo registra registrarViajes en wtt.js). */
export function destinoDelTorneo(torneo) {
  if (torneo.pais === 'argentina') return 'local';
  return torneo.sede === 'america' ? 'america' : 'otroContinente';
}

/** El módulo de un curso de entrenador, según el nivel. */
export function costoDelModulo(cuenta, nivel) {
  return precio(cuenta, PRECIOS.cursoPorModulo[nivel] ?? 0);
}

/** Lo que paga una franja de trabajo, clases o dar una mano en el club. */
export function ingresoDeLaFranja(cuenta, actividad) {
  return precio(cuenta, INGRESO_POR_FRANJA[actividad] ?? 0);
}

/** Los premios por los títulos de la semana (lista de claves de carrera.titulos). */
export function premiosDeLosTitulos(cuenta, titulos) {
  return precio(cuenta, titulos.reduce((s, t) => s + (PREMIOS[t] ?? 0), 0));
}

/** El sueldo de una semana de un contrato de Europa (euros por mes). */
export function sueldoEuropeoSemanal(cuenta, sueldoPorMes) {
  return precio(cuenta, (sueldoPorMes * MONEDA.euro) / SEMANAS_POR_MES);
}
