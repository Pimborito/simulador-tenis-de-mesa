// El cierre de la cuenta de cada semana (v0.27), igual para el jugador y el entrenador: se cobran los préstamos, el
// interés del saldo negativo, se mira el margen de deuda (la familia ayuda, después hay una semana de ajuste y, si ya no
// hay salida, la quiebra), el índice de inflación sube y, al cambiar el año, se guarda la foto del año.
// Frenos: ayudaDeLaFamilia { monto }, semanaDeAjuste, deuda { saldo, margen }, salirDeLaDeuda { opciones } (v0.117.0: el jugador puede ponerse a trabajar antes de
// quebrar), quiebra. El jugador no quiebra la misma semana en que entra en ajuste.

import { DEUDA, INDEPENDENCIA } from '../../data/economia.js';
import { formasDeTrabajarMas } from '../carrera/estudioYTrabajo.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { asentar, anotarSemana, avanzarIndice, ingresoPropioDeLaSemana, margenDeDeuda, precio } from './cuenta.js';
import { cobrarCuotas } from './prestamos.js';
import { edadMaximaDeAyuda, renovarAyuda } from './familia.js';

/**
 * @param {object} partida
 * @param {number} anioAntes el año de la partida al empezar la semana
 * @param {{ puedeQuebrar: boolean }} opciones el jugador adulto puede quebrar (tiene que dejar de jugar); el entrenador y los chicos, no
 * @returns {Array} frenos
 */
export function cerrarLaCuenta(partida, anioAntes, { puedeQuebrar = false } = {}) {
  const { economia: cuenta, usuario, mundo } = partida;
  const frenos = [];
  const saldoAnterior = cuenta.historial.at(-1)?.saldo ?? 0;
  const yaEstabaEnAjuste = cuenta.enAjuste;

  cobrarCuotas(cuenta);
  if (cuenta.saldo < 0) asentar(cuenta, 'gasto', 'interesDelSaldo', -cuenta.saldo * DEUDA.interesDescubiertoAnual / SEMANAS_POR_ANIO);

  cuenta.recientes.push(ingresoPropioDeLaSemana(cuenta));
  if (cuenta.recientes.length > DEUDA.semanasDeIngresoMedio) cuenta.recientes.shift();

  const margen = margenDeDeuda(cuenta);
  if (cuenta.saldo < -margen && usuario.edad < edadMaximaDeAyuda()) {
    const monto = Math.min(cuenta.familia.ayudaDisponible, Math.max(precio(cuenta, DEUDA.ayudaMinima), -margen - cuenta.saldo));
    if (monto > 0) {
      cuenta.familia.ayudaDisponible -= monto;
      asentar(cuenta, 'ingreso', 'ayudaDeLaFamilia', monto);
      frenos.push({ tipo: 'ayudaDeLaFamilia', monto: Math.round(monto) });
    }
  }
  if (!cuenta.enAjuste && cuenta.saldo < -margen) {
    cuenta.enAjuste = true;
    usuario.material = 'basico'; // en la semana de ajuste se vuelve al material básico
    frenos.push({ tipo: 'semanaDeAjuste' });
  } else if (cuenta.enAjuste && cuenta.saldo > -margen * DEUDA.ajuste.salidaConSaldoMayorA) {
    cuenta.enAjuste = false;
  }
  if (cuenta.saldo < 0 && !cuenta.enAjuste && cuenta.saldo < -margen * 0.8) frenos.push({ tipo: 'deuda', saldo: Math.round(cuenta.saldo), margen });
  cuenta.picoDeDeuda = Math.min(cuenta.picoDeDeuda, cuenta.saldo);
  const yaSabia = partida.etapa !== 'jugador' || yaEstabaEnAjuste;
  const quiebra = puedeQuebrar && yaSabia && usuario.edad >= INDEPENDENCIA.desdeEdad && cuenta.saldo < -margen * DEUDA.quiebraMargenes;
  if (quiebra) frenos.push({ tipo: 'quiebra' });
  else if (partida.etapa === 'jugador' && !usuario.residencia) {
    const otraVez = -margen * DEUDA.ofrecerTrabajoOtraVezEnMargenes;
    const opciones = (cuenta.enAjuste && !yaEstabaEnAjuste) || (cuenta.saldo < otraVez && saldoAnterior >= otraVez) ? formasDeTrabajarMas(partida) : [];
    if (opciones.length) frenos.push({ tipo: 'salirDeLaDeuda', saldo: Math.round(cuenta.saldo), opciones });
  }

  // La semana que se cierra: el mundo ya avanzó, así que es la anterior (la última del año si cambió el año).
  anotarSemana(cuenta, anioAntes, mundo.anio !== anioAntes ? SEMANAS_POR_ANIO : mundo.semana - 1);
  avanzarIndice(cuenta, mundo.anio);
  if (mundo.anio !== anioAntes) {
    cuenta.anios.push({ anio: anioAntes, ingresos: cuenta.anual.ingresos, gastos: cuenta.anual.gastos, saldo: Math.round(cuenta.saldo) });
    cuenta.anual = { ingresos: {}, gastos: {} };
    renovarAyuda(cuenta, usuario.edad);
  }
  return frenos;
}
