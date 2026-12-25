// La semana de un alumno en el centro de alto rendimiento del club (v0.129.0; valores en data/altoRendimiento.js): entrena todas las tardes, con mejores sparrings y mejor cuerpo
// técnico, y de a poco se le corre el techo. Lo usa avanzarSemanaMundo de engine/mundo.js; abrir el centro y elegir quién entra está en altoRendimiento.js.
//   jugador.techoGanado (opcional): cuánto se le corrió el techo (0 a ALTO_RENDIMIENTO.techo.extra). Le queda para siempre y, si vuelve al centro, sigue desde ahí.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { semanaDelJugador } from '../cuidado.js';
import { simularSemana } from '../semana.js';

const TARDES = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];

/** Si esta semana entrena en el centro de su club: tiene un lugar y el centro está pago. */
export const entrenaEnAltoRendimiento = (club, jugador) => Boolean(club?.altoRendimiento && !club.altoRendimiento.sinPagar && club.altoRendimiento.alumnos.some((a) => a.id === jugador.id));

/** Su semana de siempre con lo del centro encima. No toca lo que ya tiene ocupado a la tarde, como una clase particular. */
function semanaEnElCentro(plantilla, edad) {
  const semana = Object.fromEntries(Object.entries(plantilla).map(([dia, franjas]) => [dia, { ...franjas }]));
  for (const dia of TARDES) if (['libre', 'club'].includes(semana[dia].tarde.tipo)) semana[dia].tarde = { tipo: 'club', intensidad: 'normal' };
  semana.sabado.manana = { tipo: 'fisico', ejercicios: ['fisicoVelocidad'] };
  if (edad >= A.entrenamiento.edadParaElVideo && semana.domingo.tarde.tipo === 'libre') semana.domingo.tarde = { tipo: 'analisisVideo' };
  return semana;
}

/** Le corre el techo lo de una semana, hasta el máximo. */
function subirElTecho(jugador) {
  const antes = jugador.techoGanado ?? 0;
  if (antes >= A.techo.extra) return;
  jugador.techoGanado = Math.min(A.techo.extra, antes + A.techo.extra / A.techo.semanas);
  const factor = (1 + jugador.techoGanado) / (1 + antes);
  for (const clave of Object.keys(jugador.techos)) jugador.techos[clave] = Math.max(jugador.techos[clave], Math.min(100, jugador.techos[clave] * factor));
}

/** Qué parte de lo que da el centro ya aprovechó, de 0 a 1. */
export const parteAprovechada = (jugador) => Math.min(1, (jugador.techoGanado ?? 0) / A.techo.extra);

/** Simula su semana en el centro. @returns {object} el resumen de simularSemana */
export function entrenarEnAltoRendimiento(jugador, { azar, club, profe, nivelSparring }) {
  const { sparringMinimo, profeMinimo } = A.entrenamiento;
  const resumen = simularSemana(jugador, semanaDelJugador(jugador, semanaEnElCentro(jugador.plantilla, jugador.edad)), {
    azar, club, profe: profe && { ...profe, nivel: Math.max(profe.nivel, profeMinimo) }, nivelSparring: Math.max(nivelSparring ?? 0, sparringMinimo),
  });
  if (resumen.sesionesDeClub) subirElTecho(jugador);
  return resumen;
}
