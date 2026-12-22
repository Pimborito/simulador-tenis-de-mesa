// "Torneos de la semana" (v0.48): lo que juegan los alumnos esta semana, si el entrenador va a cada competencia y lo que viene.

import { TORNEOS } from '../../data/interfaz.js';
import { competenciasDeLaSemana, proximasCompetencias } from './competencias.js';

export function vistaDeTorneos(partida, decisiones = {}) {
  const competencias = competenciasDeLaSemana(partida, decisiones);
  return {
    semana: partida.mundo.semana, competencias, vas: competencias.filter((c) => c.vas).length,
    masAdelante: proximasCompetencias(partida.mundo, TORNEOS.proximas),
  };
}
