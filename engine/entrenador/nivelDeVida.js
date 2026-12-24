// El nivel de vida del entrenador (v0.100.0; números en data/nivelDeVida.js): el estrés que le deja cada semana, su vivienda, su auto y las vacaciones.
// El estrés es `usuario.estado.estres`, el mismo que trae de jugador y que mueven los eventos de vida. Con el estrés alto tiene una acción menos.
//
// `entrenador.vida` (opcional): { vivienda: 'departamento' | 'casa', auto: true, vacaciones: el último año en que se tomó, semana: la cuenta del estrés de la
// última semana }. Sin nada comprado, alquila, que es lo que ya paga en la vida diaria.

import { ESTRES_DEL_ENTRENADOR as E, VIVIENDAS, AUTO, VACACIONES } from '../../data/nivelDeVida.js';
import { ENTRENADOR } from '../../data/economia.js';
import { asentar, margenDeDeuda, precio } from '../economia/cuenta.js';
import { gastoDeVida } from '../economia/familia.js';
import { interpolar, limitar } from '../util.js';

const vidaDe = (entrenador) => (entrenador.vida ??= {});
export const viviendaDe = (entrenador) => entrenador.vida?.vivienda ?? 'alquiler';
export const tieneAuto = (entrenador) => Boolean(entrenador.vida?.auto);

// ---------------------------------------------------------------------------------------------------
// El estrés

export const estaPasadoDeEstres = (usuario) => usuario.estado.estres >= E.alto;

/** Si ya está cargado y le conviene dejar un rato libre, antes de pasarse. */
export const convieneAflojar = (usuario) => usuario.estado.estres >= E.aflojarDesde;

/** Las acciones que pierde esta semana por el estrés. */
export const accionesQueSacaElEstres = (usuario) => (estaPasadoDeEstres(usuario) ? E.accionesDeMenos : 0);

/**
 * El estrés de la semana que terminó: lo que sumó y lo que bajó cada cosa.
 * @param {{ usadas: number, libre: number, torneos: number, clubEnApuros: boolean, vacaciones: boolean }} semana
 * @returns {Array} frenos: `estresAlto` cuando pasa el límite
 */
export function cerrarSemanaDeEstres({ usuario, entrenador, economia }, { usadas, libre, torneos, clubEnApuros, vacaciones }) {
  const antes = usuario.estado.estres;
  const causas = {
    tiempo: vacaciones ? 0 : interpolar(E.porTiempoGastado, usadas / libre),
    torneos: Math.min(E.maximoPorTorneos, torneos * E.porTorneo) * (tieneAuto(entrenador) ? AUTO.estresDeLosTorneos : 1),
    enRojo: economia.saldo < 0 ? E.enRojo : 0,
    clubEnApuros: clubEnApuros ? E.clubEnApuros : 0,
    vivienda: VIVIENDAS[viviendaDe(entrenador)].estres,
    vacaciones: vacaciones ? VACACIONES.estres : 0,
    vuelta: (E.deBase - antes) * E.vuelta,
  };
  usuario.estado.estres = limitar(antes + Object.values(causas).reduce((a, b) => a + b, 0));
  vidaDe(entrenador).semana = { antes, despues: usuario.estado.estres, causas };
  return antes < E.alto && estaPasadoDeEstres(usuario) ? [{ tipo: 'estresAlto', accionesDeMenos: E.accionesDeMenos }] : [];
}

// ---------------------------------------------------------------------------------------------------
// La plata

/** Lo que cuesta un viaje a una competencia o a ver a un chico (con auto, la mitad). */
export const costoDeUnViaje = ({ economia, entrenador }) => precio(economia, ENTRENADOR.viajeDeScouting) * (tieneAuto(entrenador) ? AUTO.viajes : 1);

/** Lo que paga por semana de vida diaria, casa y auto: el dueño no paga la parte del alquiler. @returns {{ vida, vivienda, auto }} */
export function gastosDeSuVida({ economia, entrenador, usuario }) {
  const vivienda = viviendaDe(entrenador);
  const vida = gastoDeVida(economia, usuario.edad);
  return {
    vida: vivienda === 'alquiler' ? vida : vida * (1 - VIVIENDAS.parteDelAlquiler),
    vivienda: precio(economia, VIVIENDAS[vivienda].gastoSemanal), auto: tieneAuto(entrenador) ? precio(economia, AUTO.gastoSemanal) : 0,
  };
}

const BIENES = ['departamento', 'casa', 'auto'];
const datosDe = (que) => (que === 'auto' ? AUTO : VIVIENDAS[que]);
const tiene = (entrenador, que) => (que === 'auto' ? tieneAuto(entrenador) : viviendaDe(entrenador) === que);

export const precioDelBien = (economia, que) => precio(economia, datosDe(que).precio);

/** Por cuánto se vende hoy. */
export const valorDelBien = (economia, que) => precioDelBien(economia, que) * (que === 'auto' ? AUTO : VIVIENDAS).valorDeReventa;

/** Lo que valen hoy su casa y su auto (cuentan en el patrimonio). */
export const valorDeSusBienes = ({ economia, entrenador }) => (entrenador ? BIENES.filter((que) => tiene(entrenador, que)).reduce((s, que) => s + valorDelBien(economia, que), 0) : 0);

/** Lo que tiene que poner para comprar algo: si ya tiene otra vivienda, la entrega en parte de pago (puede dar negativo: le devuelven). */
export function loQueHayQuePoner({ economia, entrenador }, que) {
  const entrega = que !== 'auto' && viviendaDe(entrenador) !== 'alquiler' ? valorDelBien(economia, viviendaDe(entrenador)) : 0;
  return precioDelBien(economia, que) - entrega;
}

/** Por qué no puede comprarlo hoy (null si puede). */
export function motivoDeNoComprar(partida, que) {
  if (tiene(partida.entrenador, que)) return 'Ya es tuyo';
  if (partida.economia.saldo < Math.max(0, loQueHayQuePoner(partida, que))) return 'No te alcanza la plata';
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function comprarBien(partida, que) {
  if (!BIENES.includes(que)) return { ok: false, motivo: `No se puede comprar "${que}". Lo que hay: ${BIENES.join(', ')}` };
  const motivo = motivoDeNoComprar(partida, que);
  if (motivo) return { ok: false, motivo };
  const { economia, entrenador } = partida;
  if (que !== 'auto' && viviendaDe(entrenador) !== 'alquiler') venderBien(partida, viviendaDe(entrenador));
  asentar(economia, 'gasto', 'compraDeBienes', precioDelBien(economia, que));
  Object.assign(vidaDe(entrenador), que === 'auto' ? { auto: true } : { vivienda: que });
  return { ok: true };
}

/** Vende la casa (vuelve a alquilar) o el auto. @returns {{ ok: boolean, motivo?: string, valor?: number }} */
export function venderBien({ economia, entrenador }, que) {
  if (!BIENES.includes(que) || !tiene(entrenador, que)) return { ok: false, motivo: 'No es tuyo' };
  const valor = valorDelBien(economia, que);
  asentar(economia, 'ingreso', 'ventaDeBienes', valor);
  delete entrenador.vida[que === 'auto' ? 'auto' : 'vivienda'];
  return { ok: true, valor };
}

/** Con una deuda que ya no puede sostener, vende lo que tiene antes de quebrar: primero el auto y después la casa. @returns {Array} frenos */
export function venderParaPagar(partida) {
  const { economia, entrenador } = partida;
  const vendidos = [];
  for (const que of ['auto', viviendaDe(entrenador)]) {
    if (economia.saldo >= -margenDeDeuda(economia)) break;
    const { ok, valor } = venderBien(partida, que);
    if (ok) vendidos.push({ que, valor: Math.round(valor) });
  }
  return vendidos.length ? [{ tipo: 'bienesVendidos', vendidos, saldo: Math.round(economia.saldo) }] : [];
}

// ---------------------------------------------------------------------------------------------------
// Las vacaciones

export const costoDeLasVacaciones = ({ economia }) => precio(economia, VACACIONES.precio);

/** Por qué no se puede ir esta semana, sin mirar la plata (null si puede). */
export const motivoDeNoVacaciones = ({ entrenador, mundo }) => (entrenador.vida?.vacaciones === mundo.anio ? 'Ya te tomaste las vacaciones de este año' : null);

export function tomarseVacaciones({ entrenador, mundo }) {
  vidaDe(entrenador).vacaciones = mundo.anio;
}
