// La caja del club propio (v0.29): la plata del club va aparte de la del dueño (partida.club.caja, con la misma forma que
// una cuenta personal: saldo, préstamos, lo asentado en la semana y en el año). Cada semana entran las cuotas, las clases y
// los negocios y los auspicios (v0.41), y salen el alquiler, el mantenimiento, los profes, el community manager, las inscripciones, el sueldo del dueño y las cuotas de los
// préstamos. El dueño retira ganancias a mano (retirarGanancias) y puede aportar plata propia. Con deuda pasada de
// margen el club entra en apuros y, mucho más allá, en quiebra. Valores en data/club.js.

import { GASTOS, INGRESOS, CAJA } from '../../data/club.js';
import { GASTOS_FIJOS, PRESTAMOS, DEUDA } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { asentar, ingresoMedio, precio } from '../economia/cuenta.js';
import { cobrarCuotas, deudaTotal } from '../economia/prestamos.js';
import { sociosDelClub } from './socios.js';
import { cerrarSemanaDeRedesDelClub } from '../redes/club.js';

/** Una caja vacía. */
export function crearCajaDelClub() {
  return {
    saldo: 0, prestamos: [], semana: { ingresos: {}, gastos: {} }, anual: { ingresos: {}, gastos: {} }, anios: [],
    picoDeDeuda: 0, totales: { ingresos: 0, gastos: 0 }, gastoDeLaSemana: 0, enApuros: false,
  };
}

/** La cuota semanal de un socio con la cuota que puso el dueño (la estándar de la economía por el factor). */
export function cuotaDeSocio(cuenta, club, cuotaFactor) {
  return precio(cuenta, (GASTOS_FIJOS.cuotaDelClub.base + GASTOS_FIJOS.cuotaDelClub.porNivelDelClub * club.nivel) * cuotaFactor);
}

/** Lo que gasta el club por semana en lo que no se evita (sin sueldo del dueño ni cuotas de préstamos), a precios de hoy. */
export function gastosFijosDelClub(partida) {
  const { economia: cuenta, mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  return gastosFijosDe(cuenta, {
    mesas: club.mesas, zona: club.zona, profes: club.profes.filter((p) => !p.usuario),
    administrador: !!propio.administrador, kinesiologo: !!propio.kinesiologo, communityManager: !!propio.redes?.communityManager, inscripciones: propio.inscripciones,
  });
}

/**
 * Lo mismo para un club que todavía no existe o se mira desde afuera (v0.39.1): sirve para calcular cuánta plata de
 * trabajo hace falta antes de abrirlo. `profes` son los contratados (sin el dueño).
 */
export function gastosFijosDe(cuenta, { mesas, zona, profes = [], administrador = false, kinesiologo = false, communityManager = false, inscripciones = { liga: true, copa: true } }) {
  const alquiler = GASTOS.alquilerPorMesa * (GASTOS.zonaDelAlquiler[zona] ?? 1);
  const sueldos = profes.reduce((s, p) => s + GASTOS.sueldoDeProfe.base + GASTOS.sueldoDeProfe.porPuntoDeNivel * p.nivel, 0);
  const base = mesas * (alquiler + GASTOS.mantenimientoPorMesa) + GASTOS.servicios + sueldos
    + (administrador ? GASTOS.sueldoDelAdministrador : 0) + (kinesiologo ? GASTOS.sueldoDelKinesiologo : 0) + (communityManager ? GASTOS.sueldoDelCommunityManager : 0)
    + ((inscripciones.liga ? GASTOS.inscripcionLiga : 0) + (inscripciones.copa ? GASTOS.inscripcionCopa : 0)) / SEMANAS_POR_ANIO;
  return precio(cuenta, base);
}

/** Hasta cuánto puede deber el club antes de entrar en apuros. */
export function margenDelClub(partida) {
  return gastosFijosDelClub(partida) * CAJA.margenDeDeudaEnSemanas;
}

/** Cuánto se puede retirar sin dejar al club por debajo de su reserva. */
export function retirable(partida) {
  const { caja } = partida.club;
  return Math.max(0, Math.floor(caja.saldo - gastosFijosDelClub(partida) * CAJA.reservaDeSemanas));
}

/** El máximo que le prestan al dueño para el club (contra su ingreso medio, menos lo que ya debe el club). */
export function maximoDePrestamoDelClub(partida, deudaDelClub = 0) {
  const { economia } = partida;
  const banco = PRESTAMOS.banco;
  if (partida.usuario.edad < banco.edadMinima) return 0;
  return Math.max(0, Math.floor(ingresoMedio(economia) * CAJA.prestamoMaximoSobreSueldo - deudaDelClub));
}

/** Toma un préstamo del banco para el club (queda en su caja). @returns {{ ok: boolean, motivo?: string }} */
export function pedirPrestamoDelClub(partida, caja, monto) {
  const maximo = maximoDePrestamoDelClub(partida, deudaTotal(caja));
  if (monto <= 0) return { ok: false, motivo: 'Monto inválido' };
  if (monto > maximo) return { ok: false, motivo: maximo > 0 ? `El banco presta hasta ${maximo}` : 'El banco no le presta' };
  caja.prestamos.push({ origen: 'banco', principal: monto, restante: monto, cuotaDeCapital: monto / CAJA.cuotasDelPrestamo, tasaAnual: PRESTAMOS.banco.tasaAnual });
  asentar(caja, 'ingreso', 'prestamo', monto);
  return { ok: true };
}

/** El dueño pone plata propia en la caja del club. */
export function aportarAlClub(partida, monto) {
  const { economia, club } = partida;
  const m = Math.floor(Math.min(monto, Math.max(0, economia.saldo)));
  if (m <= 0) return 0;
  economia.saldo -= m;
  economia.anual.gastos.aporteAlClub = (economia.anual.gastos.aporteAlClub ?? 0) + m;
  asentar(club.caja, 'ingreso', 'aporteDelDueño', m);
  club.aportes += m;
  return m;
}

/**
 * Asienta la semana del club y cierra su caja.
 * @param {object} hecho { ventas (reventa de material), tmt ({ ingreso, gasto } o null), sueldo (lo que le correspondería de principal), retirar (monto o 'todo') }
 * @returns {{ frenos: Array, retiro: number, sueldoPagado: number }} el retiro y el sueldo son lo que pasa a la cuenta del dueño
 */
export function liquidarClub(partida, { ventas, tmt, sueldo, retirar, anioAntes }) {
  const { economia: cuenta, mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  const caja = propio.caja;
  const frenos = [];
  caja.semana = { ingresos: {}, gastos: {} };

  const socios = sociosDelClub(mundo, club.id);
  asentar(caja, 'ingreso', 'cuotas', socios.length * cuotaDeSocio(cuenta, club, propio.cuotaFactor) * INGRESOS.cobranza);
  asentar(caja, 'ingreso', 'clases', socios.filter((j) => j.tomaClases && j.edad >= 8).length * precio(cuenta, INGRESOS.clasePrivada) * INGRESOS.comisionDeClases);
  asentar(caja, 'ingreso', 'reventa', ventas);
  if (tmt?.ok) {
    asentar(caja, 'ingreso', 'tmtPropio', tmt.ingreso);
    asentar(caja, 'gasto', 'tmtPropio', tmt.gasto);
  }
  // Redes del club (v0.41): visibilidad, community manager y lo que pagan los auspicios.
  frenos.push(...cerrarSemanaDeRedesDelClub(partida, caja));

  const zona = GASTOS.zonaDelAlquiler[club.zona] ?? 1;
  const profes = club.profes.filter((p) => !p.usuario);
  asentar(caja, 'gasto', 'alquiler', precio(cuenta, club.mesas * GASTOS.alquilerPorMesa * zona));
  asentar(caja, 'gasto', 'mantenimiento', precio(cuenta, club.mesas * GASTOS.mantenimientoPorMesa + GASTOS.servicios));
  asentar(caja, 'gasto', 'sueldosDeProfes', precio(cuenta, profes.reduce((s, p) => s + GASTOS.sueldoDeProfe.base + GASTOS.sueldoDeProfe.porPuntoDeNivel * p.nivel, 0)));
  if (propio.administrador) asentar(caja, 'gasto', 'administrador', precio(cuenta, GASTOS.sueldoDelAdministrador));
  if (propio.kinesiologo) asentar(caja, 'gasto', 'kinesiologo', precio(cuenta, GASTOS.sueldoDelKinesiologo));
  asentar(caja, 'gasto', 'inscripciones', precio(cuenta, ((propio.inscripciones.liga ? GASTOS.inscripcionLiga : 0) + (propio.inscripciones.copa ? GASTOS.inscripcionCopa : 0)) / SEMANAS_POR_ANIO));

  // Los préstamos se pagan primero. Después el dueño se paga su sueldo de principal, pero solo hasta lo que el club ganó en la
  // semana: un club que recién arranca no le puede pagar lo que paga uno grande.
  cobrarCuotas(caja);
  const neto = sumar(caja.semana.ingresos) - sumar(caja.semana.gastos);
  const sueldoPagado = asentar(caja, 'gasto', 'sueldoDelDueño', Math.min(sueldo, Math.max(0, neto)));
  if (caja.saldo < 0) asentar(caja, 'gasto', 'interesDelSaldo', -caja.saldo * DEUDA.interesDescubiertoAnual / SEMANAS_POR_ANIO);

  // El dueño retira lo que sobra de la reserva.
  let retiro = 0;
  if (retirar) {
    retiro = Math.min(retirable(partida), retirar === 'todo' ? Infinity : retirar);
    if (retiro > 0) {
      caja.saldo -= retiro;
      caja.anual.gastos.retiroDelDueño = (caja.anual.gastos.retiroDelDueño ?? 0) + retiro;
      propio.retiros += retiro;
    } else retiro = 0;
  }
  caja.gastoDeLaSemana = Object.values(caja.semana.gastos).reduce((s, m) => s + m, 0) - (caja.semana.gastos.interesDelSaldo ?? 0);

  const margen = margenDelClub(partida);
  if (!caja.enApuros && caja.saldo < -margen) {
    caja.enApuros = true;
    frenos.push({ tipo: 'clubEnApuros', saldo: Math.round(caja.saldo), margen: Math.round(margen) });
  } else if (caja.enApuros && caja.saldo > -margen * 0.5) caja.enApuros = false;
  if (caja.saldo < -margen * CAJA.quiebraEnMargenes) frenos.push({ tipo: 'clubEnQuiebra', saldo: Math.round(caja.saldo) });
  caja.picoDeDeuda = Math.min(caja.picoDeDeuda, caja.saldo);

  if (mundo.anio !== anioAntes) {
    caja.anios.push({
      anio: anioAntes, ingresos: sumar(caja.anual.ingresos), gastos: sumar(caja.anual.gastos), saldo: Math.round(caja.saldo),
      socios: socios.length, mesas: club.mesas, nivel: Math.round(club.nivel),
    });
    caja.anual = { ingresos: {}, gastos: {} };
  }
  return { frenos, retiro, sueldoPagado };
}

const sumar = (o) => Object.values(o).reduce((a, b) => a + b, 0);
