// Las camisetas del club propio (v0.175.0; valores en CAMISETAS de data/club.js): con qué camisetas juega hoy y cuánto pesan en lo que se ve el club.
// `club.camisetas` (opcional, solo en el propio): `{ marca, hasta, regaladas?, auspiciante?, avisada? }`; `marca` es null hasta el primer encargo y `hasta` es la
// semana absoluta en que dejan de servir. Encargarlas está en encargoDeCamisetas.js.

import { CAMISETAS } from '../../data/club.js';
import { REDES_DEL_CLUB } from '../../data/redes.js';
import { semanaAbsoluta } from '../internacional/mundoExterior.js';
import { limitar } from '../util.js';

export const semanaDeHoy = ({ mundo }) => semanaAbsoluta(mundo.anio, mundo.semana);

/** Cuántas semanas les quedan (null si todavía no empezó a correr el plazo). */
export const semanasDeCamisetas = (partida) => (partida.club.camisetas ? Math.max(0, partida.club.camisetas.hasta - semanaDeHoy(partida)) : null);

export const camisetasVencidas = (partida) => semanasDeCamisetas(partida) === 0;

/** Lo que suman (o restan) las camisetas a la visibilidad del club. */
export function visibilidadDeLasCamisetas(partida) {
  const puestas = partida.club.camisetas;
  if (camisetasVencidas(partida)) return CAMISETAS.visibilidadVencidas;
  if (!puestas?.marca) return 0;
  return CAMISETAS.marcas[puestas.marca].visibilidad + (puestas.regaladas ? CAMISETAS.visibilidadRegaladas : 0);
}

/** La visibilidad del club como se ve desde afuera: la de sus redes más la de sus camisetas. */
export function visibilidadDelClub(partida) {
  return limitar((partida.club.redes?.visibilidad ?? 0) + visibilidadDeLasCamisetas(partida), CAMISETAS.visibilidadVencidas, REDES_DEL_CLUB.visibilidad.maxima);
}

/** Al cerrar la semana: empieza a correr el plazo de un club sin camisetas y avisa una vez cuando vencen. @returns {Array} frenos */
export function revisarCamisetas(partida) {
  const { club: propio } = partida;
  propio.camisetas ??= { marca: null, hasta: semanaDeHoy(partida) + CAMISETAS.semanasDeGracia };
  if (propio.camisetas.avisada || !camisetasVencidas(partida)) return [];
  propio.camisetas.avisada = true;
  return [{ tipo: 'camisetasVencidas', marca: propio.camisetas.marca }];
}
