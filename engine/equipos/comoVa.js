// Cómo va un torneo por equipos (v0.150.0), igual para la Liga de Equipos y la Copa de Clubes: sus etapas con las tablas y los cruces, lo jugado y lo que falta, y desde ahí
// hasta dónde llegó un equipo y cuándo juega otra vez. Solo mira: no gasta azar ni cambia nada. Cada torneo arma sus etapas en su comoVa.js.
//
// Etapa: { clave, estado: 'jugada'|'enJuego'|'porJugar', zonas: [{ clave, equipoIds: en orden, cerrada, series, faltan: [{ semana, cruces }] }],
//   llaves: [{ clave, equipoIds: los que entraron, cruces: [{ ronda, ids: [a, b] (null = lugar vacío), semana, serie: la jugada o null }] }] }

import { fechasQueQuedan, loQueFaltaDeLaZona } from './fixture.js';
import { ordenarZona, SIN_SORTEO } from './tabla.js';

/** Una zona que terminó, con su orden definitivo. */
export const zonaCerrada = (clave, equipoIds, series) => ({ clave, equipoIds, cerrada: true, series, faltan: [] });

/** Una zona que se está jugando: la tabla de hoy y lo que falta. */
export const zonaEnJuego = (clave, zona, fechas) => ({
  clave, equipoIds: ordenarZona(zona.equipoIds, zona.series, SIN_SORTEO), cerrada: false, series: zona.series, faltan: loQueFaltaDeLaZona(zona, fechas),
});

/** Una serie de play-off jugada, como cruce. */
export const cruceJugado = ({ ronda, ...serie }) => ({ ronda, ids: serie.ids, semana: serie.semana, serie });

/** Un cruce que falta jugar: la semana sale del calendario (null si ya pasó la última fecha de la etapa). */
export const cruceQueFalta = (ronda, ids, { tipo, etapa, semana }) => ({ ronda, ids, semana: fechasQueQuedan({ tipo, etapa, semana })[0]?.semana ?? null, serie: null });

const estaEn = (ids, equipoId) => ids.includes(equipoId);
const perdio = ({ serie }, equipoId) => serie.ids[serie.ganador === 0 ? 0 : 1] !== equipoId;

/**
 * Dónde está un equipo, por la última etapa en la que figura.
 * @returns {{ etapa, clave: 'zona'|'afueraEnLaZona'|'llave'|'perdio'|'pasaSinJugar'|'jugoElPlayoff', donde: la clave de la zona o de la llave, puesto?, ronda? }|null} null si no lo juega
 */
export function lugarDelEquipo(etapas, equipoId) {
  for (const etapa of [...etapas].reverse()) {
    for (const llave of etapa.llaves) {
      const suyos = llave.cruces.filter((c) => estaEn(c.ids, equipoId));
      if (!suyos.length && etapa.estado === 'jugada' && estaEn(llave.equipoIds, equipoId)) return { etapa: etapa.clave, donde: llave.clave, clave: 'jugoElPlayoff' }; // una edición de antes de la v0.150.0, sin sus cruces
      if (!suyos.length) continue;
      const falta = suyos.find((c) => !c.serie);
      const ultimo = falta ?? suyos.at(-1); // están en el orden en que se juegan
      return { etapa: etapa.clave, donde: llave.clave, ronda: ultimo.ronda, clave: falta ? (falta.ids.includes(null) ? 'pasaSinJugar' : 'llave') : perdio(ultimo, equipoId) ? 'perdio' : 'llave' };
    }
    const zona = etapa.zonas.find((z) => estaEn(z.equipoIds, equipoId));
    if (zona) return { etapa: etapa.clave, donde: zona.clave, puesto: zona.equipoIds.indexOf(equipoId) + 1, clave: zona.cerrada ? 'afueraEnLaZona' : 'zona' };
  }
  return null;
}

/** La próxima fecha de un equipo: { etapa, semana, rivales: ids, ronda }, con `rivales` vacío si espera al ganador de otro cruce. null si no le queda nada por jugar. */
export function proximaFechaDelEquipo(etapas, equipoId) {
  const rivalEn = (ids) => ids.find((id) => id !== equipoId);
  for (const { clave: etapa, zonas, llaves } of etapas) {
    for (const { semana, cruces } of zonas.flatMap((z) => z.faltan)) {
      const suyos = cruces.filter((ids) => estaEn(ids, equipoId));
      if (suyos.length) return { etapa, semana, rivales: suyos.map(rivalEn), ronda: null };
    }
    const cruce = llaves.flatMap((l) => l.cruces).find((c) => !c.serie && estaEn(c.ids, equipoId));
    if (cruce) return { etapa, semana: cruce.semana, rivales: [rivalEn(cruce.ids)].filter(Boolean), ronda: cruce.ronda };
  }
  return null;
}
