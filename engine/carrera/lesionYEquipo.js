// Las fechas de su equipo (la Liga, la Copa y las ligas de Europa) con el usuario lesionado (v0.148.0): el equipo juega sin él, salvo que haya elegido jugar igual
// (`decisiones.juegaLesionado`, solo con una lesión que se lo permita). A lo que va con una delegación —el Campeonato Argentino, los selectivos y la Selección— un lesionado
// no viaja nunca, y a un torneo al que se anota solo va como diga su inscripción (engine/carrera/inscripciones.js).

import { LESION_Y_EQUIPO as L } from '../../data/lesionYEquipo.js';
import { equiposDeLaSemana } from '../equipos/convocados.js';
import { concordancia, llenar } from '../textos.js';
import { contarSeriesSinEl } from './faltaAlEquipo.js';
import { llegaLesionado } from './inscripciones.js';

const FALTA = { motivo: 'lesion', certificado: true, avisado: true };

/**
 * Si esta semana puede elegir jugar lesionado con su equipo. Cuenta la lesión con la que va a llegar: a la que le queda una semana se la cura antes de la fecha.
 * @returns {{ ok: boolean, competencias: string[], motivo?: string }}
 */
export function puedeJugarLesionado({ mundo, usuario }) {
  const { lesion } = usuario.estado;
  const competencias = equiposDeLaSemana(mundo, usuario);
  const motivo = !llegaLesionado(usuario) ? 'sano' : !competencias.length ? 'sinEquipo' : !L.puedeJugarCon.includes(lesion.gravedad) ? 'grave' : null;
  return { ok: !motivo, competencias, ...(motivo ? { motivo: llenar(L.motivos[motivo], concordancia(usuario)) } : {}) };
}

/** Las inscripciones con una fecha de equipo a la que falta, o a la que va lesionado. */
function conSuEquipo(inscripciones, comoVa) {
  const { europa = {}, ligaEquipos, copaClubes } = inscripciones;
  return { ...inscripciones, ligaEquipos: { ...comoVa, ...ligaEquipos }, copaClubes: { ...comoVa, ...copaClubes }, europa: { ...europa, jornada: { ...comoVa, ...europa.jornada } } };
}

/**
 * Cómo va a las fechas de su equipo, después de entrenar: si se lesionó esta semana, tampoco juega.
 * @param {object} inscripciones las que pudo pagar, con su falta al equipo si la decidió
 */
export function conLaLesion({ usuario }, decisiones, inscripciones) {
  const { lesion } = usuario.estado;
  if (!lesion) return inscripciones;
  const juega = decisiones.juegaLesionado && L.puedeJugarCon.includes(lesion.gravedad);
  return conSuEquipo(inscripciones, juega ? { lesionado: true } : { ausencia: FALTA });
}

/** Lo que hizo su equipo sin él por la lesión, para avisarle: [{ competencia, equipo, ganadas, perdidas, playoff, texto }]. */
export const avisosDelEquipoSinEl = (partida, r, inscripciones) => contarSeriesSinEl(partida, r, inscripciones, FALTA.motivo)
  .map(({ clave, ...datos }) => ({ ...datos, texto: llenar(L.avisos[clave], { ...datos, ...concordancia(partida.usuario) }) }));
