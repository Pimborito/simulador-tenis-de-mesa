// Ofertas de la escalera del entrenador (v0.26): cada vez que abre el libro de pases (dos veces por año), el ayudante que ya
// cumplió el tiempo en el rol recibe propuestas de principal: la de su propio club, con más chance cuanto mejor se
// lleva con el principal, y las de otros clubes según su prestigio. El principal puede recibir de clubes más grandes. Valores en data/entrenador.js.

import { ESCALERA } from '../../data/entrenador.js';
import { CONSEJOS_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { limitar } from '../util.js';
import { principalDelClub, seguimientoDelPrincipal } from './consejosDelPrincipal.js';

/** Semanas que tiene que estar de ayudante antes de que lleguen las ofertas de principal (bajan con los cursos y la práctica de antes). */
export function semanasMinimasParaPrincipal(entrenador) {
  const e = ESCALERA;
  const semanas = e.semanasMinimas - e.reduccionPorNivel * entrenador.formacion.nivel - entrenador.practicaInicial / e.franjasPorSemanaDePractica;
  return Math.max(e.minimaAbsoluta, Math.round(semanas));
}

/** La chance de que su propio club le ofrezca ser principal: según cómo se lleva con el que está hoy (v0.115.0). */
export function chanceDelPropioClub(mundo, entrenador) {
  const { normal, porRelacion, alcance } = ESCALERA.oferta.propioClub;
  const principal = principalDelClub(mundo, entrenador.clubId);
  if (!principal) return normal;
  const { relacion } = seguimientoDelPrincipal(entrenador, principal);
  return normal + porRelacion * limitar((relacion - CONSEJOS_DEL_PRINCIPAL.relacionInicial) / alcance, -1, 1);
}

/**
 * Las ofertas de este libro de pases.
 * @returns {Array<{ clubId, rol: 'principal', propio?: boolean }>}
 */
export function ofertasDeEntrenador(mundo, azar, entrenador) {
  if (!entrenador.rol) return [];
  const o = ESCALERA.oferta;
  const ofertas = [];
  const actual = mundo.clubes.find((c) => c.id === entrenador.clubId);
  if (entrenador.rol === 'ayudante') {
    if (entrenador.semanasEnElRol < semanasMinimasParaPrincipal(entrenador)) return [];
    if (azar.chance(chanceDelPropioClub(mundo, entrenador))) ofertas.push({ clubId: entrenador.clubId, rol: 'principal', propio: true });
  } else if (entrenador.semanasEnElRol < ESCALERA.minimaAbsoluta * 2) return [];
  const chance = Math.min(o.maximo, o.base + entrenador.prestigio * o.porPrestigio);
  const posibles = mundo.clubes.filter((c) => c.id !== entrenador.clubId && !c.cerrado
    && c.nivel <= (actual?.nivel ?? 0) + o.alcanceDelClub.sobreElActual + entrenador.prestigio * o.alcanceDelClub.porPrestigio
    && (entrenador.rol === 'ayudante' || c.nivel >= (actual?.nivel ?? 0)));
  for (const club of azar.mezclar(posibles).slice(0, o.clubesAfuera)) {
    if (azar.chance(chance)) ofertas.push({ clubId: club.id, rol: 'principal' });
  }
  return ofertas;
}
