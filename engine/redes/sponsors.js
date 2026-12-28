// Contratos de sponsors (v0.41): las reglas que comparten la persona (jugador y entrenador) y el club propio. Un titular de
// sponsors es un objeto común que se guarda con la partida: { contratos, ofertas, historial, firmados, cobradoReal }.
//
// Cómo funciona:
//   - Cada semana, según su fama, a veces llega una oferta de una marca (de un escalón de data/redes.js). La oferta espera una
//     respuesta unas semanas; aceptarla la vuelve un contrato. Con todos los lugares ocupados solo lo buscan los escalones con
//     `haceLugar` (v0.154.0), con la misma frecuencia que si tuviera uno libre, y al firmar deja el contrato que menos le paga.
//   - El contrato paga cada semana. Cada SPONSORS.semanasDeCiclo semanas se cuentan las publicaciones que pidió: si no llegó,
//     hay una multa y una falta; con SPONSORS.faltasParaRescindir faltas seguidas la marca rescinde.
//   - Al vencer, si conserva la fama con la que firmó (y la que pide el escalón) y no tuvo faltas, la marca ofrece renovar.
// Las publicaciones de la semana se reparten entre los contratos que todavía las necesitan, el que más paga primero.
// Los montos del contrato están en pesos de 2026 y se cobran con el índice de inflación de la cuenta.

import { SPONSORS } from '../../data/redes.js';
import { asentar } from '../economia/cuenta.js';
import { limitar } from '../util.js';

const MAXIMO_DE_HISTORIAL = 30;

/** Un titular nuevo: sin contratos ni ofertas. */
export function crearSponsors() {
  return { contratos: [], ofertas: [], historial: [], firmados: 0, cobradoReal: 0 };
}

/** Cuántos contratos puede tener a la vez con esa fama. */
export function maximoDeContratos(contratosPorFama, fama) {
  return contratosPorFama.reduce((maximo, [desde, n]) => (fama >= desde ? n : maximo), 0);
}

/** Los escalones a los que llega esa fama, del más bajo al más alto: [[clave, escalon]]. */
export function escalonesQueAlcanza(escalones, fama) {
  return Object.entries(escalones).filter(([, e]) => fama >= e.fama).sort((a, b) => a[1].fama - b[1].fama);
}

/** El pago de un escalón según los seguidores (o lo que haga de referencia) que tiene el titular. */
export function factorPorSeguidores(seguidores, referencia) {
  const { exponente, minimo, maximo } = SPONSORS.pagoPorSeguidores;
  return limitar(Math.pow(Math.max(1, seguidores) / referencia, exponente), minimo, maximo);
}

/**
 * Cierra una semana de sponsors: cobra, cuenta las publicaciones, vence, ofrece renovar y a veces trae una oferta nueva.
 * @param {object} x
 * @param {object} x.sponsors el titular
 * @param {object} x.libro donde se asienta: la cuenta personal o la caja del club
 * @param {number} x.indice índice de inflación de la cuenta del usuario
 * @param {object} x.azar
 * @param {{ anio: number, semana: number }} x.ahora
 * @param {number} x.fama la fama de redes del titular (0 a 100)
 * @param {number} x.publicaciones las que se hicieron esta semana
 * @param {object} x.reglas { escalones (cada uno puede traer `maximo` y `haceLugar`), contratosPorFama, chanceSemanal, factorDePago(escalon) }
 * @returns {Array} frenos: sponsorIncumplido, sponsorRescindido, sponsorVencido y ofertaSponsor
 */
export function cerrarSemanaDeSponsors({ sponsors, libro, indice, azar, ahora, fama, publicaciones, reglas }) {
  const frenos = [];
  let disponibles = publicaciones;
  const nuevasOfertas = [];
  for (const c of [...sponsors.contratos].sort((a, b) => b.pagoSemanal - a.pagoSemanal)) {
    const cobrado = asentar(libro, 'ingreso', 'sponsors', c.pagoSemanal * indice);
    sponsors.cobradoReal += cobrado / indice;
    c.cobradoReal = (c.cobradoReal ?? 0) + cobrado / indice;
    const usa = Math.min(disponibles, Math.max(0, c.publicaciones - c.hechas));
    c.hechas += usa;
    disponibles -= usa;
    c.semanaDelCiclo += 1;
    c.semanasRestantes -= 1;
    if (c.semanaDelCiclo >= SPONSORS.semanasDeCiclo) cerrarCiclo(sponsors, c, { libro, indice, ahora, frenos });
    if (c.semanasRestantes <= 0 && sponsors.contratos.includes(c)) {
      terminarContrato(sponsors, c, 'vencio', ahora);
      const { fama: famaDelEscalon } = reglas.escalones[c.escalon];
      const renueva = c.faltas === 0 && fama >= Math.max(c.famaAlFirmar, famaDelEscalon) * SPONSORS.renovacionConFama && hayLugarEnElEscalon(sponsors, nuevasOfertas, reglas, c.escalon);
      if (renueva) nuevasOfertas.push(crearOferta({ clave: c.escalon, marca: c.marca, fama, azar, reglas, renovacion: true }));
      frenos.push({ tipo: 'sponsorVencido', marca: c.marca, renovacion: renueva });
    }
  }

  // Las ofertas esperan una respuesta unas semanas; las que no se contestan se pierden.
  sponsors.ofertas = sponsors.ofertas.filter((o) => (o.esperaRestante -= 1) > 0);
  sponsors.ofertas.push(...nuevasOfertas);
  const { alcanza, loBuscan } = quienesLoBuscan(sponsors, fama, reglas);
  if (loBuscan.length && sponsors.ofertas.length < SPONSORS.ofertasPendientes) {
    const parte = pesoDe(loBuscan) / pesoDe(alcanza);
    if (azar.chance(reglas.chanceSemanal * Math.min(2.5, fama / alcanza[0].fama) * parte)) recibirOferta(sponsors, { fama, azar, reglas });
  }
  if (sponsors.ofertas.some((o) => o.esperaRestante === SPONSORS.semanasDeOferta)) frenos.push({ tipo: 'ofertaSponsor', ofertas: sponsors.ofertas.map(describirOferta) });
  return frenos;
}

/** Si todavía entra otra marca de ese escalón (algunos tienen un `maximo` de contratos a la vez, contando las ofertas). */
function hayLugarEnElEscalon(sponsors, nuevasOfertas, reglas, clave) {
  const { maximo = Infinity } = reglas.escalones[clave];
  return [...sponsors.contratos, ...sponsors.ofertas, ...nuevasOfertas].filter((x) => x.escalon === clave).length < maximo;
}

const pesoDe = (escalones) => escalones.reduce((s, e) => s + e.peso, 0);

/**
 * Los escalones que hoy le pueden traer una oferta: con un lugar libre, todos los que alcanza con su fama y admiten otro contrato; sin lugar, solo los que lo hacen.
 * @returns {{ alcanza: Array<{ clave, fama, haceLugar, peso }>, loBuscan: Array }} peso: cuánto más seguido lo buscan los más altos
 */
export function quienesLoBuscan(sponsors, fama, reglas) {
  const alcanza = escalonesQueAlcanza(reglas.escalones, fama).filter(([clave]) => hayLugarEnElEscalon(sponsors, [], reglas, clave)).map(([clave, e], i) => ({ clave, fama: e.fama, haceLugar: e.haceLugar, peso: i + 1 }));
  const hayLugar = sponsors.contratos.length + sponsors.ofertas.length < maximoDeContratos(reglas.contratosPorFama, fama);
  return { alcanza, loBuscan: hayLugar ? alcanza : alcanza.filter((e) => e.haceLugar) };
}

/** Llega una oferta de una marca que no tenga, de un escalón de los que lo buscan. @returns {boolean} si llegó */
export function recibirOferta(sponsors, { fama, azar, reglas }) {
  const { loBuscan } = quienesLoBuscan(sponsors, fama, reglas);
  if (!loBuscan.length) return false;
  const clave = azar.elegirPonderado(Object.fromEntries(loBuscan.map((e) => [e.clave, e.peso])));
  const ocupadas = new Set([...sponsors.contratos, ...sponsors.ofertas].map((x) => x.marca));
  const libres = reglas.escalones[clave].marcas.filter((m) => !ocupadas.has(m));
  if (!libres.length) return false;
  sponsors.ofertas.push(crearOferta({ clave, marca: azar.elegir(libres), fama, azar, reglas }));
  return true;
}

/** No cumplió con las publicaciones del ciclo: una falta y la multa. @returns {object} el freno `sponsorIncumplido` */
export function incumplir(c, { libro, indice }) {
  c.faltas += 1;
  return { tipo: 'sponsorIncumplido', marca: c.marca, multa: asentar(libro, 'gasto', 'multaDeSponsor', c.pagoSemanal * indice * SPONSORS.multaPorFalta) };
}

/** Fin de ciclo: se cumplieron las publicaciones o hay multa y una falta (y, con demasiadas, la marca rescinde). */
function cerrarCiclo(sponsors, c, { libro, indice, ahora, frenos }) {
  if (c.hechas < c.publicaciones) {
    frenos.push(incumplir(c, { libro, indice }));
    if (c.faltas >= SPONSORS.faltasParaRescindir) {
      terminarContrato(sponsors, c, 'incumplimiento', ahora);
      frenos.push({ tipo: 'sponsorRescindido', marca: c.marca, motivo: 'incumplimiento' });
    }
  } else c.faltas = 0;
  c.hechas = 0;
  c.semanaDelCiclo = 0;
}

function crearOferta({ clave, marca, fama, azar, reglas, renovacion = false }) {
  const e = reglas.escalones[clave];
  return {
    id: azar.nuevoId('sp'), marca, escalon: clave, renovacion,
    pagoSemanal: Math.max(1000, Math.round(e.pagoSemanal * reglas.factorDePago(e) / 1000) * 1000),
    semanas: e.semanas, publicaciones: e.publicaciones, famaAlFirmar: Math.round(fama * 10) / 10,
    esperaRestante: SPONSORS.semanasDeOferta,
  };
}

/** La oferta como la ve el usuario. */
export function describirOferta(o) {
  return { id: o.id, marca: o.marca, escalon: o.escalon, renovacion: o.renovacion, pagoSemanal: o.pagoSemanal, semanas: o.semanas, publicaciones: o.publicaciones, esperaRestante: o.esperaRestante };
}

/** Saca un contrato (queda en el historial con el motivo). @returns {object} el contrato */
export function terminarContrato(sponsors, c, motivo, ahora) {
  sponsors.contratos = sponsors.contratos.filter((x) => x !== c);
  sponsors.historial.push({ marca: c.marca, escalon: c.escalon, desde: c.desde, hasta: { ...ahora }, motivo, cobradoReal: Math.round(c.cobradoReal ?? 0) });
  if (sponsors.historial.length > MAXIMO_DE_HISTORIAL) sponsors.historial.shift();
  return c;
}

/**
 * Si hoy puede firmar esa oferta y qué contrato tendría que dejar.
 * @param {object} x
 * @param {number} x.maximo cuántos contratos puede tener a la vez (maximoDeContratos)
 * @param {object} x.escalones los de las reglas del titular
 * @returns {{ entra: boolean, deja: object|null }} deja: el contrato que menos le paga, si no hay un lugar libre y la marca lo hace
 */
export function comoEntra(sponsors, oferta, { maximo, escalones }) {
  const sobran = sponsors.contratos.length + 1 - maximo;
  if (sobran <= 0) return { entra: true, deja: null };
  if (sobran > 1 || !sponsors.contratos.length || !escalones[oferta.escalon]?.haceLugar) return { entra: false, deja: null };
  return { entra: true, deja: sponsors.contratos.reduce((menor, c) => (c.pagoSemanal < menor.pagoSemanal ? c : menor)) };
}

/**
 * Acepta una oferta: pasa a ser un contrato y, si no había lugar, termina el que tiene que dejar.
 * @param {object} x { ahora, y lo de comoEntra: maximo, escalones }
 * @returns {{ ok: boolean, motivo?: string, contrato?: object }}
 */
export function aceptarOferta(sponsors, ofertaId, { ahora, maximo, escalones }) {
  const oferta = sponsors.ofertas.find((o) => o.id === ofertaId);
  if (!oferta) return { ok: false, motivo: 'Esa oferta ya no está' };
  const { entra, deja } = comoEntra(sponsors, oferta, { maximo, escalones });
  if (!entra) return { ok: false, motivo: 'Ya tiene todos los sponsors que puede atender' };
  if (deja) terminarContrato(sponsors, deja, 'reemplazado', ahora);
  const { esperaRestante, ...condiciones } = oferta;
  const contrato = { ...condiciones, desde: { ...ahora }, semanasRestantes: oferta.semanas, hechas: 0, semanaDelCiclo: 0, faltas: 0, cobradoReal: 0 };
  sponsors.contratos.push(contrato);
  sponsors.ofertas = sponsors.ofertas.filter((o) => o !== oferta);
  sponsors.firmados += 1;
  return { ok: true, contrato };
}

/** Rechaza una oferta (o todas, si no dice cuál). */
export function rechazarOfertas(sponsors, ofertaId = null) {
  sponsors.ofertas = ofertaId ? sponsors.ofertas.filter((o) => o.id !== ofertaId) : [];
}

/** Rescinde un contrato por decisión propia: paga una multa. @returns {{ ok: boolean, motivo?: string, multa?: number }} */
export function rescindirContrato(sponsors, contratoId, { libro, indice, ahora }) {
  const c = sponsors.contratos.find((x) => x.id === contratoId);
  if (!c) return { ok: false, motivo: 'No hay ese contrato' };
  const multa = asentar(libro, 'gasto', 'multaDeSponsor', c.pagoSemanal * indice * SPONSORS.multaPorRescindir);
  terminarContrato(sponsors, c, 'rescindido', ahora);
  return { ok: true, multa };
}

/**
 * Suma faltas a todos los contratos (una polémica, un sponsor que se enoja); los que llegan al límite se rescinden.
 * @returns {Array<string>} las marcas que rescindieron
 */
export function sumarFaltas(sponsors, n, ahora) {
  const rescindidos = [];
  for (const c of [...sponsors.contratos]) {
    c.faltas += n;
    if (c.faltas >= SPONSORS.faltasParaRescindir) {
      terminarContrato(sponsors, c, 'polemica', ahora);
      rescindidos.push(c.marca);
    }
  }
  return rescindidos;
}

/**
 * Cómo llega cada contrato al cierre de su ciclo si solo se publica lo que ya se sabe, repartido como al cerrar cada semana (primero el que más paga).
 * @param {{ puestas?: number, porSemana?: number }} publicaciones `puestas`: las de esta semana; `porSemana`: las que salen solas todas las semanas, esta incluida
 * @returns {Map<string, { semanas: number|null, sinCubrir: number }>} por id: cuántas semanas le quedan para cumplir, contando esta, y cuántas le faltarían ese día. Un
 *   contrato que termina antes no vuelve a contar: `{ semanas: null, sinCubrir: 0 }`
 */
export function comoVanLosContratos(sponsors, { puestas = 0, porSemana = 0 } = {}) {
  const van = new Map();
  const contratos = [...sponsors.contratos].sort((a, b) => b.pagoSemanal - a.pagoSemanal).map((c) => ({ ...c }));
  for (let semana = 1; semana <= SPONSORS.semanasDeCiclo; semana++) {
    let disponibles = porSemana + (semana === 1 ? puestas : 0);
    for (const c of contratos) {
      if (c.semanasRestantes <= 0) continue;
      const usa = Math.min(disponibles, Math.max(0, c.publicaciones - c.hechas));
      c.hechas += usa;
      disponibles -= usa;
      c.semanaDelCiclo += 1;
      c.semanasRestantes -= 1;
      if (c.semanaDelCiclo < SPONSORS.semanasDeCiclo) continue;
      if (!van.has(c.id)) van.set(c.id, { semanas: semana, sinCubrir: c.publicaciones - c.hechas });
      Object.assign(c, { hechas: 0, semanaDelCiclo: 0 });
    }
  }
  for (const c of contratos) if (!van.has(c.id)) van.set(c.id, { semanas: null, sinCubrir: 0 });
  return van;
}

/** Las publicaciones por ciclo que piden todos los contratos juntos. */
export function publicacionesPedidas(sponsors) {
  return sponsors.contratos.reduce((s, c) => s + c.publicaciones, 0);
}
