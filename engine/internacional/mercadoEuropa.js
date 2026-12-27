// Mercado de pases de Europa (v0.23; registro del proyecto: Decisiones, 11/12/2026). Dos ventanas por año
// (data/internacional/europa.js, MERCADO_EUROPA):
// - En julio, después del Campeonato Argentino, los clubes de Portugal y Francia ofrecen contratos por temporada a los
//   argentinos con nivel para alguna división (más seguido cuanto más nivel). Los del mundo aceptan según la edad y la
//   dedicación; el del usuario decide él (inscripcionesUsuario.europa.mercado). Al vencer, se renueva o se vuelve; al
//   del usuario se lo ofrecen unas semanas antes, así sigue allá sin viajar (v0.135.0).
// - En julio y en enero, el cuerpo técnico manda a Mirandela por medio año a los chicos de 16 a 19 con más futuro: juegan
//   en el equipo B del CTM Mirandela (o en el de damas) y vuelven al terminar.
// El que vive en Europa entrena en Mirandela, juega su liga y no juega lo de FeTeMBA; vuelve para el Campeonato
// Argentino, los selectivos y lo de la Selección. Un entrenador (el usuario) también puede pagarle a un alumno una
// temporada en el centro (v0.98, tipo 'beca'): juega en el equipo de los chicos y vuelve al terminar.

import { MERCADO_EUROPA, EQUIPO_DE_LOS_CHICOS, VIAJES_EUROPA } from '../../data/internacional/europa.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { nivelGeneral, viveAfuera } from '../jugador.js';
import { interpolar } from '../util.js';
import { jugadoresArgentinos, idsDeLaSeleccion } from './seleccion.js';
import {
  datosDeDivision, nivelMinimoDeDivision, buscarEquipo, sumarAlPlantel, sacarDelPlantel,
} from './ligasEuropa.js';
import { sumarCansancio } from '../carga.js';

/** Fecha que cae tantas semanas después. */
function sumarSemanas({ anio, semana }, semanas) {
  const total = semana - 1 + semanas;
  return { anio: anio + Math.floor(total / SEMANAS_POR_ANIO), semana: (total % SEMANAS_POR_ANIO) + 1 };
}

const yaLlego = (fecha, { anio, semana }) => anio > fecha.anio || (anio === fecha.anio && semana >= fecha.semana);

/**
 * La semana del mercado: vencen los contratos (se renuevan o se vuelven), y en las ventanas hay ofertas y chicos que
 * van por medio año. Las ofertas al usuario quedan en europa.ofertasUsuario hasta que acepta o vencen.
 * @param {object} [inscripcion] del usuario: { acepta: ofertaId } (un contrato nuevo o la renovación del que tiene) o { vuelve: true } (deja el contrato: viaja y, si era por la temporada, paga el pasaje)
 * @returns {{ firmaron: Array, volvieron: Array, ofertasUsuario: Array }}
 *   firmaron y volvieron: { id, tipo, equipo, division } (y en volvieron, porSuCuenta: si el usuario se fue antes)
 */
export function jugarSemanaMercado(mundo, azar, { jugadorUsuario = null, inscripcion = null } = {}) {
  const europa = mundo.internacional.europa;
  const hoy = { anio: mundo.anio, semana: mundo.semana };
  const resultado = { firmaron: [], volvieron: [], ofertasUsuario: [] };
  const argentinos = jugadoresArgentinos(mundo, jugadorUsuario);

  // Lo que decidió el usuario.
  if (jugadorUsuario && inscripcion?.vuelve && viveAfuera(jugadorUsuario)) dejarElContrato(mundo, jugadorUsuario, azar, resultado);
  const aceptada = jugadorUsuario && inscripcion?.acepta ? europa.ofertasUsuario.find((o) => o.id === inscripcion.acepta) : null;
  if (aceptada && leSirve(aceptada, jugadorUsuario)) {
    if (aceptada.renovacion) renovar(mundo, jugadorUsuario);
    else firmar(mundo, jugadorUsuario, aceptada, hoy, resultado);
    europa.ofertasUsuario = europa.ofertasUsuario.filter((o) => o !== aceptada);
  }
  europa.ofertasUsuario = europa.ofertasUsuario.filter((o) => !yaLlego(o.vence, hoy) && leSirve(o, jugadorUsuario ?? {}));

  // Contratos que vencen: los de temporada pueden renovar (el usuario ya contestó); los de medio año vuelven.
  for (const j of argentinos) {
    const r = j.residencia;
    if (!r) continue;
    if (j === jugadorUsuario) {
      if (yaLlego(r.hasta, hoy)) volver(mundo, j, azar, resultado);
      else if (!r.renovacionOfrecida && yaLlego(r.hasta, sumarSemanas(hoy, MERCADO_EUROPA.semanasParaRenovar)) && puedeRenovar(europa, j)) {
        ofrecerLaRenovacion(mundo, azar, j);
      }
    } else if (yaLlego(r.hasta, hoy)) {
      if (puedeRenovar(europa, j) && azar.chance(MERCADO_EUROPA.renovacion)) renovar(mundo, j);
      else volver(mundo, j, azar, resultado);
    }
  }

  const ventana = Object.entries(MERCADO_EUROPA.semanas).find(([, semana]) => semana === mundo.semana)?.[0];
  if (ventana === 'julio') ofrecerContratos(mundo, europa, argentinos, azar, { jugadorUsuario, hoy, resultado });
  if (ventana) mandarChicos(mundo, europa, argentinos, azar, { jugadorUsuario, hoy, resultado });
  resultado.ofertasUsuario = europa.ofertasUsuario;
  return resultado;
}

/**
 * Al crear el mundo: los que ya viven en Europa. Los mejores de esas edades, con nivel para alguna división, en la
 * más alta a la que llegan (como las ofertas de julio), si aceptan, hasta el número de residentes iniciales. Su
 * contrato vence en la próxima ventana de julio.
 */
export function colocarResidentesIniciales(mundo, azar) {
  const europa = mundo.internacional.europa;
  const hoy = { anio: mundo.anio, semana: mundo.semana };
  const [edadMinima, edadMaxima] = MERCADO_EUROPA.edadResidentesIniciales;
  const candidatos = jugadoresArgentinos(mundo)
    .filter((j) => j.edad >= edadMinima && j.edad <= edadMaxima)
    .sort((a, b) => nivelGeneral(b) - nivelGeneral(a));
  const resultado = { firmaron: [], volvieron: [] };
  for (const j of candidatos) {
    if (resultado.firmaron.length >= MERCADO_EUROPA.residentesIniciales) break;
    const division = divisionParaOfrecer(europa, j, azar);
    if (!division) continue;
    const acepta = interpolar(MERCADO_EUROPA.aceptaPorEdad, j.edad) * (MERCADO_EUROPA.aceptaPorDedicacion[j.dedicacion] ?? 0.5);
    if (azar.chance(acepta)) firmar(mundo, j, { tipo: 'temporada', divisionId: division.id, equipoId: azar.elegir(division.equipos).id }, hoy, resultado);
  }
  for (const j of candidatos) if (j.residencia) j.residencia.semanasAfuera = 52;
  return resultado.firmaron;
}

/**
 * La división a la que le ofrecen a un jugador: en cada país, la más alta a la que llega; el país, al azar (Portugal
 * pesa más). null si no llega a ninguna.
 */
function divisionParaOfrecer(europa, j, azar) {
  const nivel = nivelGeneral(j);
  const porPais = {};
  for (const d of europa.divisiones) {
    if (d.sexo !== j.sexo || nivel < nivelMinimoDeDivision(d) - MERCADO_EUROPA.margen) continue;
    if (!porPais[d.pais] || d.indice < porPais[d.pais].indice) porPais[d.pais] = d;
  }
  const paises = Object.keys(porPais);
  if (!paises.length) return null;
  return porPais[azar.elegirPonderado(Object.fromEntries(paises.map((p) => [p, MERCADO_EUROPA.pesoPais[p] ?? 1])))];
}

/** Si su equipo lo quiere una temporada más: con contrato por la temporada, si sigue teniendo nivel para la división y no se pasa de edad. */
function puedeRenovar(europa, j) {
  const encontrado = buscarEquipo(europa, j.residencia.equipoId);
  return j.residencia.tipo === 'temporada' && j.edad <= MERCADO_EUROPA.edadMaximaRenovacion
    && Boolean(encontrado) && nivelGeneral(j) >= nivelMinimoDeDivision(encontrado.division) - MERCADO_EUROPA.margen;
}

/** Una temporada más en su equipo, con el sueldo de la división en que esté hoy: sigue allá, sin viajar ni dejar el plantel. */
function renovar(mundo, j) {
  const europa = mundo.internacional.europa;
  const { renovacionOfrecida, ...r } = j.residencia;
  const { division } = buscarEquipo(europa, r.equipoId);
  j.residencia = { ...r, divisionId: division.id, sueldo: sueldoDe(division, r.tipo), hasta: sumarSemanas(r.hasta, SEMANAS_POR_ANIO) };
  registrarContrato(j, j.residencia, mundo.anio, europa);
}

/** Si una oferta al usuario todavía tiene sentido: la de renovar, mientras viva allá; las demás, mientras viva acá. */
const leSirve = (oferta, usuario) => Boolean(oferta.renovacion) === viveAfuera(usuario);

/**
 * Ofertas por temporada: a cada argentino de la edad, con una chance que crece con el nivel y la fama internacional, un
 * club de la división a la que llega (ver divisionParaOfrecer). A los del mundo, regulada por cuántos residentes hay.
 */
function ofrecerContratos(mundo, europa, argentinos, azar, { jugadorUsuario, hoy, resultado }) {
  const [edadMinima, edadMaxima] = MERCADO_EUROPA.edadOferta;
  const residentes = argentinos.filter((j) => j.residencia?.tipo === 'temporada').length;
  const ajuste = interpolar(MERCADO_EUROPA.ajustePorResidentes, residentes);
  for (const j of argentinos) {
    if (j.retirado || viveAfuera(j) || j.edad < edadMinima || j.edad > edadMaxima) continue;
    const division = divisionParaOfrecer(europa, j, azar);
    if (!division) continue;
    const arriba = nivelGeneral(j) - nivelMinimoDeDivision(division);
    const fama = (j.reputacion?.valores?.internacional ?? 0) / 100;
    const chanceBase = MERCADO_EUROPA.chanceOferta + MERCADO_EUROPA.chanceOfertaPorNivel * Math.max(0, arriba) + MERCADO_EUROPA.chanceOfertaPorFama * fama;
    const chance = Math.min(0.95, chanceBase * (j === jugadorUsuario ? 1 : ajuste));
    if (!azar.chance(chance)) continue;
    const equipo = azar.elegir(division.equipos);
    const oferta = { tipo: 'temporada', divisionId: division.id, equipoId: equipo.id };
    if (j === jugadorUsuario) {
      ofrecerAlUsuario(europa, azar, j, oferta, hoy);
      continue;
    }
    const acepta = interpolar(MERCADO_EUROPA.aceptaPorEdad, j.edad) * (MERCADO_EUROPA.aceptaPorDedicacion[j.dedicacion] ?? 0.5);
    if (azar.chance(acepta)) firmar(mundo, j, oferta, hoy, resultado);
  }
}

/**
 * Medio año en Mirandela: los chicos de la edad con más futuro (primero los de la Selección), hasta el cupo de la
 * ventana por rama. Al del usuario se le ofrece si le toca.
 */
function mandarChicos(mundo, europa, argentinos, azar, { jugadorUsuario, hoy, resultado }) {
  const [edadMinima, edadMaxima] = MERCADO_EUROPA.edadMedioAnio;
  const seleccion = idsDeLaSeleccion(mundo, mundo.anio);
  for (const sexo of ['m', 'f']) {
    const lugar = EQUIPO_DE_LOS_CHICOS[sexo];
    const destino = equipoDeLosChicos(europa, sexo, lugar);
    if (!destino) continue;
    const candidatos = argentinos
      .filter((j) => j.sexo === sexo && !j.retirado && !viveAfuera(j) && j.edad >= edadMinima && j.edad <= edadMaxima)
      .map((j) => ({ j, futuro: futuroDe(j) + (seleccion.has(j.id) ? 10 : 0) }))
      .sort((a, b) => b.futuro - a.futuro);
    let cupo = MERCADO_EUROPA.cupoMedioAnio[sexo];
    for (const { j } of candidatos) {
      if (cupo <= 0) break;
      cupo -= 1;
      const oferta = { tipo: 'medioAnio', divisionId: destino.division.id, equipoId: destino.equipo.id };
      if (j === jugadorUsuario) ofrecerAlUsuario(europa, azar, j, oferta, hoy);
      else if (azar.chance(MERCADO_EUROPA.aceptaMedioAnio)) firmar(mundo, j, oferta, hoy, resultado);
    }
  }
}

/** Cuánto promete un chico: su nivel más lo que le falta hasta su techo, según el talento. */
function futuroDe(j) {
  const techos = Object.values(j.techos ?? {});
  const techoMedio = techos.length ? techos.reduce((a, b) => a + b, 0) / techos.length : nivelGeneral(j);
  return nivelGeneral(j) * 0.6 + techoMedio * 0.4;
}

/** El equipo de los chicos (lo busca por nombre en la liga y la rama, porque sube y baja). */
function equipoDeLosChicos(europa, sexo, lugar) {
  for (const division of europa.divisiones) {
    if (division.pais !== lugar.pais || division.sexo !== sexo) continue;
    const equipo = division.equipos.find((e) => e.nombre === lugar.equipo);
    if (equipo) return { division, equipo };
  }
  return null;
}

/** Deja una oferta para el usuario: vence a las semanas de siempre o en `vence`. */
function ofrecerAlUsuario(europa, azar, j, oferta, hoy, vence = sumarSemanas(hoy, MERCADO_EUROPA.semanasParaResponder)) {
  const encontrado = buscarEquipo(europa, oferta.equipoId);
  if (!encontrado) return;
  europa.ofertasUsuario = europa.ofertasUsuario.filter((o) => o.tipo !== oferta.tipo);
  europa.ofertasUsuario.push({
    id: azar.nuevoId('of'), ...oferta, equipo: encontrado.equipo.nombre, division: encontrado.division.nombre,
    sueldo: sueldoDe(encontrado.division, oferta.tipo), vence,
  });
}

/** Le llega hoy una oferta de Europa: de temporada, en la división a la que llega o en la más baja, o medio año en Mirandela si todavía es chico. @returns {Array} las que tiene */
export function ofrecerEnEuropa(mundo, azar, j) {
  const { europa } = mundo.internacional;
  const hoy = { anio: mundo.anio, semana: mundo.semana };
  if (j.edad >= MERCADO_EUROPA.edadOferta[0]) {
    const division = divisionParaOfrecer(europa, j, azar) ?? europa.divisiones.filter((d) => d.sexo === j.sexo).sort((a, b) => nivelMinimoDeDivision(a) - nivelMinimoDeDivision(b))[0];
    ofrecerAlUsuario(europa, azar, j, { tipo: 'temporada', divisionId: division.id, equipoId: azar.elegir(division.equipos).id }, hoy);
  } else {
    const { division, equipo } = equipoDeLosChicos(europa, j.sexo, EQUIPO_DE_LOS_CHICOS[j.sexo]);
    ofrecerAlUsuario(europa, azar, j, { tipo: 'medioAnio', divisionId: division.id, equipoId: equipo.id }, hoy);
  }
  return europa.ofertasUsuario;
}

/** Su equipo le ofrece hoy seguir una temporada más. @returns {object} la oferta */
export function ofrecerLaRenovacion(mundo, azar, j) {
  const { europa } = mundo.internacional;
  const r = j.residencia;
  r.renovacionOfrecida = true;
  ofrecerAlUsuario(europa, azar, j, { tipo: 'temporada', divisionId: r.divisionId, equipoId: r.equipoId, renovacion: true }, { anio: mundo.anio, semana: mundo.semana }, r.hasta);
  return europa.ofertasUsuario.find((o) => o.renovacion);
}

/** Se le termina hoy el contrato y vuelve. @returns {{ equipo: string|null, division: string|null }} de dónde */
export function terminarElContrato(mundo, azar, j) {
  const resultado = { volvieron: [] };
  volver(mundo, j, azar, resultado);
  return resultado.volvieron[0];
}

/**
 * Un alumno becado por su entrenador se va al centro por esas semanas, en el equipo de los chicos.
 * @returns {{ anio, semana }} cuándo vuelve
 */
export function becarEnMirandela(mundo, j, semanas) {
  const europa = mundo.internacional.europa;
  const { division, equipo } = equipoDeLosChicos(europa, j.sexo, EQUIPO_DE_LOS_CHICOS[j.sexo]);
  firmar(mundo, j, { tipo: 'beca', divisionId: division.id, equipoId: equipo.id, semanas }, { anio: mundo.anio, semana: mundo.semana }, { firmaron: [] });
  return j.residencia.hasta;
}

/** Sueldo por mes de la oferta (los chicos que van a formarse, con la estadía paga, no cobran). */
function sueldoDe(division, tipo) {
  return tipo !== 'temporada' ? 0 : datosDeDivision(division).sueldo;
}

/** Firma: residencia, al plantel y al historial. El contrato vence en la próxima ventana que corresponda. */
function firmar(mundo, j, oferta, hoy, resultado) {
  const europa = mundo.internacional.europa;
  const encontrado = buscarEquipo(europa, oferta.equipoId);
  if (!encontrado) return;
  const aFormarse = oferta.tipo !== 'temporada';
  const hasta = aFormarse
    ? sumarSemanas(hoy, oferta.semanas ?? MERCADO_EUROPA.duracionMedioAnio)
    : { anio: hoy.semana >= MERCADO_EUROPA.semanas.julio ? hoy.anio + 1 : hoy.anio, semana: MERCADO_EUROPA.semanas.julio };
  j.residencia = {
    tipo: oferta.tipo, divisionId: encontrado.division.id, equipoId: encontrado.equipo.id, desde: hoy, hasta,
    sueldo: sueldoDe(encontrado.division, oferta.tipo), semanasAfuera: 0,
  };
  sumarCansancio(j, VIAJES_EUROPA.cansancioIda);
  sumarAlPlantel(mundo, encontrado.equipo.id, j.id, { medioAnio: aFormarse });
  registrarContrato(j, j.residencia, hoy.anio, europa);
  resultado.firmaron.push({ id: j.id, tipo: oferta.tipo, equipo: encontrado.equipo.nombre, division: encontrado.division.nombre });
}

function registrarContrato(j, r, anio, europa) {
  const { division, equipo } = buscarEquipo(europa, r.equipoId);
  j.historial.contratos ??= [];
  j.historial.contratos.push({ anio, tipo: r.tipo, liga: division.nombre, equipo: equipo.nombre, sueldo: r.sueldo });
}

/** Vuelve a Argentina: deja el plantel (el club ficha a otro) y la residencia. */
function volver(mundo, j, azar, resultado) {
  const europa = mundo.internacional.europa;
  const r = j.residencia;
  const encontrado = buscarEquipo(europa, r.equipoId);
  sacarDelPlantel(mundo, r.equipoId, j.id, azar);
  j.residencia = null;
  resultado.volvieron.push({ id: j.id, tipo: r.tipo, equipo: encontrado?.equipo.nombre ?? null, division: encontrado?.division.nombre ?? null });
}

/** El usuario se vuelve antes de que termine su contrato: el viaje lo cansa y queda en su historial, con el pasaje que paga él (al que fue a formarse se lo paga el centro). */
function dejarElContrato(mundo, j, azar, resultado) {
  const pagaEl = j.residencia.tipo === 'temporada';
  volver(mundo, j, azar, resultado);
  resultado.volvieron.at(-1).porSuCuenta = true;
  sumarCansancio(j, VIAJES_EUROPA.cansancioIda);
  j.historial.viajes.push({ anio: mundo.anio, semana: mundo.semana, evento: 'Vuelta de Europa', destino: 'Argentina', costo: pagaEl ? VIAJES_EUROPA.costoVuelta : 0, pagaLaFederacion: false });
}

/** Las ofertas que tiene el jugador del usuario (para la interfaz). */
export function ofertasParaElUsuario(mundo) {
  return mundo.internacional.europa.ofertasUsuario;
}
