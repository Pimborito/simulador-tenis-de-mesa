// La cronología de la semana del usuario (v0.69.0): para cada una de sus 21 franjas, lo que había puesto (previsto), lo que se hizo de verdad
// (realizado), por qué cambió si cambió (los motivos, en el orden en que pasaron) y lo que costó o pagó esa franja. Es solo un registro de lo
// que ya pasó: no cambia nada de la semana, no gasta azar y se sobreescribe cada semana en `partida.ultimaSemana.cronologia`.
//
// Los motivos, de primero a último: `ajuste` (lo que corrige la plantilla antes de jugar: la escuela, la facultad o el trabajo que van sí o sí, la
// edad mínima o el profe que no da clases; el `detalle` trae el texto del motor) o, en Mirandela, `centroDeEuropa` (los turnos los arma el centro), `changa` (semana de ajuste), `sinPlata`
// (no alcanzó para pagar esa franja), `campamento`, `curso` y, ya jugando,
// `lesion`, `sinProfe` y `edad`.

import { DIAS, FRANJAS } from '../../data/actividades.js';
import { costoDeLaFranja } from '../economia/semanaDelJugador.js';
import { costoDelCampamento } from './campamento.js';
import { costoDelModulo } from '../economia/costos.js';

const mismaActividad = (a, b) => a.tipo === b.tipo && (a.hobby ?? null) === (b.hobby ?? null);
const resumida = (a) => ({ tipo: a.tipo, ...(a.tipo === 'hobby' ? { hobby: a.hobby } : {}) });

/**
 * @param {object} semana
 * @param {object} semana.cuenta la cuenta, con los precios de esta semana (se arma antes de liquidarla)
 * @param {object} semana.formacion la del usuario (sus títulos cambian lo que se paga y se cobra)
 * @param {object} semana.etapas la plantilla en cada paso, antes de que se juegue: `pedida` (la que mandó), `ajustada` (con los ajustes de la plantilla), `pagada`
 *   (sin lo que no pudo pagar y con las changas), `conCampamento` y `conCurso`
 * @param {Array} semana.ajustes lo que cambió `ajustarPlantilla`: `{ dia, franja, motivo }`
 * @param {Array} semana.reemplazos lo que cambió la plata (`prepararSemana`): `{ dia, franja, motivo, concepto? }`
 * @param {Array} semana.filas `resumen.cronologia` de `simularSemana`
 * @param {{ anio, semana }} semana.semanaJugada
 * @param {boolean} [semana.delCentro] si entrenó en Mirandela: lo que cambia de lo pedido a lo ajustado lo puso el centro
 * @param {string|null} semana.campamento el tipo de campamento, si fue
 * @param {object|null} semana.modulo el módulo del curso, si lo hizo
 * @returns {{ anio, semana, franjas: Array, totales: { gasto, ingreso }, aparte: { campamento, curso } }} JSON puro
 */
export function armarCronologia({ cuenta, formacion, etapas, ajustes, reemplazos, filas, semanaJugada, campamento = null, modulo = null, delCentro = false }) {
  const pasos = [
    { desde: etapas.pedida, hasta: etapas.ajustada, motivo: (d, f) => (delCentro ? { clave: 'centroDeEuropa' } : { clave: 'ajuste', detalle: ajustes.find((x) => x.dia === d && x.franja === f)?.motivo }) },
    { desde: etapas.ajustada, hasta: etapas.pagada, motivo: (d, f) => { const r = reemplazos.find((x) => x.dia === d && x.franja === f); return { clave: r?.motivo ?? 'sinPlata', ...(r?.concepto ? { detalle: r.concepto } : {}) }; } },
    { desde: etapas.pagada, hasta: etapas.conCampamento, motivo: () => ({ clave: 'campamento' }) },
    { desde: etapas.conCampamento, hasta: etapas.conCurso, motivo: () => ({ clave: 'curso' }) },
  ];
  const totales = { gasto: 0, ingreso: 0 };
  const franjas = [];
  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      const fila = filas.find((f) => f.dia === dia && f.franja === franja);
      const motivos = [];
      for (const paso of pasos) if (!mismaActividad(paso.desde[dia][franja], paso.hasta[dia][franja])) motivos.push(paso.motivo(dia, franja));
      if (fila.motivo) motivos.push({ clave: fila.motivo });
      const { gasto, ingreso } = costoDeLaFranja(cuenta, fila.consumo, formacion);
      totales.gasto += gasto;
      totales.ingreso += ingreso;
      franjas.push({ dia, franja, previsto: resumida(etapas.pedida[dia][franja]), realizado: resumida(fila), motivos, gasto, ingreso });
    }
  }
  return {
    ...semanaJugada, franjas, totales, enElCentro: delCentro,
    aparte: {
      campamento: campamento ? costoDelCampamento(cuenta, campamento) : 0,
      curso: modulo ? costoDelModulo(cuenta, Number(/Nivel (\d)/.exec(modulo.detalle)?.[1] ?? 1), formacion) : 0,
    },
  };
}
