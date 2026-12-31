// Encargar las camisetas del club propio (v0.175.0; valores en CAMISETAS de data/club.js): una por socio, de la marca elegida, con un auspiciante que puede cubrir una
// parte y el resto repartido entre la caja del club y los jugadores. Los colores no se tocan; el diseño (el patrón) se puede cambiar en un club que no es del catálogo.

import { CAMISETAS } from '../../data/club.js';
import { SPONSORS } from '../../data/redes.js';
import { PATRONES } from '../../data/identidadDeClubes.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { asentar, precio } from '../economia/cuenta.js';
import { famaDelClub } from '../redes/club.js';
import { limitar } from '../util.js';
import { semanaDeHoy } from './camisetas.js';
import { esDelCatalogo } from './identidad.js';
import { sociosDelClub } from './lugar.js';
import { repartirSocios } from './socios.js';

const clubDe = ({ mundo, club }) => mundo.clubes.find((c) => c.id === club.clubId);

/** La chance de conseguir un auspiciante para las camisetas. */
export function chanceDeAuspiciante(partida) {
  const a = CAMISETAS.auspiciante;
  return limitar(famaDelClub(partida) / a.famaSegura, a.chanceMinima, a.chanceMaxima);
}

/** La cuenta de un encargo sin auspiciante: cuántas, cuánto salen y cuánto ponen el club y cada jugador. */
export function cuentaDeCamisetas(partida, marca, parteDelClub = 1, cubre = 0) {
  const cantidad = sociosDelClub(partida.mundo, partida.club.clubId).length;
  const unidad = precio(partida.economia, CAMISETAS.marcas[marca].precio);
  const total = unidad * cantidad;
  const resto = total * (1 - cubre);
  return { cantidad, unidad, total, delAuspiciante: total - resto, delClub: resto * parteDelClub, porJugador: unidad * (1 - cubre) * (1 - parteDelClub) };
}

/** La chance de que un socio se vaya si le toca pagar `porJugador`. */
export function chanceDeIrsePorLasCamisetas(partida, porJugador) {
  const j = CAMISETAS.jugador;
  const deMas = porJugador - precio(partida.economia, j.comodo);
  return limitar((deMas / precio(partida.economia, j.precioDeReferencia)) * j.maximoQueSeVa, 0, j.maximoQueSeVa);
}

/** Por qué no se puede hacer ese encargo, o null. La caja tiene que alcanzar para su parte aunque no aparezca un auspiciante. */
function motivoDeNoEncargar(partida, { marca, parteDelClub, patron }) {
  if (!Object.hasOwn(CAMISETAS.marcas, marca)) return 'Esa marca de camisetas no existe';
  if (!CAMISETAS.repartos.some((r) => r.parteDelClub === parteDelClub)) return 'Las camisetas las paga el club, los jugadores o mitad y mitad';
  const club = clubDe(partida);
  if (patron && esDelCatalogo(club.id)) return 'Este club usa su camiseta de siempre';
  if (patron && !Object.hasOwn(PATRONES, patron)) return 'Ese patrón de camiseta no existe';
  const { cantidad, delClub } = cuentaDeCamisetas(partida, marca, parteDelClub);
  if (!cantidad) return 'El club no tiene socios';
  if (delClub > Math.max(0, partida.club.caja.saldo)) return 'La caja del club no alcanza para su parte de las camisetas';
  return null;
}

/**
 * Encarga las camisetas. `auspiciante: true` busca uno. Los socios que no quieren pagarlas se van (los alumnos del dueño se quedan).
 * @returns {{ ok: boolean, motivo?: string, auspiciante?: string|null, pagoDelClub?: number, porJugador?: number, seFueron?: Array<string> }}
 */
export function encargarCamisetas(partida, { marca, parteDelClub = 1, auspiciante = false, patron = null }) {
  const motivo = motivoDeNoEncargar(partida, { marca, parteDelClub, patron });
  if (motivo) return { ok: false, motivo };
  const { azar, mundo, club: propio, entrenador } = partida;
  const [desde, hasta] = CAMISETAS.auspiciante.cubre;
  const loBanca = auspiciante && azar.chance(chanceDeAuspiciante(partida));
  const cubre = loBanca ? azar.entre(desde, hasta) : 0;
  const nombre = loBanca ? azar.elegir(SPONSORS.escalones.comercio.marcas) : null;
  const cuenta = cuentaDeCamisetas(partida, marca, parteDelClub, cubre);
  if (cuenta.delClub > 0) asentar(propio.caja, 'gasto', 'camisetas', cuenta.delClub);

  const chance = chanceDeIrsePorLasCamisetas(partida, cuenta.porJugador);
  const club = clubDe(partida);
  const seFueron = chance > 0 ? repartirSocios(mundo, club, sociosDelClub(mundo, club.id).filter((j) => j.esNpc && j.profeId !== entrenador.profeId && azar.chance(chance))) : [];

  propio.camisetas = {
    marca, hasta: semanaDeHoy(partida) + CAMISETAS.marcas[marca].anios * SEMANAS_POR_ANIO,
    ...(parteDelClub === 1 && { regaladas: true }), ...(nombre && { auspiciante: nombre }),
  };
  if (patron) club.identidad.camiseta.patron = patron;
  return { ok: true, auspiciante: nombre, pagoDelClub: cuenta.delClub, porJugador: cuenta.porJugador, seFueron };
}
