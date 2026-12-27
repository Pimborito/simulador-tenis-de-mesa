// Una persona que juega bien, para medir cuánto rinde decidir (la usan aprieto.js, detalle-del-partido.js y repetir-no-domina.js).

import { RECEPCIONES_DETALLADAS, SAQUES_DETALLADOS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO, ZONAS } from '../../data/golpes.js';
import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';
import { efectividadDeGolpe, efectividadDeRecepcion } from '../../engine/partido/efectividad.js';
import { golpesPosibles } from '../../engine/partido/posibles.js';
import { descubiertoPorZona } from '../../engine/partido/posicion.js';

const CATALOGO = { recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };
const [FLOJA, DIFICIL] = [0.38, 0.55];

/**
 * Usa lo que muestra el partido: de los golpes que dicen "buena" (si no hay, de los "normal"), los que más arriesgan si la pelota es floja y los más seguros si es difícil (desde la v0.143.0
 * arriesgar apretado se paga), y casi siempre al lado más descubierto.
 * @returns {{ tipo: string, zona: string }}
 */
export function decideBien(fase, sit, azar) {
  const d = descubiertoPorZona(sit.posicionRival); const zona = () => (azar.chance(0.75) ? ZONAS.reduce((m, z) => (d[z] > d[m] ? z : m)) : azar.elegir(ZONAS));
  if (fase === 'saque') return { tipo: azar.elegir(Object.keys(SAQUES_DETALLADOS)), zona: zona() };
  const pelota = sit.pelotaQueLlega; const todos = Object.keys(golpesPosibles(fase, pelota, sit.posicion)); const { buena, mala } = PARTIDO_EN_VIVO.condicionDeUso;
  const de = (desde) => todos.filter((g) => (fase === 'recepcion' ? efectividadDeRecepcion : efectividadDeGolpe)(g, pelota) >= desde);
  const sirven = [de(buena), de(mala), todos].find((g) => g.length).sort((a, b) => CATALOGO[fase][a].riesgo - CATALOGO[fase][b].riesgo); const mitad = Math.ceil(sirven.length / 2);
  return { tipo: azar.elegir(pelota.calidad > DIFICIL ? sirven.slice(0, mitad) : pelota.calidad < FLOJA ? sirven.slice(-mitad) : sirven), zona: zona() };
}
