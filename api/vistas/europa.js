// Vivir en Europa, escrito (v0.131.0): la oferta de un equipo y el contrato de hoy del jugador, con su división, lo que cobra, hasta cuándo y su próxima fecha. Solo lee; las
// reglas están en engine/internacional/mercadoEuropa.js y ligasEuropa.js.

import { buscarEquipo, proximaFechaDeSuEquipo } from '../../engine/internacional/ligasEuropa.js';
import { MERCADO_EUROPA } from '../../data/internacional/europa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { sueldoEuropeoSemanal } from '../../engine/economia/costos.js';
import { cantidad } from '../formato.js';
import { fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const TIPOS = {
  temporada: { texto: 'Contrato por la temporada', sinSueldo: 'Sin sueldo' },
  medioAnio: { texto: 'Medio año de formación', sinSueldo: 'No cobrás: el club te paga la estadía y el entrenamiento' },
  beca: { texto: 'Beca', sinSueldo: 'No cobrás: la estadía está paga' },
};

/** Lo que se cobra: en euros por mes, como dice el contrato, y por semana en pesos de hoy. */
const sueldoEscrito = (economia, tipo, porMes) => (porMes ? {
  valor: porMes, porSemana: { valor: sueldoEuropeoSemanal(economia, porMes), texto: pesosEnPantalla(sueldoEuropeoSemanal(economia, porMes)) },
  texto: `${porMes.toLocaleString('es-AR')} euros por mes`,
} : { valor: 0, porSemana: null, texto: TIPOS[tipo].sinSueldo });

const semanasHasta = (mundo, { anio, semana }) => (anio - mundo.anio) * SEMANAS_POR_ANIO + semana - mundo.semana;

/** Una oferta para jugar o formarse allá. */
export function ofertaDeEuropa({ economia, mundo }, { sueldo, tipo, vence, ...oferta }) {
  const duraEnSemanas = tipo === 'medioAnio' ? MERCADO_EUROPA.duracionMedioAnio
    : semanasHasta(mundo, { anio: mundo.anio + (mundo.semana >= MERCADO_EUROPA.semanas.julio ? 1 : 0), semana: MERCADO_EUROPA.semanas.julio });
  return {
    ...oferta, tipo, tipoTexto: TIPOS[tipo].texto, sueldo: sueldoEscrito(economia, tipo, sueldo), duraEnSemanas, dura: tipo === 'medioAnio' ? 'Medio año' : `Hasta julio: ${cantidad(duraEnSemanas, 'semana')}`,
    vence, venceEnSemanas: Math.max(0, semanasHasta(mundo, vence)),
  };
}

/** Cómo es su vida en Europa hoy, o null si vive acá. */
export function vidaEnEuropa({ economia, mundo, usuario }) {
  const r = usuario.residencia;
  const encontrado = r && buscarEquipo(mundo.internacional.europa, r.equipoId);
  if (!encontrado) return null;
  const fecha = proximaFechaDeSuEquipo(mundo, r.equipoId);
  return {
    tipo: r.tipo, tipoTexto: TIPOS[r.tipo].texto, equipo: encontrado.equipo.nombre, division: encontrado.division.nombre, sueldo: sueldoEscrito(economia, r.tipo, r.sueldo),
    desde: fechaDeLaSemana(r.desde), hasta: fechaDeLaSemana(r.hasta), quedanSemanas: Math.max(0, semanasHasta(mundo, r.hasta)),
    proximaFecha: fecha && {
      enSemanas: fecha.semanas, cuando: fecha.semanas === 0 ? 'Esta semana' : fecha.semanas === 1 ? 'La semana que viene' : `En ${cantidad(fecha.semanas, 'semana')}`,
      fase: fecha.fase, rival: fecha.rival, deLocal: fecha.deLocal,
    },
  };
}
