// La pasantía afuera (v0.164.0; números en data/atributosDeEntrenador.js): varias semanas estudiando lejos, una vez por año y de su bolsillo.
// Sus alumnos quedan sin él y al volver pegó un salto en uno o dos atributos. `entrenador.pasantia = { temas, semanas }` mientras está
// afuera (semanas que le quedan) y `entrenador.ultimaPasantia`, el año en que se fue. No gasta azar.

import { ATRIBUTOS_DE_ENTRENADOR, PASANTIA } from '../../data/atributosDeEntrenador.js';
import { PRECIOS } from '../../data/economia.js';
import { precio } from '../economia/cuenta.js';
import { aprender } from './atributosDelEntrenador.js';

export const costoDeLaPasantia = (partida) => precio(partida.economia, PRECIOS.pasantia);

/** Los temas pedidos que existen, sin repetir y hasta el máximo. */
export const temasDeLaPasantia = (pedidos) => [...new Set([pedidos ?? []].flat())].filter((t) => ATRIBUTOS_DE_ENTRENADOR[t]).slice(0, PASANTIA.maximoDeTemas);

export function motivoDeNoPasantia({ entrenador, mundo }) {
  if (entrenador.pasantia) return 'Ya estás de pasantía';
  if (!entrenador.rol) return 'Primero tenés que estar en un club';
  if (entrenador.ultimaPasantia === mundo.anio) return 'Ya hiciste la pasantía de este año';
  return null;
}

export function empezarPasantia({ entrenador, mundo }, temas) {
  entrenador.pasantia = { temas, semanas: PASANTIA.semanas };
  entrenador.ultimaPasantia = mundo.anio;
}

/** Pasa una semana afuera. @returns {Array<string>|null} los temas, si esta fue la última */
export function cerrarSemanaDePasantia(entrenador) {
  const p = entrenador.pasantia;
  if (--p.semanas > 0) return null;
  for (const tema of p.temas) aprender(entrenador, tema, PASANTIA.veces[p.temas.length]);
  delete entrenador.pasantia;
  return p.temas;
}
