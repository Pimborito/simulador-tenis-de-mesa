// La caja del club propio (v0.29): la plata del club va aparte de la del dueño (partida.club.caja, con la misma forma que
// una cuenta personal: saldo, préstamos, lo asentado en la semana y en el año). Cada semana entran las cuotas, las clases y
// los negocios y los auspicios (v0.41), y salen el alquiler, el mantenimiento, los profes, el community manager, las inscripciones, el sueldo del dueño y las cuotas de los
// préstamos. El dueño retira ganancias a mano (retirarGanancias) y puede aportar plata propia. Con deuda pasada de
// margen el club entra en apuros y, mucho más allá, en quiebra (v0.71: antes de quebrar, el banco hace vender las mesas y mejoras que sobran; la cantina del local
// también paga). Valores en data/club.js.

import { GASTOS, INGRESOS, CAJA, SOSTEN } from '../../data/club.js';
import { PRESTAMOS, DEUDA } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';
import { asentar, ingresoMedio, precio } from '../economia/cuenta.js';
import { armarPrestamo, cobrarCuotas, cuotaDeLaSemana, deudaTotal } from '../economia/prestamos.js';
import { sociosDelClub } from './lugar.js';
import { sueldoDeProfe } from './personal.js';
import { mantenimientoDelLocal, ingresoPorSocioDelLocal, costoDeRenovarTodo } from './local.js';
import { ventaForzosa } from './venta.js';
import { pagarAlVendedor } from './pagoAlVendedor.js';
import { revisarCamisetas } from './camisetas.js';
import { cerrarSemanaDeRedesDelClub } from '../redes/club.js';
import { gastoDelCentro, semanaDelCentroPropio } from './altoRendimiento.js';

/** Una caja vacía. */
export function crearCajaDelClub() {
  return {
    saldo: 0, prestamos: [], semana: { ingresos: {}, gastos: {} }, anual: { ingresos: {}, gastos: {} }, anios: [],
    picoDeDeuda: 0, totales: { ingresos: 0, gastos: 0 }, gastoDeLaSemana: 0, enApuros: false,
  };
}

/** La cuota semanal de un socio con la cuota que puso el dueño (la estándar por el factor). */
export function cuotaDeSocio(cuenta, club, cuotaFactor) {
  return precio(cuenta, (INGRESOS.cuotaEstandar.base + INGRESOS.cuotaEstandar.porNivelDelClub * club.nivel) * cuotaFactor);
}

/** Cuánto gasta en el alquiler, el mantenimiento y los servicios: menos si el dueño estudió Administración (v0.117.0). */
export const gestionDelDueño = ({ entrenador }) => efectoDelTitulo(entrenador.formacion, 'gastosDelClub');

/** Lo que gasta el club por semana en lo que no se evita (sin sueldo del dueño ni cuotas de préstamos), a precios de hoy. */
export function gastosFijosDelClub(partida) {
  const { economia: cuenta, mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  return gastosFijosDe(cuenta, {
    mesas: club.mesas, zona: club.zona, profes: club.profes.filter((p) => !p.usuario), mejoras: club.mejoras, mesasDeTorneo: club.mesasDeTorneo,
    administrador: !!propio.administrador, kinesiologo: !!propio.kinesiologo, communityManager: !!propio.redes?.communityManager, inscripciones: propio.inscripciones, gestion: gestionDelDueño(partida),
    centro: club.altoRendimiento,
  });
}

/**
 * Lo mismo para un club que todavía no existe o se mira desde afuera (v0.39.1): sirve para calcular cuánta plata de
 * trabajo hace falta antes de abrirlo. `profes` son los contratados (sin el dueño); `gestion`, ver gestionDelDueño.
 */
export function gastosFijosDe(cuenta, { mesas, zona, profes = [], mejoras = [], mesasDeTorneo = 0, administrador = false, kinesiologo = false, communityManager = false, inscripciones = { liga: true, copa: true }, gestion = 1, centro = null }) {
  const alquiler = GASTOS.alquilerPorMesa * (GASTOS.zonaDelAlquiler[zona] ?? 1);
  const sueldos = profes.reduce((s, p) => s + GASTOS.sueldoDeProfe.base + GASTOS.sueldoDeProfe.porPuntoDeNivel * p.nivel, 0);
  const base = (mesas * (alquiler + GASTOS.mantenimientoPorMesa) + GASTOS.servicios + mantenimientoDelLocal({ mesas, mejoras, mesasDeTorneo })) * gestion + sueldos
    + (administrador ? GASTOS.sueldoDelAdministrador : 0) + (kinesiologo ? GASTOS.sueldoDelKinesiologo : 0) + (communityManager ? GASTOS.sueldoDelCommunityManager : 0)
    + (centro ? gastoDelCentro(centro.entrenador.tipo) : 0)
    + ((inscripciones.liga ? GASTOS.inscripcionLiga : 0) + (inscripciones.copa ? GASTOS.inscripcionCopa : 0)) / SEMANAS_POR_ANIO;
  return precio(cuenta, base);
}

/** Lo que paga el club esta semana por sus préstamos. */
const cuotasDePrestamos = (caja) => caja.prestamos.reduce((s, p) => { const { capital, interes } = cuotaDeLaSemana(p); return s + capital + interes; }, 0);

/** La plata que el dueño no puede sacar de la caja: unas semanas de gastos fijos y de cuotas de los préstamos (v0.103.0: antes no contaba los préstamos). */
export const reservaDelClub = (partida) => (gastosFijosDelClub(partida) + cuotasDePrestamos(partida.club.caja)) * CAJA.reservaDeSemanas;

/** Cuánto le falta a la caja para tener la reserva y lo que hoy costaría dejar el local como nuevo (0 si ya lo tiene). */
export function loQueFaltaJuntar(partida) {
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  return Math.max(0, reservaDelClub(partida) + costoDeRenovarTodo(partida.economia, club) - partida.club.caja.saldo);
}

/** Lo que cobra por semana de cuotas, con los socios de hoy. */
export function cuotasDelClub(partida) {
  const { economia, mundo, club: propio } = partida;
  const club = mundo.clubes.find((c) => c.id === propio.clubId);
  return sociosDelClub(mundo, club.id).length * cuotaDeSocio(economia, club, propio.cuotaFactor) * INGRESOS.cobranza;
}

/**
 * Lo que el club cobra cada semana sin contar lo que viene a golpes (el TMT propio, la reventa, los préstamos y lo que pone el dueño): lo de la última semana cerrada
 * (cuotas, clases, cantina y auspicios) o, en un club recién abierto, solo las cuotas de hoy (v0.78.1).
 */
export function ingresoRegularDelClub(partida) {
  const NO_REGULARES = ['tmtPropio', 'reventa', 'prestamo', 'aporteDelDueño', 'ventaDeMesas', 'ventaDeMejoras', 'ventaDelCentro'];
  const regular = Object.entries(partida.club.caja.semana?.ingresos ?? {}).reduce((t, [concepto, monto]) => (NO_REGULARES.includes(concepto) ? t : t + monto), 0);
  return Math.max(cuotasDelClub(partida), regular);
}

/**
 * Si el club se sostiene (v0.103.0): lo que entra regularmente contra los gastos fijos y las cuotas de sus préstamos, y qué profes se pagan con lo que queda después de lo demás (en el
 * orden en que están).
 * @returns {{ ingreso: number, gastos: number, sobra: number, alcanza: boolean, sePagan: Set<string> }} sobra puede ser negativo
 */
export function cuentaDelClub(partida) {
  const club = partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
  const profes = club.profes.filter((p) => !p.usuario);
  const sueldo = (p) => sueldoDeProfe(partida, p);
  const ingreso = ingresoRegularDelClub(partida);
  const gastos = gastosFijosDelClub(partida) + cuotasDePrestamos(partida.club.caja);
  let queda = ingreso - gastos + profes.reduce((s, p) => s + sueldo(p), 0);
  const sePagan = new Set();
  for (const p of profes) {
    if (queda < sueldo(p)) continue;
    queda -= sueldo(p);
    sePagan.add(p.id);
  }
  return { ingreso, gastos, sobra: ingreso - gastos, alcanza: ingreso >= gastos, sePagan };
}

/** Si hace varias semanas que el club no cubre lo que gasta. */
export const noCubreHaceRato = ({ club }) => (club.semanasSinCubrir ?? 0) >= SOSTEN.semanasSinCubrirParaAvisar;

/** Cuenta las semanas seguidas en que el club no cubre lo que gasta (`club.semanasSinCubrir`, opcional). @returns {Array} el freno `clubNoCubre`, una vez */
function revisarSiCubre(partida) {
  const { club: propio, mundo } = partida;
  const cuenta = cuentaDelClub(partida);
  if (cuenta.alcanza) { delete propio.semanasSinCubrir; return []; }
  propio.semanasSinCubrir = (propio.semanasSinCubrir ?? 0) + 1;
  if (propio.semanasSinCubrir !== SOSTEN.semanasSinCubrirParaAvisar) return [];
  const profesSinPagar = mundo.clubes.find((c) => c.id === propio.clubId).profes.filter((p) => !p.usuario && !cuenta.sePagan.has(p.id)).map((p) => p.nombre);
  return [{ tipo: 'clubNoCubre', faltan: Math.round(-cuenta.sobra), profesSinPagar, semanasQueAguanta: Math.max(0, Math.floor(propio.caja.saldo / -cuenta.sobra)) }];
}

/** Hasta cuánto puede deber el club antes de entrar en apuros. */
export function margenDelClub(partida) {
  return gastosFijosDelClub(partida) * CAJA.margenDeDeudaEnSemanas;
}

/** Cuánto se puede retirar sin dejar al club por debajo de su reserva. */
export function retirable(partida) {
  const { caja } = partida.club;
  return Math.max(0, Math.floor(caja.saldo - reservaDelClub(partida)));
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
  caja.prestamos.push(armarPrestamo('banco', monto, { cuotas: CAJA.cuotasDelPrestamo, tasaAnual: PRESTAMOS.banco.tasaAnual }));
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

/** Qué parte de su sueldo saca el dueño (v0.127.0; `club.parteDelSueldo`, opcional: sin elegir, entero). Lo que no saca queda en la caja. */
export const parteDelSueldo = ({ club }) => club.parteDelSueldo ?? 1;

/** Elige qué parte de su sueldo saca desde esta semana: una de CAJA.partesDelSueldo. @returns {{ ok: boolean, motivo?: string }} */
export function elegirParteDelSueldo({ club }, parte) {
  if (!CAJA.partesDelSueldo.includes(parte)) return { ok: false, motivo: 'El sueldo se saca entero, la mitad o nada' };
  if (parte === 1) delete club.parteDelSueldo; else club.parteDelSueldo = parte;
  return { ok: true };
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
  asentar(caja, 'ingreso', 'cantina', precio(cuenta, ingresoPorSocioDelLocal(club) * socios.length));
  asentar(caja, 'ingreso', 'reventa', ventas);
  if (tmt?.ok) {
    asentar(caja, 'ingreso', 'tmtPropio', tmt.ingreso);
    asentar(caja, 'gasto', 'tmtPropio', tmt.gasto);
  }
  // Redes del club (v0.41): visibilidad, community manager y lo que pagan los auspicios.
  frenos.push(...cerrarSemanaDeRedesDelClub(partida, caja));

  const zona = GASTOS.zonaDelAlquiler[club.zona] ?? 1;
  const gestion = gestionDelDueño(partida);
  const profes = club.profes.filter((p) => !p.usuario);
  asentar(caja, 'gasto', 'alquiler', precio(cuenta, club.mesas * GASTOS.alquilerPorMesa * zona * gestion));
  asentar(caja, 'gasto', 'mantenimiento', precio(cuenta, (club.mesas * GASTOS.mantenimientoPorMesa + GASTOS.servicios + mantenimientoDelLocal(club)) * gestion));
  asentar(caja, 'gasto', 'sueldosDeProfes', precio(cuenta, profes.reduce((s, p) => s + GASTOS.sueldoDeProfe.base + GASTOS.sueldoDeProfe.porPuntoDeNivel * p.nivel, 0)));
  if (propio.administrador) asentar(caja, 'gasto', 'administrador', precio(cuenta, GASTOS.sueldoDelAdministrador));
  if (propio.kinesiologo) asentar(caja, 'gasto', 'kinesiologo', precio(cuenta, GASTOS.sueldoDelKinesiologo));
  asentar(caja, 'gasto', 'inscripciones', precio(cuenta, ((propio.inscripciones.liga ? GASTOS.inscripcionLiga : 0) + (propio.inscripciones.copa ? GASTOS.inscripcionCopa : 0)) / SEMANAS_POR_ANIO));

  frenos.push(...semanaDelCentroPropio(partida)); // con la caja en rojo no se paga (v0.129.0)

  // Los préstamos se pagan primero. Después el dueño se paga su sueldo de principal, pero solo hasta lo que el club ganó en la
  // semana y la parte que eligió: un club que recién arranca no le puede pagar lo que paga uno grande. Mientras la caja no tenga su reserva, una parte de la ganancia queda en el club
  // (v0.103.1: si no, el sueldo se la llevaba entera, la inflación achicaba la caja y nunca alcanzaba para renovar el local).
  cobrarCuotas(caja, caja.prestamos.filter((p) => p.origen === 'banco'));
  frenos.push(...pagarAlVendedor(caja));
  const neto = sumar(caja.semana.ingresos) - sumar(caja.semana.gastos);
  const ganancia = Math.max(0, neto);
  const seGuarda = Math.min(ganancia * CAJA.parteQueSeGuarda, loQueFaltaJuntar(partida));
  const elegido = Math.min(sueldo, ganancia) * parteDelSueldo(partida);
  const sueldoPagado = asentar(caja, 'gasto', 'sueldoDelDueño', Math.min(elegido, ganancia - seGuarda));
  propio.sueldoGuardado = Math.round(elegido - sueldoPagado); // lo que el dueño dejó de cobrar esta semana por eso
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

  // Con la caja más allá del margen de quiebra, el banco hace vender lo que sobra del local antes de dejar quebrar al club (v0.71).
  if (caja.saldo < -margenDelClub(partida) * CAJA.quiebraEnMargenes) {
    const vendido = ventaForzosa(partida, { hasta: -margenDelClub(partida) });
    if (vendido) frenos.push({ tipo: 'clubVendioActivos', mesas: vendido.mesas, mejoras: vendido.mejoras, centro: vendido.centro, recupero: Math.round(vendido.recupero), sociosQueSeFueron: vendido.seFueron.length, saldo: Math.round(caja.saldo) });
  }
  const margen = margenDelClub(partida);
  if (!caja.enApuros && caja.saldo < -margen) {
    caja.enApuros = true;
    frenos.push({ tipo: 'clubEnApuros', saldo: Math.round(caja.saldo), margen: Math.round(margen) });
  } else if (caja.enApuros && caja.saldo > -margen * 0.5) caja.enApuros = false;
  if (caja.saldo < -margen * CAJA.quiebraEnMargenes) frenos.push({ tipo: 'clubEnQuiebra', saldo: Math.round(caja.saldo) });
  frenos.push(...revisarSiCubre(partida));
  frenos.push(...revisarCamisetas(partida));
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
