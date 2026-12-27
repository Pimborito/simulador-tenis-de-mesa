// Los chicos del lugar en un Regional Abierto (v0.147.0): cada provincia tiene más chicos que los de su padrón, que son los que viajan. Los del lugar juegan solo el Regional de su
// provincia y completan las categorías donde se anotan pocos, para que se jueguen como en la realidad (números en `delLugar` de la ficha, data/torneosAbiertos.js).
// No quedan en el mundo: se crean para el torneo y no suman al Ranking Nacional.

import { CATEGORIAS, edadDeTemporada } from '../../data/categorias.js';
import { crearJugadorDePadron } from './padrones.js';

/** Cada categoría que se completa, con las edades de temporada de quienes la tienen como propia. */
function categoriasQueSeCompletan({ edadMinima, damasMayores }) {
  const menores = Object.keys(CATEGORIAS).filter((base) => CATEGORIAS[base].grupo === 'menores');
  const deMenores = menores.flatMap((base, i) => ['m', 'f'].map((sexo) => ({ base, sexo, edades: [i ? CATEGORIAS[menores[i - 1]].edad : edadMinima, CATEGORIAS[base].edad - 1] })));
  return [...deMenores, { base: 'tc', sexo: 'f', edades: damasMayores }];
}

/**
 * Los que faltan en cada categoría.
 * @param {object} op `reglas`: `delLugar` de la ficha; `sede`: la afiliada; `inscriptos`: (base, sexo) => cuántos hay
 * @returns {Array<{ base: string, sexo: string, jugadores: Array }>}
 */
export function losDelLugar({ reglas, sede, semana, azar, inscriptos }) {
  const cumplidos = 1 - edadDeTemporada(1, semana); // en la primera mitad del año ya cumplieron uno más que el de la temporada
  return categoriasQueSeCompletan(reglas).map(({ base, sexo, edades: [minima, maxima] }) => {
    const faltan = Math.max(0, azar.entero(...reglas.porCategoria) - inscriptos(base, sexo));
    const crear = () => crearJugadorDePadron(azar, sede, azar.entero(minima, maxima) + cumplidos, { sexo, masTecho: reglas.masTecho });
    return { base, sexo, jugadores: Array.from({ length: faltan }, crear) };
  });
}
