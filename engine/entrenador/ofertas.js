// Las ofertas para ser principal (v0.26; desde la v0.140.0 miran cómo trabaja y no de qué club viene). Cada vez que abre el libro de pases (dos veces por año), al que ya cumplió el
// tiempo en su rol lo pueden llamar los clubes a los que les cumple lo que piden (data/puestoDePrincipal.js): al ayudante, también el suyo; al principal, los que no son más chicos
// que el que tiene. La chance está en ESCALERA de data/entrenador.js.

import { ESCALERA } from '../../data/entrenador.js';
import { PUESTO_DE_PRINCIPAL as P } from '../../data/puestoDePrincipal.js';
import { DE_AYUDANTE, RELACION_PROFE } from '../../data/carrera.js';
import { RELACION_CON_EL_PRINCIPAL } from '../../data/relacionConElPrincipal.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { limitar } from '../util.js';
import { loQueMejoro } from './loQueMejoraron.js';
import { alumnosDelEntrenador } from './profeDelUsuario.js';
import { principalDelClub, seguimientoDelPrincipal } from './relacionConElPrincipal.js';

/** Semanas que tiene que estar de ayudante antes de que lleguen las ofertas de principal (bajan con los cursos y la práctica de antes). */
export function semanasMinimasParaPrincipal(entrenador) {
  const e = ESCALERA;
  const semanas = e.semanasMinimas - e.reduccionPorNivel * entrenador.formacion.nivel - entrenador.practicaInicial / e.franjasPorSemanaDePractica;
  return Math.max(e.minimaAbsoluta, Math.round(semanas));
}

/** Las semanas que le faltan en su rol para que lo puedan llamar. */
export function semanasQueLeFaltan(entrenador) {
  const minimas = entrenador.rol === 'ayudante' ? semanasMinimasParaPrincipal(entrenador) : ESCALERA.minimaAbsoluta * 2;
  return Math.max(0, minimas - entrenador.semanasEnElRol);
}

/** Cuánto mejor (o peor) que lo normal se lleva con el principal de su club; 0 si no hay otro profe. */
function sobreLoNormal(mundo, entrenador) {
  const principal = entrenador.rol === 'ayudante' ? principalDelClub(mundo, entrenador.clubId) : null;
  return principal ? seguimientoDelPrincipal(entrenador, principal).relacion - RELACION_CON_EL_PRINCIPAL.inicial : 0;
}

/** La chance de que su propio club le ofrezca ser principal, si le cumple lo que pide: según cómo se lleva con el que está hoy (v0.115.0). */
export function chanceDelPropioClub(mundo, entrenador) {
  const { normal, porRelacion, alcance } = ESCALERA.oferta.propioClub;
  return normal + porRelacion * limitar(sobreLoNormal(mundo, entrenador) / alcance, -1, 1);
}

/** Cómo viene con sus alumnos, que es lo que miran los clubes: el promedio de los que ya llevan un tiempo (`relacion`, y `mejora` de los que llegaron de chicos; null si no hay ninguno) y los méritos que tiene. */
export function comoVieneTrabajando({ mundo, entrenador }) {
  const cuentan = alumnosDelEntrenador(mundo, entrenador).filter((a) => (a.alumnoDe?.semanas ?? 0) >= P.semanasParaContar);
  const chicos = cuentan.filter((a) => a.edad - a.alumnoDe.semanas / SEMANAS_POR_ANIO <= P.edadMaximaAlLlegar);
  const promedio = (quienes, de) => (quienes.length ? quienes.reduce((s, a) => s + de(a), 0) / quienes.length : null);
  return {
    relacion: promedio(cuentan, (a) => a.relacionProfe ?? RELACION_PROFE.inicial), mejora: promedio(chicos, loQueMejoro), curso: entrenador.formacion.nivel,
    mejorMejora: Math.max(entrenador.mejorMejora ?? 0, ...cuentan.map(loQueMejoro)), formado: entrenador.alumnosFormados > 0,
    titulo: P.titulosQueValen.some((t) => entrenador.titulosDeAlumnos[t]) || Boolean(entrenador.titulosNacionalesDeAlumnos),
  };
}

export const tamanoDelClub = (club) => Object.keys(P.tamanos).find((clave) => club.nivel < P.tamanos[clave].nivelMenorA);

/**
 * Lo que pide un club para ser su principal y si hoy lo cumple.
 * @param {object} como lo que devuelve comoVieneTrabajando
 * @returns {{ tamano: string, conSuPrincipal: 'bien'|'mal'|null, requisitos: Array<{ clave, pide: number, tiene: number|null, cumple: boolean, merito?: 'formado'|'titulo'|'mejora'|null }>, cumple: boolean }}
 */
export function loQuePideElClub({ mundo, entrenador }, club, como) {
  const tamano = tamanoDelClub(club);
  const { pide } = P.tamanos[tamano];
  const deMas = club.id === entrenador.clubId ? sobreLoNormal(mundo, entrenador) : 0;
  const conSuPrincipal = deMas >= P.enSuClub.desde ? 'bien' : deMas <= -P.enSuClub.desde ? 'mal' : null;
  const ajuste = P.enSuClub[conSuPrincipal] ?? { relacion: 0, mejora: 0, merito: 0 };
  const numero = (clave, n, tiene) => ({ clave, pide: n, tiene, cumple: tiene !== null && tiene >= n });
  const requisitos = [numero('relacion', pide.relacion + ajuste.relacion + (entrenador.rol === 'principal' ? P.relacionDelPrincipal : 0), como.relacion)];
  if (pide.mejora) requisitos.push(numero('mejora', pide.mejora + ajuste.mejora, como.mejora));
  if (pide.curso) requisitos.push(numero('curso', pide.curso, como.curso));
  if (pide.merito) {
    const n = pide.merito.mejora + ajuste.merito;
    const merito = como.formado ? 'formado' : como.titulo ? 'titulo' : como.mejorMejora >= n ? 'mejora' : null;
    requisitos.push({ clave: 'merito', pide: n, tiene: como.mejorMejora, cumple: Boolean(merito), merito });
  }
  return { tamano, conSuPrincipal, requisitos, cumple: requisitos.every((r) => r.cumple) };
}

/** Los clubes que lo podrían querer de principal: de ayudante, todos; de principal, los que no son más chicos que el suyo. */
export function clubesQueLoMiran({ mundo, entrenador }) {
  const actual = mundo.clubes.find((c) => c.id === entrenador.clubId);
  return mundo.clubes.filter((c) => !c.cerrado && (entrenador.rol === 'ayudante' || (c !== actual && c.nivel >= (actual?.nivel ?? 0))));
}

/**
 * Las ofertas de este libro de pases.
 * @returns {Array<{ clubId, rol: 'principal', propio?: boolean }>}
 */
export function ofertasDePrincipal(partida) {
  const { mundo, azar, entrenador } = partida;
  if (!entrenador.rol || semanasQueLeFaltan(entrenador)) return [];
  const o = ESCALERA.oferta;
  const como = comoVieneTrabajando(partida);
  const cumple = clubesQueLoMiran(partida).filter((club) => loQuePideElClub(partida, club, como).cumple);
  const ofertas = [];
  if (cumple.some((c) => c.id === entrenador.clubId) && azar.chance(chanceDelPropioClub(mundo, entrenador))) ofertas.push({ clubId: entrenador.clubId, rol: 'principal', propio: true });
  const chance = chanceDeOtroClub(entrenador, como, partida.mundo.anio);
  for (const club of azar.mezclar(cumple.filter((c) => c.id !== entrenador.clubId)).slice(0, o.clubesAfuera)) {
    if (azar.chance(chance)) ofertas.push({ clubId: club.id, rol: 'principal' });
  }
  return ofertas;
}

/** La parte de esa chance que le queda a quien arrancó de ayudante con un pasado que afuera no se conoce (ver DE_AYUDANTE): sube pareja hasta borrarse. */
function conocidoAfuera({ pasado }, anio) {
  const afuera = pasado && DE_AYUDANTE.pasados[pasado.clave].afuera;
  if (!afuera) return 1;
  return Math.min(1, afuera.parte + (1 - afuera.parte) * ((anio - pasado.anio) / afuera.anios));
}

/** La chance de que lo llame cada uno de los otros clubes que se fijan en él: más cuanto mejor se lleva con sus alumnos y más prestigio tiene. */
export function chanceDeOtroClub(entrenador, { relacion }, anio) {
  const o = ESCALERA.oferta;
  const pide = P.tamanos.chico.pide.relacion + (entrenador.rol === 'principal' ? P.relacionDelPrincipal : 0);
  const deMas = limitar(((relacion ?? 0) - pide) / (100 - pide), 0, 1);
  return Math.min(o.maximo, o.base + deMas * o.porRelacion + entrenador.prestigio * o.porPrestigio) * conocidoAfuera(entrenador, anio);
}
