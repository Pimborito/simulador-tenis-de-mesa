// La semana de un chico en el centro de alto rendimiento (v0.129.0; valores en data/altoRendimiento.js): entrena todas las tardes, con mejores sparrings y el entrenador del
// centro, y de a poco se le corre el techo. Los fijos van siempre y los de la clínica abierta (v0.130.0), que son de otros clubes, por turno. Lo usa avanzarSemanaMundo de
// engine/mundo.js; abrir el centro, el entrenador y quién entra están en altoRendimiento.js.
//   jugador.techoGanado (opcional): cuánto se le corrió el techo (0 a ALTO_RENDIMIENTO.techo.extra). Le queda para siempre y, si vuelve al centro, sigue desde ahí.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { semanaDelJugador } from '../cuidado.js';
import { simularSemana } from '../semana.js';

const TARDES = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];

export const semanaAbsoluta = ({ anio, semana }) => anio * SEMANAS_POR_ANIO + semana;

/** Hasta cuánto se le puede correr el techo a un chico con el entrenador que tiene el centro. */
export const topeDelCentro = (centro) => A.techo.extra * A.entrenadores[centro.entrenador.tipo].aprovecha;

/** Si ya ganó todo lo que el centro le puede dar con su entrenador de hoy. */
export const yaAprovechoTodo = (centro, jugador) => (jugador.techoGanado ?? 0) >= topeDelCentro(centro) - 1e-9;

/** A quiénes de la clínica les toca esta semana: los que hace más que no vienen, sin repetir antes de tiempo. @returns {Array} los anotados */
export function turnoDeLaClinica(mundo, centro) {
  const { porSemana, cadaCuantasSemanas } = A.clinica;
  const ahora = semanaAbsoluta(mundo);
  const puedeVenir = (a) => {
    const j = mundo.jugadores.find((x) => x.id === a.id);
    return j && !j.retirado && !j.residencia && !j.estado.lesion && (a.ultima === null || ahora - a.ultima >= cadaCuantasSemanas);
  };
  return centro.clinica.filter(puedeVenir).sort((a, b) => (a.ultima ?? 0) - (b.ultima ?? 0)).slice(0, porSemana);
}

/** Quiénes entrenan esta semana en el centro, y anota a los que vienen de la clínica. @returns {{ club: object, ids: Set<string> }|null} null si no hay centro o no está pago */
export function abrirLaSemanaDelCentro(mundo) {
  const club = mundo.clubes.find((c) => c.altoRendimiento);
  if (!club) return null;
  const centro = club.altoRendimiento;
  centro.vinieron = [];
  if (centro.sinPagar) return null;
  for (const a of turnoDeLaClinica(mundo, centro)) {
    a.ultima = semanaAbsoluta(mundo);
    a.veces += 1;
    centro.vinieron.push(a.id);
  }
  return { club, ids: new Set([...centro.alumnos.map((a) => a.id), ...centro.vinieron]) };
}

/** Su semana de siempre con lo del centro encima. No toca lo que ya tiene ocupado a la tarde, como una clase particular. */
function semanaEnElCentro(plantilla, edad) {
  const semana = Object.fromEntries(Object.entries(plantilla).map(([dia, franjas]) => [dia, { ...franjas }]));
  for (const dia of TARDES) if (['libre', 'club'].includes(semana[dia].tarde.tipo)) semana[dia].tarde = { tipo: 'club', intensidad: 'normal' };
  semana.sabado.manana = { tipo: 'fisico', ejercicios: ['fisicoVelocidad'] };
  if (edad >= A.entrenamiento.edadParaElVideo && semana.domingo.tarde.tipo === 'libre') semana.domingo.tarde = { tipo: 'analisisVideo' };
  return semana;
}

/** Le corre el techo lo de una semana, hasta donde llega el entrenador del centro. */
function subirElTecho(jugador, centro) {
  if (yaAprovechoTodo(centro, jugador)) return;
  const antes = jugador.techoGanado ?? 0;
  const tope = topeDelCentro(centro);
  jugador.techoGanado = Math.min(tope, antes + tope / A.techo.semanas);
  const factor = (1 + jugador.techoGanado) / (1 + antes);
  for (const clave of Object.keys(jugador.techos)) jugador.techos[clave] = Math.max(jugador.techos[clave], Math.min(100, jugador.techos[clave] * factor));
}

/**
 * Simula su semana en el centro: en el local del club que lo tiene (al de otro club el viaje lo cansa) y con el nivel de su entrenador como mínimo.
 * @returns {object} el resumen de simularSemana
 */
export function entrenarEnAltoRendimiento(jugador, club, { azar, profe, nivelSparring }) {
  const centro = club.altoRendimiento;
  const { nivel } = A.entrenadores[centro.entrenador.tipo];
  const resumen = simularSemana(jugador, semanaDelJugador(jugador, semanaEnElCentro(jugador.plantilla, jugador.edad)), {
    azar, club, profe: profe && { ...profe, nivel: Math.max(profe.nivel, nivel) }, nivelSparring: Math.max(nivelSparring ?? 0, A.entrenamiento.sparringMinimo),
  });
  if (resumen.sesionesDeClub) subirElTecho(jugador, centro);
  return resumen;
}
