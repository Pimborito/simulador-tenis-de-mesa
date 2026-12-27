// La casa y el auto (v0.132.0; números en data/bienes.js): comprarlos, venderlos, lo que gastan por semana y lo que le cambian. Valen de jugador y de entrenador.
//
// `usuario.bienes` (opcional): { vivienda: 'departamento' | 'casa', auto: true }. Sin nada comprado alquila, que es lo que ya paga en la vida diaria.

import { AUTO, BIENES, VIVIENDAS } from '../../data/bienes.js';
import { asentar, margenDeDeuda, precio } from './cuenta.js';
import { gastoDeVida } from './familia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { limitar } from '../util.js';

const CUALES = ['departamento', 'casa', 'auto'];
const datosDe = (que) => (que === 'auto' ? AUTO : VIVIENDAS[que]);

export const viviendaDe = (usuario) => usuario.bienes?.vivienda ?? 'alquiler';
export const tieneAuto = (usuario) => Boolean(usuario.bienes?.auto);
const tiene = (usuario, que) => (que === 'auto' ? tieneAuto(usuario) : viviendaDe(usuario) === que);

/** La parte de la vida diaria que es el alquiler. */
const alquilerPorSemana = ({ economia, usuario }) => gastoDeVida(economia, usuario.edad) * VIVIENDAS.parteDelAlquiler;

/** Lo que paga por semana de vida diaria, casa y auto: el dueño no paga la parte del alquiler. @returns {{ vida, vivienda, auto }} */
export function gastosDeSuVida(partida) {
  const { economia, usuario } = partida;
  const vivienda = viviendaDe(usuario);
  return {
    vida: gastoDeVida(economia, usuario.edad) - (vivienda === 'alquiler' ? 0 : alquilerPorSemana(partida)),
    vivienda: precio(economia, VIVIENDAS[vivienda].gastoSemanal), auto: tieneAuto(usuario) ? precio(economia, AUTO.gastoSemanal) : 0,
  };
}

/** Lo que cansa y lo que cuesta un viaje al club (`costoViaje` de data/geografia.js) si va en su auto. */
export const enSuAuto = (usuario, viaje) => (tieneAuto(usuario) ? { ...viaje, cansancio: viaje.cansancio * AUTO.cansancioDelViaje, costo: viaje.costo * AUTO.viajes } : viaje);

/** Los gastos de la cuenta que el auto baja a la mitad: ir a entrenar y, de entrenador, ver chicos y acompañar a sus alumnos. */
const VIAJES_EN_AUTO = ['viajes', 'viajesDeScouting', 'viajesDeCompetencia'];
const enViajes = ({ gastos }) => VIAJES_EN_AUTO.reduce((suma, concepto) => suma + (gastos[concepto] ?? 0), 0);

/**
 * Lo que deja de pagar por semana con cada cosa, antes de sus gastos (v0.139.0): el alquiler o la mitad de los viajes. Sin auto, sale de lo que viajó por semana en lo que va del
 * año (la primera semana, en el año anterior); con auto, es lo que le ahorró la última semana. Viviendo en Europa la casa no le ahorra nada: el alquiler de acá ya no lo paga.
 */
export function loQueAhorra(partida, que) {
  const { economia, usuario, mundo } = partida;
  if (que !== 'auto') return usuario.residencia ? 0 : alquilerPorSemana(partida);
  if (tieneAuto(usuario)) return economia.semana.gastos.gastosDelAuto ? enViajes(economia.semana) * (1 / AUTO.viajes - 1) : 0; // la semana en que lo compra todavía no lo usó
  const jugadas = mundo.semana - 1;
  const porSemana = jugadas ? enViajes(economia.anual) / jugadas : economia.anios.length ? enViajes(economia.anios.at(-1)) / SEMANAS_POR_ANIO : 0;
  return porSemana * (1 - AUTO.viajes);
}

/** De jugador, lo que descansa en una semana en su casa (de entrenador lo cuenta cerrarSemanaDeEstres de engine/entrenador/nivelDeVida.js). */
export function descansarEnSuCasa(usuario) {
  if (!usuario.residencia) usuario.estado.estres = limitar(usuario.estado.estres + VIVIENDAS[viviendaDe(usuario)].estres);
}

export const precioDelBien = (economia, que) => precio(economia, datosDe(que).precio);

/** Por cuánto se vende hoy. */
export const valorDelBien = (economia, que) => precioDelBien(economia, que) * (que === 'auto' ? AUTO : VIVIENDAS).valorDeReventa;

/** Lo que valen hoy su casa y su auto (cuentan en el patrimonio). */
export const valorDeSusBienes = ({ economia, usuario }) => bienesQueTiene(usuario).reduce((s, que) => s + valorDelBien(economia, que), 0);

/** Lo que puede vender: el auto y la vivienda, si son suyos. */
export const bienesQueTiene = (usuario) => CUALES.filter((que) => tiene(usuario, que));

/** Lo que tiene que poner para comprar algo: si ya tiene otra vivienda, la entrega en parte de pago (puede dar negativo: le devuelven). */
export function loQueHayQuePoner({ economia, usuario }, que) {
  const entrega = que !== 'auto' && viviendaDe(usuario) !== 'alquiler' ? valorDelBien(economia, viviendaDe(usuario)) : 0;
  return precioDelBien(economia, que) - entrega;
}

/** Por qué no puede comprarlo hoy (null si puede). */
export function motivoDeNoComprar(partida, que) {
  const { usuario, economia } = partida;
  if (tiene(usuario, que)) return 'Ya es tuyo';
  if (usuario.edad < BIENES.edadMinima) return `Se puede desde los ${BIENES.edadMinima} años`;
  if (economia.saldo < Math.max(0, loQueHayQuePoner(partida, que))) return 'No te alcanza la plata';
  return null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function comprarBien(partida, que) {
  if (!CUALES.includes(que)) return { ok: false, motivo: `No se puede comprar "${que}". Lo que hay: ${CUALES.join(', ')}` };
  const motivo = motivoDeNoComprar(partida, que);
  if (motivo) return { ok: false, motivo };
  const { economia, usuario } = partida;
  if (que !== 'auto' && viviendaDe(usuario) !== 'alquiler') venderBien(partida, viviendaDe(usuario));
  asentar(economia, 'gasto', 'compraDeBienes', precioDelBien(economia, que));
  usuario.bienes = { ...usuario.bienes, ...(que === 'auto' ? { auto: true } : { vivienda: que }) };
  return { ok: true };
}

/** Vende la casa (vuelve a alquilar) o el auto. @returns {{ ok: boolean, motivo?: string, valor?: number }} */
export function venderBien({ economia, usuario }, que) {
  if (!CUALES.includes(que) || !tiene(usuario, que)) return { ok: false, motivo: 'No es tuyo' };
  const valor = valorDelBien(economia, que);
  asentar(economia, 'ingreso', 'ventaDeBienes', valor);
  delete usuario.bienes[que === 'auto' ? 'auto' : 'vivienda'];
  return { ok: true, valor };
}

/** Con una deuda que ya no puede sostener, vende lo que tiene antes de quebrar: primero el auto y después la casa. @returns {Array} frenos */
export function venderParaPagar(partida) {
  const { economia, usuario } = partida;
  const vendidos = [];
  for (const que of ['auto', viviendaDe(usuario)]) {
    if (economia.saldo >= -margenDeDeuda(economia)) break;
    const { ok, valor } = venderBien(partida, que);
    if (ok) vendidos.push({ que, valor: Math.round(valor) });
  }
  return vendidos.length ? [{ tipo: 'bienesVendidos', vendidos, saldo: Math.round(economia.saldo) }] : [];
}

/** Lo primero que puede comprar dejando guardado `guardar`: el departamento, el auto o la casa. Para los decisores automáticos. @returns {string|null} */
export function loPrimeroQuePuedeComprar(partida, { disponible = partida.economia.saldo, guardar }) {
  return ['departamento', 'auto', 'casa'].filter((que) => que !== 'departamento' || viviendaDe(partida.usuario) === 'alquiler')
    .find((que) => !motivoDeNoComprar(partida, que) && disponible - guardar >= loQueHayQuePoner(partida, que)) ?? null;
}
