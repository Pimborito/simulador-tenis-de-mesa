// Lo que se marca en la hoja para seguir lo que dijo el profe, en la decisión que hay que tomar.

import { PLANES_TACTICOS } from '../../../data/golpes.js';
import { columnaDe } from './cuaderno/golpes.js';

const clave = (cosa) => cosa?.clave ?? null;
/** Lo que queda marcado con lo que dijo antes de salir (`consejoDelProfe` de la decisión del plan). */
export const marcaDelPlan = (consejo) => consejo && { plan: clave(consejo.plan), saque: clave(consejo.saque), tercera: clave(consejo.tercera) };
/** Lo que queda marcado entre sets: con qué recibir el saque que más repite el rival. */
export const marcaDelSet = (consejo, antes) => ({ ...antes, saqueDelRival: consejo.saque, recepcion: clave(consejo.recepcion) });

/**
 * @param {object|null} marca `{ plan?, saque?, tercera?, saqueDelRival?, recepcion? }`
 * @returns {{ golpes: string[], zona: string|null }}
 */
export function loQueMarca(marca, { tipo: fase, elecciones, situacion }) {
  if (!marca) return { golpes: [], zona: null };
  const { plan, saque, tercera, saqueDelRival, recepcion } = marca; const zona = PLANES_TACTICOS[plan]?.zonaObjetivo ?? null;
  if (fase === 'saque') return { golpes: saque ? [saque] : [], zona };
  if (fase === 'recepcion') return { golpes: recepcion && situacion.puntoEnCurso.at(-1)?.golpe === saqueDelRival ? [recepcion] : [], zona };
  if (fase === 'tercera' && tercera) return { golpes: [tercera], zona };
  const columna = { agresivo: 'atacar', seguro: 'aguantar' }[plan];
  return { golpes: columna ? elecciones.golpes.map((g) => g.clave).filter((c) => columnaDe(fase, c) === columna) : [], zona };
}
