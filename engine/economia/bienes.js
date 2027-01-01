// La casa y el auto (v0.132.0; números en data/bienes.js): comprarlos, venderlos, lo que gastan por semana y lo que le cambian. Valen de jugador y de entrenador.
// Desde la v0.178.0 también el lugar para los hijos, lo que cuestan y los arreglos de la vivienda propia.
//
// `usuario.bienes` (opcional): { vivienda: 'departamento' | 'casa', auto: true, ampliada: 1, arreglo: { toca, pendiente? } }. Sin vivienda comprada alquila,
// que es lo que ya paga en la vida diaria. `ampliada`, cuántos lugares sumó donde vive hoy; `toca`, la semana absoluta del próximo arreglo.

import { ARREGLOS, AUTO, BIENES, FALTA_DE_LUGAR, VIVIENDAS } from '../../data/bienes.js';
import { HOGAR } from '../../data/hogar.js';
import { hijosEnCasa } from '../carrera/hogar.js';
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

/** Cuántos hijos entran donde vive hoy. */
export const lugaresEnCasa = (usuario) => VIVIENDAS[viviendaDe(usuario)].lugares + (usuario.bienes?.ampliada ?? 0);

/** El próximo lugar que puede sumar donde vive hoy (`undefined` si ya sumó todos). */
export const proximoLugar = (usuario) => VIVIENDAS[viviendaDe(usuario)].masLugares[usuario.bienes?.ampliada ?? 0];

/** Si con `deMas` hijos más de los que viven con él no le alcanza el lugar. Viviendo en Europa no cuenta. */
export const faltaLugar = (partida, deMas = 0) => !partida.usuario.residencia && hijosEnCasa(partida) + deMas > lugaresEnCasa(partida.usuario);

/** El alquiler más grande se paga solo mientras le haga falta y viva acá. */
const extraDelAlquiler = (partida) => {
  const { usuario } = partida;
  if (viviendaDe(usuario) !== 'alquiler' || usuario.residencia) return 0;
  const pasos = Math.min(usuario.bienes?.ampliada ?? 0, hijosEnCasa(partida) - VIVIENDAS.alquiler.lugares);
  return pasos > 0 ? VIVIENDAS.alquiler.masLugares[pasos - 1].gastoSemanal : 0;
};

/** Lo que paga por semana de vida diaria, casa, auto e hijos: el dueño no paga la parte del alquiler. @returns {{ vida, vivienda, auto, hijos }} */
export function gastosDeSuVida(partida) {
  const { economia, usuario } = partida;
  const vivienda = viviendaDe(usuario);
  return {
    vida: gastoDeVida(economia, usuario.edad) - (vivienda === 'alquiler' ? 0 : alquilerPorSemana(partida)),
    vivienda: precio(economia, VIVIENDAS[vivienda].gastoSemanal + extraDelAlquiler(partida)), auto: tieneAuto(usuario) ? precio(economia, AUTO.gastoSemanal) : 0,
    hijos: precio(economia, HOGAR.hijos.gastoSemanal) * hijosEnCasa(partida),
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

/** Lo que su casa le cambia al estrés de la semana: lo que descansa en la propia (nada con un arreglo sin pagar) y lo que suma la falta de lugar. */
export const estresDeLaCasa = (partida) => ({
  vivienda: partida.usuario.bienes?.arreglo?.pendiente ? 0 : VIVIENDAS[viviendaDe(partida.usuario)].estres,
  sinLugar: faltaLugar(partida) ? FALTA_DE_LUGAR.estres : 0,
});

/** De jugador, el estrés de una semana en su casa (de entrenador lo cuenta cerrarSemanaDeEstres de engine/entrenador/nivelDeVida.js). */
export function descansarEnSuCasa(partida) {
  const { usuario } = partida;
  if (usuario.residencia) return;
  const { vivienda, sinLugar } = estresDeLaCasa(partida);
  usuario.estado.estres = limitar(usuario.estado.estres + vivienda + sinLugar);
}

/** Lo que cuesta hoy sumar un lugar donde vive (al alquilar más grande no se paga nada de entrada: `porSemana`). */
export function costoDeHacerLugar({ economia, usuario }) {
  const { nombre, precio: entrada, gastoSemanal = 0 } = proximoLugar(usuario) ?? VIVIENDAS[viviendaDe(usuario)].masLugares.at(-1);
  return { nombre, precio: precio(economia, entrada), porSemana: precio(economia, gastoSemanal) };
}

/** Por qué no puede sumar un lugar hoy (null si puede). */
export function motivoDeNoHacerLugar(partida) {
  const { usuario, economia } = partida;
  if (usuario.residencia) return 'Viviendo en Europa no hace falta';
  if (!proximoLugar(usuario)) return 'Ya sumaste todo el lugar que hay acá: para tener más tenés que mudarte';
  const cuesta = costoDeHacerLugar(partida).precio;
  return cuesta > 0 && economia.saldo < cuesta ? 'No te alcanza la plata' : null;
}

/** Remodela lo propio o pasa a alquilar algo más grande. @returns {{ ok: boolean, motivo?: string }} */
export function hacerLugar(partida) {
  const motivo = motivoDeNoHacerLugar(partida);
  if (motivo) return { ok: false, motivo };
  const { economia, usuario } = partida;
  const { precio: cuesta } = costoDeHacerLugar(partida);
  if (cuesta > 0) asentar(economia, 'gasto', 'ampliacionDeLaCasa', cuesta);
  usuario.bienes = { ...usuario.bienes, ampliada: (usuario.bienes?.ampliada ?? 0) + 1 };
  return { ok: true };
}

export const costoDelArreglo = ({ economia, usuario }) => precio(economia, VIVIENDAS[viviendaDe(usuario)].arreglo ?? 0);

const hoy = ({ mundo }) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;
const proximoArreglo = (partida) => ({ toca: hoy(partida) + partida.azar.entero(...ARREGLOS.cada) });

export function motivoDeNoArreglar(partida) {
  if (!partida.usuario.bienes?.arreglo?.pendiente) return 'Tu casa no pide ningún arreglo';
  return partida.economia.saldo < costoDelArreglo(partida) ? 'No te alcanza la plata' : null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function arreglarCasa(partida) {
  const motivo = motivoDeNoArreglar(partida);
  if (motivo) return { ok: false, motivo };
  asentar(partida.economia, 'gasto', 'arregloDeLaCasa', costoDelArreglo(partida));
  partida.usuario.bienes.arreglo = proximoArreglo(partida);
  return { ok: true };
}

/** El freno de que le falta lugar, con lo que costaría sumarlo. */
export const frenoDeLugar = (partida) => ({
  tipo: 'lugarEnLaCasa', vivienda: viviendaDe(partida.usuario), hijos: hijosEnCasa(partida), lugares: lugaresEnCasa(partida.usuario), ...costoDeHacerLugar(partida),
});

/**
 * Lo que su casa le avisa al terminar la semana: que la propia pide un arreglo y que los hijos ya no entran (una vez por cada hijo que no entra).
 * @returns {Array} frenos `arregloDeLaCasa` y `lugarEnLaCasa`
 */
export function semanaDeLaCasa(partida) {
  const { usuario, hogar } = partida;
  const frenos = [];
  if (viviendaDe(usuario) !== 'alquiler') {
    const arreglo = (usuario.bienes.arreglo ??= proximoArreglo(partida));
    if (!arreglo.pendiente && hoy(partida) >= arreglo.toca) {
      arreglo.pendiente = true;
      frenos.push({ tipo: 'arregloDeLaCasa', vivienda: viviendaDe(usuario), costo: Math.round(costoDelArreglo(partida)) });
    }
  }
  if (!faltaLugar(partida)) delete hogar.avisoDeLugar;
  else if (proximoLugar(usuario) && hijosEnCasa(partida) > (hogar.avisoDeLugar ?? 0)) {
    hogar.avisoDeLugar = hijosEnCasa(partida);
    frenos.push(frenoDeLugar(partida));
  }
  return frenos;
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
  if (que !== 'auto') { delete usuario.bienes?.ampliada; delete usuario.bienes?.arreglo; } // eran de donde vivía
  usuario.bienes = { ...usuario.bienes, ...(que === 'auto' ? { auto: true } : { vivienda: que }) };
  return { ok: true };
}

/** Vende la casa (vuelve a alquilar) o el auto. @returns {{ ok: boolean, motivo?: string, valor?: number }} */
export function venderBien({ economia, usuario }, que) {
  if (!CUALES.includes(que) || !tiene(usuario, que)) return { ok: false, motivo: 'No es tuyo' };
  const valor = valorDelBien(economia, que);
  asentar(economia, 'ingreso', 'ventaDeBienes', valor);
  delete usuario.bienes[que === 'auto' ? 'auto' : 'vivienda'];
  if (que !== 'auto') { delete usuario.bienes.ampliada; delete usuario.bienes.arreglo; }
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
