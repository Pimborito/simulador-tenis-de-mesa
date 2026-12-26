// Cómo se lleva el ayudante con el entrenador principal de su club (v0.140.0; antes, dentro de consejosDelPrincipal.js; números en data/relacionConElPrincipal.js). Arranca con parte de
// la relación que traía de jugador y se mueve cada semana por los consejos que sigue, cómo trata a sus alumnos, los resultados, los cursos y las situaciones con él (los eventos).
// Pesa en qué tan bien le aconseja, en lo que le pide para dejarle su puesto y en la chance de que se lo ofrezca (ofertasDePrincipal.js).
//
// `entrenador.principal` (opcional): { profeId, relacion, dados, seguidos, ignorados, rachas, sinOcuparse?, situaciones?, ultimaSemana? }. `sinOcuparse` son las semanas seguidas sin hacer nada
// con sus alumnos. `ultimaSemana` es por qué se movió: [{ clave, puntos }], y se
// sobreescribe cada semana. Con otro principal, arranca de nuevo.

import { RELACION_PROFE } from '../../data/carrera.js';
import { GRUPO_DE_LA_CAUSA, RELACION_CON_EL_PRINCIPAL as R } from '../../data/relacionConElPrincipal.js';
import { limitar } from '../util.js';

/** El principal de un club donde también trabaja el usuario, o null si no hay otro profe. */
export const principalDelClub = (mundo, clubId) => mundo.clubes.find((c) => c.id === clubId)?.profes.find((p) => !p.usuario) ?? null;

/** El principal del club donde el usuario es ayudante, o null si no lo es (o el club no tiene otro profe). */
export function principalDelAyudante({ etapa, mundo, entrenador }) {
  return etapa === 'entrenador' && entrenador?.rol === 'ayudante' ? principalDelClub(mundo, entrenador.clubId) : null;
}

const seguimientoNuevo = (principal, relacion = R.inicial) => ({ profeId: principal.id, relacion, dados: 0, seguidos: 0, ignorados: 0, rachas: {} });

/** El seguimiento con ese principal: el guardado o, si es otro, uno nuevo. */
export function seguimientoDelPrincipal(entrenador, principal) {
  return entrenador.principal?.profeId === principal.id ? entrenador.principal : seguimientoNuevo(principal);
}

/** Con cuánto arranca: una parte de lo que se llevaba de jugador con ese profe o, si es otro, con el club. */
export function relacionDeArranque(usuario, club, principal) {
  const enEseClub = usuario.clubId === club.id;
  const traia = enEseClub ? usuario.relacionProfe : usuario.relacionesClubes?.[club.id];
  if (traia == null) return R.inicial;
  const parte = enEseClub && usuario.profeId === principal.id ? R.arranque.mismoProfe : R.arranque.mismoClub;
  return limitar(R.inicial + (traia - RELACION_PROFE.inicial) * parte);
}

/** Empieza a trabajar con el principal de ese club. */
export function conocerAlPrincipal({ mundo, usuario, entrenador }, club) {
  const principal = principalDelClub(mundo, club.id);
  if (principal) entrenador.principal = seguimientoNuevo(principal, relacionDeArranque(usuario, club, principal)); else delete entrenador.principal;
}

/** Algo que pasó entre los dos (un evento): se nota en el momento y queda anotado para el cierre de la semana. */
export function moverPorUnaSituacion(partida, puntos) {
  const principal = principalDelAyudante(partida);
  if (!principal) return;
  const s = (partida.entrenador.principal = seguimientoDelPrincipal(partida.entrenador, principal));
  s.relacion = limitar(s.relacion + puntos);
  s.situaciones = (s.situaciones ?? 0) + puntos;
}

/** Lo que el principal vio de la semana, además de los consejos: las causas que se cumplen. */
function loQueVio({ alumnos, sinOcuparse, acompano, dejoSolos, titulos, podios, curso }) {
  const causas = [];
  const conEl = alumnos.length ? alumnos.reduce((s, a) => s + (a.relacionProfe ?? RELACION_PROFE.inicial), 0) / alumnos.length : null;
  if (conEl !== null && conEl >= R.alumnos.bien) causas.push('alumnosBien');
  if (conEl !== null && conEl < R.alumnos.mal) causas.push('alumnosMal');
  if (alumnos.length && sinOcuparse >= R.semanasSinOcuparse) causas.push('nadaConEllos');
  if (acompano) causas.push('acompanar');
  if (dejoSolos) causas.push('dejarlosSolos');
  const importantes = titulos.filter((t) => !['tmt', 'interescuelas'].includes(t.titulo));
  if (importantes.length) causas.push('titulo'); else if (titulos.length || podios) causas.push('podio');
  if (curso) causas.push(curso);
  return causas;
}

/**
 * Cierra la semana del ayudante: junta por qué se movió la relación, la mueve y lo deja anotado.
 * @param {object} principal el que tenía al empezar la semana
 * @param {{ consejos: { consejosSeguidos: number, consejosIgnorados: number }, alumnos: Array, atendio: boolean, acompano: boolean, dejoSolos: boolean, titulos: Array, podios: number,
 *   curso: 'curso'|'capacitacion'|null }} semana `consejos`: lo que mueven los que siguió y los que ignoró (consejosDelPrincipal.js); `atendio`: si hizo algo con sus alumnos
 */
export function cerrarSemanaConElPrincipal({ entrenador }, principal, { consejos, atendio, ...semana }) {
  const s = (entrenador.principal = seguimientoDelPrincipal(entrenador, principal));
  s.sinOcuparse = atendio ? 0 : (s.sinOcuparse ?? 0) + 1;
  const leImporta = R.caracter[principal.caracter] ?? {};
  const causas = [
    ...Object.entries(consejos).map(([clave, puntos]) => ({ clave, puntos })),
    ...loQueVio({ ...semana, sinOcuparse: s.sinOcuparse }).map((clave) => ({ clave, puntos: R.puntos[clave] * (leImporta[GRUPO_DE_LA_CAUSA[clave]] ?? 1) })),
    { clave: 'tiempo', puntos: (R.inicial - s.relacion) * RELACION_PROFE.vueltaPorSemana },
  ];
  s.relacion = limitar(s.relacion + causas.reduce((suma, c) => suma + c.puntos, 0));
  if (s.situaciones) causas.unshift({ clave: 'situacion', puntos: s.situaciones }); // ya se había movido cuando pasó
  delete s.situaciones;
  s.ultimaSemana = causas.filter((c) => c.puntos).map((c) => ({ ...c, puntos: Math.round(c.puntos * 100) / 100 }));
}
