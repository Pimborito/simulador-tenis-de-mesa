// La gente del partido, como va en las fotos del cuaderno: las tres caras de cada uno.

import { escudoDe } from '../comun/escudo.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';

const GESTOS = ['neutral', 'sonriente', 'concentrado'];
const ROPA_SIN_CLUB = ['2b2f38', 'f5ecd7']; // grafito y marfil: quien no es de ningún club

async function caras(quien) {
  const fotos = await Promise.all(GESTOS.map((gesto) => retratoDe({ ...quien, gesto }, { encuadre: 'cara' })));
  return Object.fromEntries(GESTOS.map((gesto, i) => [gesto, fotos[i]]));
}

/** Cómo se dibuja a una persona de la API, con la remera de su club. */
async function aDibujar({ aspecto, sexo, edad, mano, clubId, identidadDelClub }) {
  return { aspecto, sexo, edad, mano, ropa: clubId ? await ropaDe({ id: clubId, identidad: identidadDelClub }) : ROPA_SIN_CLUB };
}

/**
 * @param {{ inicio: object, partido: object, cancha: object }} datos `inicio`: la pantalla `inicioJugador`; `partido`: `datos.partido`
 * @returns {Promise<Object<string, object>>} las caras de cada jugador de la cancha, por su clave
 */
export async function armarGente({ inicio, partido, cancha }) {
  const { persona, clubId, identidadDelClub } = inicio;
  const datosDe = (j) => (j.quien === 'usuario' ? { ...persona, clubId, identidadDelClub } : j.quien === 'companero' ? partido.companero : partido.rivales?.find((r) => r.id === j.clave) ?? partido.rival);
  return Object.fromEntries(await Promise.all(cancha.jugadores.map(async (j) => [j.clave, await caras(await aDibujar(datosDe(j)))])));
}

/**
 * El escudo de cada equipo de una serie. La serie no trae el club de cada equipo (pedido anotado): se usa el del jugador de ese lado cuando el equipo se llama como su club; si no,
 * uno con las iniciales. @param {object|null} serie `datos.partido.serie`
 */
export function escudosDeLaSerie(serie, inicio, rival) {
  if (!serie) return null;
  const de = (equipo, { club, clubId, identidadDelClub }) => (clubId && equipo.nombre.startsWith(club) ? escudoDe(clubId, equipo.nombre, identidadDelClub) : escudoDe(equipo.id, equipo.nombre));
  return { propio: de(serie.propio, inicio), rival: de(serie.rival, rival) };
}
