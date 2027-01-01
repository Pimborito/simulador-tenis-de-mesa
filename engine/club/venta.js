// Vender el local del club propio (v0.71): mesas y mejoras, a mano o a la fuerza cuando la caja se hunde. La caja recupera
// una parte de lo que costó (INVERSIONES.venta, a precios de hoy), así que comprar y vender enseguida siempre pierde plata.
// Lo gastado se recupera menos: el recupero se multiplica por la condición (v0.73).
// Con menos mesas el cupo baja y los socios que sobran se van (los alumnos del dueño no). Comprar está en inversiones.js.

import { FUNDAR, INVERSIONES, MEJORAS, SOCIOS } from '../../data/club.js';
import { asentar } from '../economia/cuenta.js';
import { mejorasDelClub, mesasDeTorneoDelClub, recuperoDeMesa, recuperoDeMejora, condicionDeMesas, condicionDeMejora, mesasParaMejoras } from './local.js';
import { sociosDelClub } from './lugar.js';
import { ajustarSociosAlCupo } from './socios.js';
import { ALTO_RENDIMIENTO } from '../../data/altoRendimiento.js';
import { cerrarElCentro } from './altoRendimiento.js';
import { centroEnObra, mejorasEnObra, sacarObraDeMejora } from './obras.js';

const clubDe = (partida) => partida.mundo.clubes.find((c) => c.id === partida.club.clubId);

/** Las mejoras que tiene o está haciendo (v0.176.0). */
const mejorasYObras = (club) => [...mejorasDelClub(club), ...mejorasEnObra(club)];
const conCentro = (club) => Boolean(club.altoRendimiento || centroEnObra(club));

/** Las mesas que el club necesita: el mínimo, las que piden las mejoras que tiene o está haciendo y las del centro de alto rendimiento (v0.129.0). */
const mesasQueNecesita = (club) => Math.max(FUNDAR.mesasMinimas, mesasParaMejoras(mejorasYObras(club).length), conCentro(club) ? ALTO_RENDIMIENTO.requisitos.mesas : 0);

/** Cuántas mesas se pueden vender: el club no baja de las que necesita. */
export const mesasQueSePuedenVender = (club) => Math.max(0, club.mesas - mesasQueNecesita(club));

/** Saca una mesa (primero las comunes) y la caja cobra lo que recupera. @returns {number} lo cobrado */
function quitarUnaMesa(partida, club) {
  const deTorneo = club.mesas - mesasDeTorneoDelClub(club) <= 0;
  const cobro = asentar(partida.club.caja, 'ingreso', 'ventaDeMesas', recuperoDeMesa(partida.economia, { deTorneo, condicion: condicionDeMesas(club) }));
  if (deTorneo) club.mesasDeTorneo -= 1;
  club.mesas -= 1;
  for (const p of club.profes) if (!p.usuario) p.cupo = club.mesas * 4;
  return cobro;
}

/** Saca una mejora y la caja cobra lo que recupera. @returns {number} lo cobrado */
function quitarUnaMejora(partida, club, id) {
  const cobro = asentar(partida.club.caja, 'ingreso', 'ventaDeMejoras', recuperoDeMejora(partida.economia, id, { condicion: condicionDeMejora(club, id) }));
  club.mejoras = mejorasDelClub(club).filter((m) => m !== id);
  sacarObraDeMejora(club, id);
  if (club.condicion?.mejoras) delete club.condicion.mejoras[id];
  return cobro;
}

/**
 * Vende mesas. @returns {{ ok: boolean, motivo?: string, recupero?: number, seFueron?: Array<string> }} los socios que se fueron por el cupo
 */
export function venderMesas(partida, cantidad) {
  const club = clubDe(partida);
  if (!Number.isInteger(cantidad) || cantidad < 1) return { ok: false, motivo: 'Cantidad inválida' };
  const posibles = mesasQueSePuedenVender(club);
  if (cantidad > posibles) {
    const motivo = posibles === 0
      ? `No se pueden vender mesas: el club necesita ${mesasQueNecesita(club)} para sostener ${conCentro(club) ? 'sus mejoras y su centro' : 'sus mejoras'}`
      : `Se pueden vender hasta ${posibles} mesas (el mínimo es ${FUNDAR.mesasMinimas}, cada mejora pide ${INVERSIONES.mesasPorMejora} mesas, todas entran con ${INVERSIONES.ampliarLocal.maximoDeMesas}, y el centro de alto rendimiento, ${ALTO_RENDIMIENTO.requisitos.mesas})`;
    return { ok: false, motivo };
  }
  let recupero = 0;
  for (let i = 0; i < cantidad; i++) recupero += quitarUnaMesa(partida, club);
  return { ok: true, recupero, seFueron: ajustarSociosAlCupo(partida) };
}

/** Vende una mejora del local. @returns {{ ok: boolean, motivo?: string, recupero?: number }} */
export function venderMejora(partida, id) {
  const club = clubDe(partida);
  if (!mejorasDelClub(club).includes(id)) return { ok: false, motivo: 'El local no tiene esa mejora' };
  if (conCentro(club) && id === ALTO_RENDIMIENTO.requisitos.mejora) return { ok: false, motivo: `El centro de alto rendimiento usa el ${MEJORAS[id].nombre.toLowerCase()}` };
  return { ok: true, recupero: quitarUnaMejora(partida, club, id) };
}

/**
 * La venta forzosa: con la caja en rojo, el banco hace vender lo que sobra antes de dejar quebrar al club. Primero el centro de
 * alto rendimiento (v0.129.0), después las mesas que no ocupan los socios, después las mejoras (la más cara primero) y por último las mesas que quedan, hasta que el saldo llegue a
 * `hasta` o no quede nada por vender.
 * @returns {{ centro: boolean, mesas: number, mejoras: Array<string>, recupero: number, seFueron: Array<string> }|null} lo vendido, o null si no se vendió nada
 */
export function ventaForzosa(partida, { hasta }) {
  const club = clubDe(partida);
  const caja = partida.club.caja;
  const vendido = { centro: false, mesas: 0, mejoras: [], recupero: 0, seFueron: [] };
  const sobrantes = () => club.mesas - Math.max(FUNDAR.mesasMinimas, Math.ceil(sociosDelClub(partida.mundo, club.id).length / SOCIOS.porMesa));
  if (conCentro(club) && caja.saldo < hasta) {
    vendido.recupero += cerrarElCentro(partida).recupero;
    vendido.centro = true;
  }
  while (caja.saldo < hasta) {
    const ociosa = mesasQueSePuedenVender(club) > 0 && sobrantes() > 0;
    const mejora = mejorasYObras(club).sort((a, b) => MEJORAS[b].costo - MEJORAS[a].costo)[0];
    if (ociosa || (!mejora && mesasQueSePuedenVender(club) > 0)) {
      vendido.recupero += quitarUnaMesa(partida, club);
      vendido.mesas += 1;
    } else if (mejora) {
      vendido.recupero += quitarUnaMejora(partida, club, mejora);
      vendido.mejoras.push(mejora);
    } else break;
  }
  if (!vendido.centro && !vendido.mesas && !vendido.mejoras.length) return null;
  vendido.seFueron = ajustarSociosAlCupo(partida);
  return vendido;
}
