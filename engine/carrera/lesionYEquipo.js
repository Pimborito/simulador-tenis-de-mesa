// Las fechas de su equipo (la Liga, la Copa y las ligas de Europa) con el usuario lesionado (v0.148.0): el equipo juega sin él, salvo que haya elegido jugar igual
// (`decisiones.juegaLesionado`, solo con una lesión que se lo permita). A lo que va con una delegación —el Campeonato Argentino, los selectivos y la Selección— un lesionado
// no viaja nunca, y a un torneo al que se anota solo va como diga su inscripción (engine/carrera/inscripciones.js).

import { LESION_Y_EQUIPO as L } from '../../data/lesionYEquipo.js';
import { equiposDeLaSemana, seriesConDoblesDeLaSemana } from '../equipos/convocados.js';
import { concordancia, llenar } from '../textos.js';
import { contarSeriesSinEl } from './faltaAlEquipo.js';
import { llegaLesionado } from './inscripciones.js';

const FALTA = { motivo: 'lesion', certificado: true, avisado: true };

/** Las competencias por equipos de la semana a las que se va con una delegación. */
const conDelegacion = ({ mundo, usuario }) => seriesConDoblesDeLaSemana(mundo, usuario).filter((s) => s.conDelegacion).map((s) => s.nombre);

/**
 * Si esta semana puede elegir jugar lesionado con su equipo. Cuenta la lesión con la que va a llegar: a la que le queda una semana se la cura antes de la fecha.
 * @returns {{ ok: boolean, competencias: string[], motivo?: string }} competencias: las fechas de su equipo o, si no hay, a las que iría con una delegación y no va a viajar
 */
export function puedeJugarLesionado(partida) {
  const { mundo, usuario } = partida;
  const suyas = equiposDeLaSemana(mundo, usuario);
  const competencias = suyas.length ? suyas : conDelegacion(partida);
  const motivo = !llegaLesionado(usuario) ? 'sano' : !competencias.length ? 'sinEquipo' : !suyas.length ? 'noViaja' : !L.puedeJugarCon.includes(usuario.estado.lesion.gravedad) ? 'grave' : null;
  return { ok: !motivo, competencias, ...(motivo ? { motivo: llenar(L.motivos[motivo], { ...concordancia(usuario), competencia: competencias.join(' y al ') }) } : {}) };
}

/**
 * Las series con dobles de la semana en las que va a poder estar, para pedírselo al capitán: lesionado no viaja con una delegación, y con su equipo va solo si eligió jugar así.
 * @returns {{ series: Array<{ clave, nombre }>, motivo: string|null }} motivo: por qué no hay ninguna
 */
export function seriesConDobles(partida, decisiones) {
  const { mundo, usuario } = partida;
  const todas = seriesConDoblesDeLaSemana(mundo, usuario);
  const { ok, motivo: noJuega } = puedeJugarLesionado(partida);
  const series = todas.filter((s) => !llegaLesionado(usuario) || (!s.conDelegacion && ok && decisiones.juegaLesionado)).map(({ clave, nombre }) => ({ clave, nombre }));
  const motivo = series.length ? null : !todas.length ? L.motivos.sinDobles : noJuega ?? llenar(L.motivos.sinElegir, concordancia(usuario));
  return { series, motivo };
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
