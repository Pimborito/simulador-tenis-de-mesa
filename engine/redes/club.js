// Redes y auspicios del club propio (v0.41): el club tiene visibilidad en redes (0 a 100) en vez de seguidores. Sube con lo que
// publica el dueño (una acción de su semana) o el community manager del club (personal con sueldo en data/club.js: GASTOS), se
// va olvidando, atrae socios (engine/club/socios.js: atractivoDelClub) y le da fama para los auspicios de comercios y marcas,
// que entran a la caja del club. Las reglas de los contratos son las de engine/redes/sponsors.js. Los números están en
// data/redes.js (REDES_DEL_CLUB).
//
//   partida.club.redes = { contratos, ofertas, historial, firmados, cobradoReal (auspicios), visibilidad, communityManager: boolean,
//                          publicadasDeLaSemana }
//
// Los frenos que devuelve `cerrarSemanaDeRedesDelClub` son los de los sponsors con `titular: 'club'`.

import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';
import { REDES_DEL_CLUB } from '../../data/redes.js';
import { GASTOS } from '../../data/club.js';
import { asentar, precio } from '../economia/cuenta.js';
import { limitar } from '../util.js';
import { crearSponsors, escalonesQueAlcanza, maximoDeContratos, cerrarSemanaDeSponsors, aceptarOferta, rechazarOfertas, rescindirContrato, publicacionesPedidas, recibirOferta, comoEntra, quienesLoBuscan } from './sponsors.js';
import { publicacionesEfectivas } from './redes.js';
import { visibilidadDelClub } from '../club/camisetas.js';

/** Las redes de un club recién puesto en marcha. */
export function crearRedesDelClub() {
  return { ...crearSponsors(), visibilidad: 0, communityManager: false, publicadasDeLaSemana: 0 };
}

const clubDeLaPartida = (partida) => partida.mundo.clubes.find((c) => c.id === partida.club.clubId);
const ahoraDe = (mundo) => ({ anio: mundo.anio, semana: mundo.semana });

/** La fama del club para los auspicios (0 a 100): su nivel, el prestigio del dueño y la visibilidad. */
export function famaDelClub(partida) {
  const f = REDES_DEL_CLUB.fama;
  return f.nivel * clubDeLaPartida(partida).nivel + f.prestigio * partida.entrenador.prestigio + f.visibilidad * visibilidadDelClub(partida);
}

/** Los auspicios pagan más cuantas más mesas tiene el club. */
function pagoPorMesas(club) {
  const { referencia, exponente, minimo, maximo } = REDES_DEL_CLUB.pagoPorMesas;
  return limitar(Math.pow(club.mesas / referencia, exponente), minimo, maximo);
}

/** Las reglas de los auspicios (v0.117.0: pagan más si el dueño estudió Administración). */
function reglasDelClub(partida) {
  const factor = pagoPorMesas(clubDeLaPartida(partida)) * efectoDelTitulo(partida.entrenador.formacion, 'auspicios');
  return {
    escalones: REDES_DEL_CLUB.escalones, contratosPorFama: REDES_DEL_CLUB.contratosPorFama, chanceSemanal: REDES_DEL_CLUB.chanceSemanal,
    factorDePago: () => factor,
  };
}

/** Lo que suele juntar por semana en auspicios un club por su nivel, sin el nombre de su dueño ni redes (v0.108.0; cuenta en lo que vale, engine/club/valor.js). */
export function auspiciosDelClubSolo(cuenta, club) {
  const { fama, contratosPorFama, escalones, parteDelTiempo } = REDES_DEL_CLUB;
  const suFama = fama.nivel * club.nivel;
  const pagos = escalonesQueAlcanza(escalones, suFama).map(([, e]) => e.pagoSemanal);
  if (!pagos.length) return 0;
  const promedio = pagos.reduce((a, b) => a + b, 0) / pagos.length;
  return precio(cuenta, maximoDeContratos(contratosPorFama, suFama) * promedio * pagoPorMesas(club) * parteDelTiempo);
}

/** Cuántos auspicios puede tener a la vez con la fama de hoy. */
export function maximoDeAuspicios(partida) {
  return maximoDeContratos(REDES_DEL_CLUB.contratosPorFama, famaDelClub(partida));
}

/** Cuántas publicaciones por semana necesita el club para cumplir sus auspicios (sin contar las del community manager). */
export function publicacionesNecesariasDelClub(partida) {
  const redes = partida.club.redes;
  const pedidas = publicacionesPedidas(redes) / 4;
  return Math.max(0, Math.min(REDES_DEL_CLUB.visibilidad.maximoPorSemana, Math.ceil(pedidas - (redes.communityManager ? REDES_DEL_CLUB.communityManager.publicacionesPorSemana : 0))));
}

/** El dueño publica por el club esta semana: queda anotado y se cuenta al cerrarla. @returns {number} cuántas anotó */
export function anotarPublicacionesDelClub(partida, n) {
  const redes = partida.club.redes;
  redes.publicadasDeLaSemana = Math.min(REDES_DEL_CLUB.visibilidad.maximoPorSemana, Math.max(0, n));
  return redes.publicadasDeLaSemana;
}

/** Pone o saca al community manager del club. */
export function ponerCommunityManagerDelClub(partida, si) {
  partida.club.redes.communityManager = Boolean(si);
  return { ok: true };
}

/** Suma visibilidad de golpe (un video del club que se hace conocido). */
export function sumarVisibilidadDelClub(partida, puntos) {
  const redes = partida.club?.redes;
  if (redes) redes.visibilidad = limitar(redes.visibilidad + puntos, 0, REDES_DEL_CLUB.visibilidad.maxima);
}

/**
 * Cierra la semana de redes del club dentro de su caja: paga al community manager, mueve la visibilidad y cierra la semana de auspicios.
 * @returns {Array} frenos (con titular: 'club')
 */
export function cerrarSemanaDeRedesDelClub(partida, caja) {
  const { club: propio, economia, mundo, azar } = partida;
  const redes = propio.redes;
  const V = REDES_DEL_CLUB.visibilidad;
  let delCm = 0;
  if (redes.communityManager) {
    asentar(caja, 'gasto', 'communityManager', precio(economia, GASTOS.sueldoDelCommunityManager));
    delCm = REDES_DEL_CLUB.communityManager.publicacionesPorSemana;
  }
  const publicaciones = Math.min(redes.publicadasDeLaSemana, V.maximoPorSemana) + delCm;
  redes.publicadasDeLaSemana = 0;
  redes.visibilidad = limitar(redes.visibilidad * V.olvido + V.porPublicacion * publicacionesEfectivas(publicaciones, V.repeticion), 0, V.maxima);
  return cerrarSemanaDeSponsors({
    sponsors: redes, libro: caja, indice: economia.indice, azar, ahora: ahoraDe(mundo),
    fama: famaDelClub(partida), publicaciones, reglas: reglasDelClub(partida),
  }).map((f) => ({ ...f, titular: 'club' }));
}

/** Le llega al club una oferta de una marca de las que alcanza, si hay. @returns {boolean} si llegó */
export function recibirOfertaDeAuspicio(partida) {
  return recibirOferta(partida.club.redes, { fama: famaDelClub(partida), azar: partida.azar, reglas: reglasDelClub(partida) });
}

// ---------------------------------------------------------------------------------------------------
// Decisiones del dueño

const lugaresDelClub = (partida) => ({ maximo: maximoDeAuspicios(partida), escalones: REDES_DEL_CLUB.escalones });

/** Si hoy el club puede firmar con esa marca y qué auspicio tendría que dejar. @returns {{ entra: boolean, deja: object|null }} */
export const comoEntraElAuspicio = (partida, oferta) => comoEntra(partida.club.redes, oferta, lugaresDelClub(partida));

/** Si con la fama del club y los auspicios que tiene lo puede buscar alguna marca. */
export const alClubLoPuedeBuscarUnaMarca = (partida) => quienesLoBuscan(partida.club.redes, famaDelClub(partida), reglasDelClub(partida)).loBuscan.length > 0;

export function aceptarAuspicio(partida, ofertaId) {
  return aceptarOferta(partida.club.redes, ofertaId, { ahora: ahoraDe(partida.mundo), ...lugaresDelClub(partida) });
}

export function rechazarAuspicios(partida, ofertaId = null) {
  rechazarOfertas(partida.club.redes, ofertaId);
}

export function rescindirAuspicio(partida, contratoId) {
  return rescindirContrato(partida.club.redes, contratoId, { libro: partida.club.caja, indice: partida.economia.indice, ahora: ahoraDe(partida.mundo) });
}
