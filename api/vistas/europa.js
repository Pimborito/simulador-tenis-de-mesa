// Vivir en Europa, escrito (v0.131.0): la oferta de un equipo y el contrato de hoy del jugador, con su división, lo que cobra, hasta cuándo, su próxima fecha,
// la tabla de su liga, volver antes (v0.134.0) y renovar (v0.135.0). Solo lee; las
// reglas están en engine/internacional/mercadoEuropa.js y ligasEuropa.js.

import { buscarEquipo, proximaFechaDeSuEquipo, tablaDeLaDivision } from '../../engine/internacional/ligasEuropa.js';
import { loQuePierdeSiVuelve, motivoDeNoVolver, ofertaDeRenovar, pidioRenovar, pidioVolver } from '../../engine/carrera/contratoEnEuropa.js';
import { llenar } from '../../engine/textos.js';
import { CONTRATO_EN_EUROPA as T } from '../../data/contratoEnEuropa.js';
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

/** Volver antes de tiempo: si ya lo pidió, si puede y qué pierde. */
function volverAntes(partida, decisiones, equipo) {
  const { residencia } = partida.usuario;
  const { pasaje, semanas, sueldos } = loQuePierdeSiVuelve(partida);
  const pedido = pidioVolver(decisiones);
  const motivo = pedido ? null : motivoDeNoVolver(partida, decisiones);
  const dinero = (valor) => ({ valor, texto: pesosEnPantalla(valor) });
  return {
    pedido, puede: !pedido && !motivo, motivo, textoDelPedido: pedido ? T.volver.pedido : null,
    pierde: {
      semanas, sueldos: dinero(sueldos), pasaje: dinero(pasaje),
      texto: llenar(T.volver.pierde[residencia.tipo === 'temporada' ? 'temporada' : 'aFormarse'], { equipo, semanas: cantidad(semanas, 'semana'), sueldos: pesosEnPantalla(sueldos), pasaje: pesosEnPantalla(pasaje) }),
    },
  };
}

/** Lo que falta para una fecha, dicho en una frase: 'esta semana', 'la semana que viene' o 'en 4 semanas'. */
const cuandoEs = (semanas) => (semanas <= 0 ? 'esta semana' : semanas === 1 ? 'la semana que viene' : `en ${cantidad(semanas, 'semana')}`);

/** La oferta de su equipo para seguir una temporada más, escrita como el contrato de hoy. */
export function renovacionEscrita(partida, oferta) {
  const { economia, mundo } = partida;
  const terminaEn = Math.max(0, semanasHasta(mundo, oferta.vence));
  const sueldo = sueldoEscrito(economia, oferta.tipo, oferta.sueldo);
  const vars = { equipo: oferta.equipo, cuando: cuandoEs(terminaEn), sueldo: sueldo.texto };
  return {
    id: oferta.id, equipo: oferta.equipo, division: oferta.division, sueldo, terminaEnSemanas: terminaEn,
    hasta: fechaDeLaSemana({ anio: oferta.vence.anio + 1, semana: oferta.vence.semana }),
    titulo: T.renovar.titulo, texto: llenar(T.renovar.texto, vars), opciones: { si: llenar(T.renovar.opciones.si, vars), no: T.renovar.opciones.no },
  };
}

/** Renovar: null si su equipo no se lo ofreció (o todavía no); si no, la oferta y si ya la aceptó. */
function renovar(partida, decisiones) {
  const oferta = ofertaDeRenovar(partida);
  if (!oferta) return null;
  const pedido = pidioRenovar(partida, decisiones);
  return { ...renovacionEscrita(partida, oferta), pedido, puede: !pedido && !pidioVolver(decisiones), motivo: pidioVolver(decisiones) ? T.renovar.motivos.vuelve : null, textoDelPedido: pedido ? T.renovar.pedido : null };
}

/** La tabla de su liga con su equipo marcado, o null entre una temporada y la otra. */
function tablaDeSuLiga({ division }, equipoId) {
  const tabla = tablaDeLaDivision(division);
  if (!tabla) return null;
  const { filas, alPlayoff, bajan, ...resto } = tabla;
  const zonaDe = (puesto) => (puesto <= alPlayoff ? 'semifinales' : !alPlayoff && puesto === 1 ? 'campeon' : puesto > filas.length - bajan ? 'descenso' : null);
  return {
    ...resto, pasanASemifinales: alPlayoff, bajan,
    texto: alPlayoff ? `Los ${alPlayoff} primeros juegan las semifinales` : 'El primero es el campeón: esta liga no tiene semifinales',
    equipos: filas.map(({ equipoId: id, ...fila }) => ({ ...fila, esElSuyo: id === equipoId, zona: zonaDe(fila.puesto) })),
  };
}

/** Cómo es su vida en Europa hoy, o null si vive acá. */
export function vidaEnEuropa(partida, decisiones = {}) {
  const { economia, mundo, usuario } = partida;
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
    tabla: tablaDeSuLiga(encontrado, r.equipoId), volver: volverAntes(partida, decisiones, encontrado.equipo.nombre), renovar: renovar(partida, decisiones),
  };
}
