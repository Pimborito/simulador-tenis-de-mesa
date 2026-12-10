// Categorías por edad de la federación (FeTeMBA), tomadas de la Carrera de Campeones 2026-2027
// que pasó el usuario el 10/12/2026. Reglas confirmadas por el usuario ese mismo día:
// - La edad que cuenta es la "edad de temporada": la que se tiene al empezar la temporada (julio).
//   Todos cumplen años al empezar el año (enero), a mitad de temporada.
// - Menores (Sub-X): se juega si la edad de temporada es menor que X. Quien cumple X durante la
//   temporada sigue en Sub-X hasta junio. También se puede jugar cualquier Sub más grande.
// - Maxi (Maxi-X): se juega si se cumplen X años durante la temporada (o ya se tienen). También se
//   puede jugar cualquier Maxi más chica.
// - Un jugador puede anotarse en más de una categoría el mismo día.
// - Si una categoría no llega al mínimo de inscriptos, se junta con la de al lado: en Menores con la
//   más grande y en Maxi con la más chica. Es lo que pasa en la realidad con las Maxi altas.
// - Damas mayores es libre (cualquier edad) y se juega el día del Todo Competidor.

import { SEMANA_INICIO_TEMPORADA } from './calendario.js';

export const RAMAS = { m: 'Caballeros', f: 'Damas' };

export const MINIMO_INSCRIPTOS_CATEGORIA = 4;

// Cada grupo se juega en un tipo de fecha y tiene su coeficiente para el ranking (data/ranking.js).
// Las categorías de cada grupo van ordenadas en el sentido en que se juntan.
export const GRUPOS_CATEGORIAS = {
  menores: { fecha: 'superSerieMenores', competencia: 'menores', ramas: ['m', 'f'] },
  maxi: { fecha: 'superSerieMaxi', competencia: 'damasMaxis', ramas: ['m', 'f'] },
  mayores: { fecha: 'superSerieTC', competencia: 'damasMaxis', ramas: ['f'] },
};

export const CATEGORIAS = {
  // Menores, de la más chica a la más grande (se juntan hacia arriba).
  sub11: { nombre: 'Sub-11', grupo: 'menores', edad: 11 },
  sub13: { nombre: 'Sub-13', grupo: 'menores', edad: 13 },
  sub15: { nombre: 'Sub-15', grupo: 'menores', edad: 15 },
  sub17: { nombre: 'Sub-17', grupo: 'menores', edad: 17 },
  sub19: { nombre: 'Sub-19', grupo: 'menores', edad: 19 },
  sub23: { nombre: 'Sub-23', grupo: 'menores', edad: 23 },
  // Maxi, de la más grande a la más chica (se juntan hacia abajo).
  maxi70: { nombre: 'Maxi-70', grupo: 'maxi', edad: 70 },
  maxi65: { nombre: 'Maxi-65', grupo: 'maxi', edad: 65 },
  maxi60: { nombre: 'Maxi-60', grupo: 'maxi', edad: 60 },
  maxi55: { nombre: 'Maxi-55', grupo: 'maxi', edad: 55 },
  maxi50: { nombre: 'Maxi-50', grupo: 'maxi', edad: 50 },
  maxi40: { nombre: 'Maxi-40', grupo: 'maxi', edad: 40 },
  maxi30: { nombre: 'Maxi-30', grupo: 'maxi', edad: 30 },
  maxi24: { nombre: 'Maxi-24', grupo: 'maxi', edad: 24 },
  // Libre.
  mayores: { nombre: 'Mayores', grupo: 'mayores', edad: null },
};

/** Claves de las categorías de un grupo, en el orden en que se juntan. */
export function categoriasDelGrupo(grupo) {
  return Object.keys(CATEGORIAS).filter((c) => CATEGORIAS[c].grupo === grupo);
}

/** Edad al empezar la temporada en curso, según la semana del año. */
export function edadDeTemporada(edad, semana) {
  return semana >= SEMANA_INICIO_TEMPORADA ? edad : edad - 1;
}

/** Si alguien con esa edad de temporada puede jugar la categoría (sin mirar la rama). */
export function puedeJugarCategoria(clave, edadTemporada) {
  const { grupo, edad } = CATEGORIAS[clave];
  if (grupo === 'menores') return edadTemporada < edad;
  if (grupo === 'maxi') return edadTemporada + 1 >= edad;
  return true;
}

/**
 * Categoría propia de un jugador en un grupo: en Menores la más chica que puede jugar y en Maxi la más
 * grande (la primera del orden en los dos casos). null si no tiene ninguna.
 */
export function categoriaPropia(grupo, edadTemporada) {
  return categoriasDelGrupo(grupo).find((c) => puedeJugarCategoria(c, edadTemporada)) ?? null;
}

/** La categoría siguiente del grupo, a la que se pasa para jugar "una más fuerte" o al juntarse. */
export function categoriaSiguiente(clave) {
  const lista = categoriasDelGrupo(CATEGORIAS[clave].grupo);
  return lista[lista.indexOf(clave) + 1] ?? null;
}
