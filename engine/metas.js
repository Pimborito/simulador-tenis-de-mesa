// Metas y logros (v0.32; datos en data/metas.js). Las metas son de cada vida: se revisan al cerrar cada año y al retirarse y las
// cumplidas suman al puntaje del legado. Los logros se juntan entre vidas: se revisan al retirarse, con todas las vidas terminadas.
// Condiciones: listas de cláusulas { campo, min?, max? } sobre una "foto" (fotoDeLaVida para las metas, fotoDeLasVidas para los
// logros). Lo que se cumplió queda en `partida.metas.cumplidas` ({ id, anio, edad }) y `partida.logros` ({ id, anio, vidas }),
// cada uno con su figurita del álbum en un sobre (`album`, ver engine/carrera/album.js).
//
// Frenos: metaCumplida { metas: [{ id, titulo, dificultad }] }, logroNuevo { logros: [...] }

import { LLAVES_GRAN_SLAM } from '../data/grandSlam.js';
import { DIVISIONES } from '../data/ranking.js';
import { METAS, LOGROS } from '../data/metas.js';
import { EVENTOS } from '../data/eventosDeVida.js';
import { LEGADO } from '../data/retiro.js';
import { resumenDeLegado, resumenDeEntrenador, puntajeDeLegado } from './carrera/legado.js';

/** El estado inicial de las metas de una vida (lo que va en `partida.metas`). */
export function crearEstadoDeMetas() {
  return { cumplidas: [] };
}

const valorEn = (foto, campo) => campo.split('.').reduce((o, k) => (o == null ? null : o[k]), foto);

/** Si se cumplen todas las cláusulas. Un campo vacío no cumple. */
export function cumple(foto, cuando) {
  return cuando.every(({ campo, min, max }) => {
    const v = valorEn(foto, campo);
    if (v == null || Number.isNaN(v)) return false;
    return (min == null || v >= min) && (max == null || v <= max);
  });
}

/** Todas las marcas que dejan los eventos de vida, en 0: la foto de la vida las trae todas, tenga o no la marca. */
// `hijo` la deja el nacimiento (engine/carrera/hogar.js) y no una opción de un evento.
const MARCAS_POSIBLES = Object.fromEntries(['hijo', ...EVENTOS.lista.flatMap((e) => e.opciones.map((o) => o.efectos.marca))].filter(Boolean).map((m) => [m, 0]));

/**
 * La foto de la vida de hoy sobre la que se evalúan las metas.
 * @param {object} [retiro] al retirarse: { edad, quiebra } (1 si terminó por quiebra)
 */
export function fotoDeLaVida(partida, retiro = null) {
  const base = resumenDeLegado(partida);
  const entrenador = resumenDeEntrenador(partida);
  const medallas = base.medallasInternacionales;
  return {
    titulos: { ...base.titulos, cualquierGrandSlam: Object.values(LLAVES_GRAN_SLAM).reduce((suma, l) => suma + (base.titulos[l.titulo] ?? 0), 0) },
    medallas: { oro: medallas.oro ?? 0, plata: medallas.plata ?? 0, bronce: medallas.bronce ?? 0, total: (medallas.oro ?? 0) + (medallas.plata ?? 0) + (medallas.bronce ?? 0) },
    mejores: { ...base.mejores, divisionNro: base.mejores.division ? DIVISIONES.indexOf(base.mejores.division) : null },
    entrenador: entrenador && { ...entrenador, titulosDeAlumnos: Object.values(entrenador.titulosDeAlumnos).reduce((a, b) => a + b, 0) },
    eventos: partida.eventos?.historial.length ?? 0,
    marcas: { ...MARCAS_POSIBLES, ...Object.fromEntries(Object.keys(partida.eventos?.marcas ?? {}).map((m) => [m, 1])) },
    edad: partida.usuario.edad,
    retiro,
    puntaje: puntajeDeLegado({ ...base, entrenador, metas: [] }),
  };
}

/** Lo acumulado de todas las vidas terminadas (`partida.vidas`) sobre lo que se evalúan los logros. */
export function fotoDeLasVidas(partida) {
  const titulos = Object.fromEntries(Object.keys(LEGADO.porTitulo).map((k) => [k, 0]));
  let alumnosFormados = 0;
  let titulosDeAlumnos = 0;
  for (const v of partida.vidas) {
    for (const [k, n] of Object.entries(v.titulos)) titulos[k] = (titulos[k] ?? 0) + n;
    alumnosFormados += v.entrenador?.alumnosFormados ?? 0;
    titulosDeAlumnos += Object.values(v.entrenador?.titulosDeAlumnos ?? {}).reduce((a, b) => a + b, 0);
  }
  return { vidas: partida.vidas.length, mejorPuntaje: Math.max(0, ...partida.vidas.map((v) => v.puntaje)), titulos, alumnosFormados, titulosDeAlumnos };
}

/**
 * Revisa las metas de la vida y marca las que se cumplieron desde la última vez.
 * @returns {Array} frenos (a lo sumo `metaCumplida`)
 */
export function revisarMetas(partida, retiro = null) {
  const hechas = new Set(partida.metas.cumplidas.map((m) => m.id));
  const foto = fotoDeLaVida(partida, retiro);
  const nuevas = METAS.filter((m) => !hechas.has(m.id) && cumple(foto, m.cuando));
  return nuevas.length ? [cumplirMetas(partida, nuevas)] : [];
}

/** Anota esas metas como cumplidas hoy. @returns {object} el freno `metaCumplida` */
export function cumplirMetas(partida, metas) {
  for (const { id } of metas) partida.metas.cumplidas.push({ id, anio: partida.mundo.anio, edad: partida.usuario.edad, album: 'sobre' });
  return { tipo: 'metaCumplida', metas: metas.map(({ id, titulo, dificultad }) => ({ id, titulo, dificultad })) };
}

/**
 * Revisa los logros con todas las vidas terminadas (después de guardar la última en `partida.vidas`).
 * @returns {Array} frenos (a lo sumo `logroNuevo`)
 */
export function revisarLogros(partida) {
  const hechos = new Set(partida.logros.map((l) => l.id));
  const foto = fotoDeLasVidas(partida);
  const nuevos = LOGROS.filter((l) => !hechos.has(l.id) && cumple(foto, l.cuando));
  for (const l of nuevos) partida.logros.push({ id: l.id, anio: partida.mundo.anio, vidas: partida.vidas.length, album: 'sobre' });
  return nuevos.length ? [{ tipo: 'logroNuevo', logros: nuevos.map(({ id, titulo, dificultad }) => ({ id, titulo, dificultad })) }] : [];
}
