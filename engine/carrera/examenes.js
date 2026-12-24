// Las semanas de exámenes (v0.116.0; valores en EXAMENES de data/carrera.js): la contra de la familia que pone el estudio primero. Funciones puras.

import { EXAMENES } from '../../data/carrera.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { tratoDeLaFamilia } from '../economia/familia.js';
import { vaALaEscuela, estudia } from './estudioYTrabajo.js';

const DE_LUNES_A_VIERNES = DIAS.filter((dia) => dia !== 'sabado' && dia !== 'domingo');

/** Si a esta persona su familia le pide que estudie para los exámenes. */
const tieneExamenes = (usuario) => Boolean(tratoDeLaFamilia(usuario).examenes) && usuario.edad >= EXAMENES.edadMinima && (vaALaEscuela(usuario) || estudia(usuario)) && !usuario.residencia;

/** Cuántas semanas faltan para los próximos exámenes (0: es esta), o null si no los tiene. */
export function semanasParaLosExamenes({ usuario, mundo }) {
  if (!tieneExamenes(usuario)) return null;
  return Math.min(...EXAMENES.semanas.map((s) => (s - mundo.semana + SEMANAS_POR_ANIO) % SEMANAS_POR_ANIO));
}

/**
 * Pone en la plantilla de una semana de exámenes las franjas de estudio que falten (la cambia).
 * @returns {Array<{ dia, franja, motivo }>} lo que cambió, como los ajustes de ajustarPlantilla
 */
export function ponerLosExamenes(partida, plantilla) {
  if (semanasParaLosExamenes(partida) !== 0) return [];
  const yaEstudia = DIAS.reduce((n, dia) => n + FRANJAS.filter((f) => plantilla[dia][f].tipo === 'estudiar').length, 0);
  const orden = (dia) => { const i = EXAMENES.cede.indexOf(plantilla[dia].tarde.tipo); return i < 0 ? EXAMENES.cede.length : i; };
  return DE_LUNES_A_VIERNES
    .filter((dia) => !['facultad', 'trabajo', 'estudiar'].includes(plantilla[dia].tarde.tipo))
    .sort((a, b) => orden(a) - orden(b))
    .slice(0, Math.max(0, EXAMENES.franjas - yaEstudia))
    .map((dia) => { plantilla[dia].tarde = { tipo: 'estudiar' }; return { dia, franja: 'tarde', motivo: 'semana de exámenes' }; });
}
