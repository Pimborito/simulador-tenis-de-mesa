// Redes sociales y sponsors de la persona (v0.41): el jugador y, después, el entrenador. Los seguidores ya existían como un
// número que sigue a la fama (engine/reputacion.js); ahora se puede publicar, tener un community manager, y las marcas
// ofrecen contratos que pagan por semana (engine/redes/sponsors.js). Los números están en data/redes.js.
//
//   partida.redes = { contratos, ofertas, historial, firmados, cobradoReal (sponsors), communityManager: { desde } | null,
//                     ultimoViral, seguidoresMaximos,
//                     historialDeSeguidores (v0.123.0, opcional: [{ anio, semana, seguidores }]) }      una vida (renacer.js lo empieza de cero)
//   usuario.alcance   multiplica los seguidores a los que tiende su fama (1 sin publicar; sube con lo que publica)
//
// Publicar: la actividad `publicar` de una franja del jugador (data/actividades.js) o la acción `publicar` del entrenador. Cada
// semana, `cerrarSemanaDeRedes` (lo llaman las dos liquidaciones de la economía) mueve el alcance, a veces trae un momento
// viral, cobra el community manager y cierra la semana de sponsors. Frenos que puede devolver: momentoViral,
// communityManagerSeVa y los de los sponsors (ofertaSponsor, sponsorIncumplido, sponsorRescindido, sponsorVencido).

import { REDES, SPONSORS, SPONSORS_DEL_ENTRENADOR } from '../../data/redes.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { asentar, precio } from '../economia/cuenta.js';
import { famaDeRedes, acercarSeguidores } from '../reputacion.js';
import { limitar } from '../util.js';
import {
  crearSponsors, maximoDeContratos, factorPorSeguidores, cerrarSemanaDeSponsors, aceptarOferta, rechazarOfertas, rescindirContrato, sumarFaltas, publicacionesPedidas, recibirOferta, comoEntra, quienesLoBuscan,
} from './sponsors.js';

/** El estado de redes de una vida nueva. */
export function crearRedes() {
  return { ...crearSponsors(), communityManager: null, ultimoViral: -99, seguidoresMaximos: 0, historialDeSeguidores: [] };
}

const semanaAbsoluta = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;
const ahoraDe = (mundo) => ({ anio: mundo.anio, semana: mundo.semana });

/** Lo que rinden n publicaciones de una semana: la primera vale 1 y las que siguen, cada vez menos. */
export function publicacionesEfectivas(n, repeticion) {
  let suma = 0;
  for (let i = 0; i < n; i++) suma += 1 / (1 + repeticion * i);
  return suma;
}

/** La fama de redes de la persona (0 a 100): la de jugador y, ya entrenador, también la de su prestigio. */
export function famaDeLaPersona(partida) {
  const propia = famaDeRedes(partida.usuario);
  return partida.etapa === 'entrenador' && partida.entrenador ? Math.max(propia, partida.entrenador.prestigio * REDES.entrenador.famaPorPrestigio) : propia;
}

/** Los escalones de marcas del entrenador: los de todos con lo que cambia para él. */
const ESCALONES_DEL_ENTRENADOR = Object.fromEntries(Object.entries(SPONSORS.escalones).map(([clave, e]) => [clave, { ...e, ...SPONSORS_DEL_ENTRENADOR.escalones[clave] }]));

/** Las reglas de sponsors de la persona, según su etapa (los seguidores que tiene mueven lo que le pagan). */
function reglasDeLaPersona({ usuario, etapa }) {
  return {
    escalones: etapa === 'entrenador' ? ESCALONES_DEL_ENTRENADOR : SPONSORS.escalones, contratosPorFama: SPONSORS.contratosPorFama, chanceSemanal: SPONSORS.chanceSemanal,
    factorDePago: (escalon) => factorPorSeguidores(usuario.seguidores ?? 0, escalon.seguidoresDeReferencia),
  };
}

/** Cuántas publicaciones por semana le conviene hacer para cumplir los contratos que tiene (sin contar las del community manager). */
export function publicacionesNecesarias(partida) {
  const pedidas = publicacionesPedidas(partida.redes) / SPONSORS.semanasDeCiclo;
  const delCm = partida.redes.communityManager ? REDES.communityManager.publicacionesPorSemana : 0;
  return Math.max(0, Math.min(REDES.publicar.maximoPorSemana, Math.ceil(pedidas - delCm)));
}

/**
 * Cierra la semana de redes de la persona. Se llama antes de cerrar la cuenta: lo que cobra y paga se asienta en ella.
 * @param {object} semana { publicadas (las que hizo él: franjas o acciones), titulos (los de la semana; ayudan a hacerse virales) }
 * @returns {Array} frenos
 */
export function cerrarSemanaDeRedes(partida, { publicadas = 0, titulos = [] } = {}) {
  const { usuario, economia: cuenta, azar, mundo, redes } = partida;
  if (usuario.edad < REDES.edadMinima) { anotarLosSeguidores(partida); return []; }
  const frenos = [];
  const propias = Math.min(publicadas, REDES.publicar.maximoPorSemana);

  // El community manager cobra y publica por él; si la cuenta está en rojo, se va.
  let delCm = 0;
  if (redes.communityManager) {
    if (cuenta.saldo < 0) {
      redes.communityManager = null;
      frenos.push({ tipo: 'communityManagerSeVa' });
    } else {
      asentar(cuenta, 'gasto', 'communityManager', precio(cuenta, REDES.communityManager.sueldoSemanal));
      delCm = REDES.communityManager.publicacionesPorSemana;
    }
  }
  const publicaciones = propias + delCm;

  // El alcance sube con lo que se publica y se va olvidando. El entrenador no juega el mundo con él adentro: sus seguidores se mueven acá.
  const P = REDES.publicar;
  usuario.alcance = limitar(1 + ((usuario.alcance ?? 1) - 1) * P.olvidoDelAlcance + P.alcancePorPublicacion * publicacionesEfectivas(publicaciones, P.repeticion), 1, P.alcanceMaximo);
  if (partida.etapa === 'entrenador') acercarSeguidores(usuario, partida.entrenador.prestigio * REDES.entrenador.famaPorPrestigio);

  // Un momento viral: un salto de seguidores que después baja lento.
  const V = REDES.viral;
  if (semanaAbsoluta(mundo) - redes.ultimoViral >= V.enfriamientoSemanas && azar.chance(V.chanceBase + V.chancePorPublicacion * publicaciones + (titulos.length ? V.chancePorTitulo : 0))) {
    frenos.push(hacerseViral(partida));
  }
  redes.seguidoresMaximos = Math.max(redes.seguidoresMaximos, usuario.seguidores ?? 0);
  anotarLosSeguidores(partida);

  frenos.push(...cerrarSemanaDeSponsors({
    sponsors: redes, libro: cuenta, indice: cuenta.indice, azar, ahora: ahoraDe(mundo),
    fama: famaDeLaPersona(partida), publicaciones, reglas: reglasDeLaPersona(partida),
  }));
  return frenos;
}

/** Un salto de seguidores. @returns {object} el freno `momentoViral` */
export function hacerseViral({ usuario, redes, azar, mundo }) {
  const seguidores = Math.round((usuario.seguidores ?? 0) * azar.entre(...REDES.viral.salto) + REDES.viral.saltoMinimo);
  usuario.seguidores = (usuario.seguidores ?? 0) + seguidores;
  redes.ultimoViral = semanaAbsoluta(mundo);
  return { tipo: 'momentoViral', seguidores };
}

/** Anota con cuántos seguidores cerró la semana que se acaba de jugar (el mundo ya pasó a la siguiente). Guarda las últimas `REDES.semanasDelHistorial`. */
function anotarLosSeguidores({ usuario, redes, mundo }) {
  const jugada = mundo.semana > 1 ? { anio: mundo.anio, semana: mundo.semana - 1 } : { anio: mundo.anio - 1, semana: SEMANAS_POR_ANIO };
  redes.historialDeSeguidores = [...(redes.historialDeSeguidores ?? []), { ...jugada, seguidores: usuario.seguidores ?? 0 }].slice(-REDES.semanasDelHistorial);
}

/**
 * Cómo vienen los seguidores contra los de hoy (que ya traen lo que cambió un evento después de cerrar la semana).
 * @returns {{ semanas: Array<{ anio, semana, seguidores }>, enLaSemana: number|null, enElAnio: { cambio: number, semanas: number }|null }} null con menos de dos semanas
 *   anotadas; `enElAnio.semanas`: cuántas cuenta, menos de 52 si todavía no se anotó un año
 */
export function comoVienenLosSeguidores({ usuario, redes }) {
  const semanas = redes.historialDeSeguidores ?? [];
  if (semanas.length < 2) return { semanas, enLaSemana: null, enElAnio: null };
  const cuantas = Math.min(SEMANAS_POR_ANIO, semanas.length - 1);
  const desde = (n) => (usuario.seguidores ?? 0) - semanas.at(-1 - n).seguidores;
  return { semanas, enLaSemana: desde(1), enElAnio: { cambio: desde(cuantas), semanas: cuantas } };
}

/** Le llega una oferta de una marca de las que alcanza con su fama, si hay. @returns {boolean} si llegó */
export function recibirOfertaDeMarca(partida) {
  return recibirOferta(partida.redes, { fama: famaDeLaPersona(partida), azar: partida.azar, reglas: reglasDeLaPersona(partida) });
}

// ---------------------------------------------------------------------------------------------------
// Decisiones

/** Cuántos contratos puede tener a la vez con la fama de hoy. */
export function maximoDeSponsors(partida) {
  return maximoDeContratos(SPONSORS.contratosPorFama, famaDeLaPersona(partida));
}

const lugaresDeLaPersona = (partida) => ({ maximo: maximoDeSponsors(partida), escalones: reglasDeLaPersona(partida).escalones });

/** Si hoy puede firmar con esa marca y qué contrato tendría que dejar. @returns {{ entra: boolean, deja: object|null }} */
export const comoEntraLaMarca = (partida, oferta) => comoEntra(partida.redes, oferta, lugaresDeLaPersona(partida));

/** Si con su fama y los contratos que tiene lo puede buscar alguna marca. */
export const loPuedeBuscarUnaMarca = (partida) => quienesLoBuscan(partida.redes, famaDeLaPersona(partida), reglasDeLaPersona(partida)).loBuscan.length > 0;

/** Acepta la oferta de una marca. @returns {{ ok: boolean, motivo?: string, contrato?: object }} */
export function aceptarSponsor(partida, ofertaId) {
  return aceptarOferta(partida.redes, ofertaId, { ahora: ahoraDe(partida.mundo), ...lugaresDeLaPersona(partida) });
}

/** Rechaza una oferta (o todas, si no dice cuál). */
export function rechazarSponsors(partida, ofertaId = null) {
  rechazarOfertas(partida.redes, ofertaId);
}

/** Lo que paga por romper un contrato, a precios de hoy. */
export const multaPorRescindir = (partida, contrato) => contrato.pagoSemanal * partida.economia.indice * SPONSORS.multaPorRescindir;

/** Por qué no puede romper un contrato (null si puede). */
export function motivoDeNoRescindir(partida, contratoId) {
  const contrato = partida.redes.contratos.find((c) => c.id === contratoId);
  if (!contrato) return 'No tenés ese contrato';
  return partida.economia.saldo < multaPorRescindir(partida, contrato) ? 'No te alcanza la plata para la multa' : null;
}

/** Rescinde un contrato por decisión propia (paga una multa). @returns {{ ok: boolean, motivo?: string, multa?: number }} */
export function rescindirSponsor(partida, contratoId) {
  const motivo = motivoDeNoRescindir(partida, contratoId);
  if (motivo) return { ok: false, motivo };
  return rescindirContrato(partida.redes, contratoId, { libro: partida.economia, indice: partida.economia.indice, ahora: ahoraDe(partida.mundo) });
}

/** Lo que cobra por semana el community manager, a precios de hoy. */
export const sueldoDelCommunityManager = ({ economia }) => precio(economia, REDES.communityManager.sueldoSemanal);

/** Por qué no puede contratar a un community manager (null si puede): desde cierta edad y con plata para la primera semana. */
export function motivoDeNoContratarCommunityManager(partida) {
  const { usuario, redes, economia } = partida;
  if (redes.communityManager) return 'Ya tenés un community manager';
  if (usuario.edad < REDES.communityManager.edadMinima) return `Se puede desde los ${REDES.communityManager.edadMinima} años`;
  return economia.saldo < sueldoDelCommunityManager(partida) ? 'No te alcanza la plata para pagarle' : null;
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function contratarCommunityManager(partida) {
  const motivo = motivoDeNoContratarCommunityManager(partida);
  if (motivo) return { ok: false, motivo };
  partida.redes.communityManager = { desde: ahoraDe(partida.mundo) };
  return { ok: true };
}

/** @returns {{ ok: boolean, motivo?: string }} */
export function despedirCommunityManager(partida) {
  if (!partida.redes.communityManager) return { ok: false, motivo: 'No tenés un community manager' };
  partida.redes.communityManager = null;
  return { ok: true };
}

/**
 * Efectos de un evento de vida sobre las redes: seguidores (cambio relativo, 0,1 es un 10 % más) y faltas con los sponsors.
 * @returns {Array<string>} las marcas que rescindieron
 */
export function aplicarEfectosDeRedes(partida, { seguidores, faltaDeSponsor }) {
  const { usuario, redes, mundo } = partida;
  if (seguidores) usuario.seguidores = Math.max(0, Math.round((usuario.seguidores ?? 0) * (1 + seguidores)));
  return faltaDeSponsor ? sumarFaltas(redes, faltaDeSponsor, ahoraDe(mundo)) : [];
}

/** Un resumen de las redes (para las pantallas y el legado). */
export function resumenDeRedes(partida) {
  const { usuario, redes } = partida;
  return {
    seguidores: usuario.seguidores ?? 0, seguidoresMaximos: redes.seguidoresMaximos, alcance: Math.round((usuario.alcance ?? 1) * 100) / 100,
    fama: Math.round(famaDeLaPersona(partida) * 10) / 10, communityManager: Boolean(redes.communityManager),
    contratos: redes.contratos.length, ofertas: redes.ofertas.length, firmados: redes.firmados, cobradoReal: Math.round(redes.cobradoReal),
  };
}
