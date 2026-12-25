// La vida alrededor del jugador del usuario (v0.25): la escuela, la facultad y el trabajo ocupan franjas fijas (ver
// estudioYTrabajo.js), y la plantilla que arma el usuario se ajusta a eso y a lo que se puede hacer: las sesiones del
// club las arma el profe, las clases particulares solo con un profe que aceptó y dar clases desde cierta edad.
// Valores en data/carrera.js y data/actividades.js.

import { OCUPACIONES } from '../../data/estudioYTrabajo.js';
import { ACTIVIDADES, DIAS, FRANJAS } from '../../data/actividades.js';
import { TURNOS } from '../../data/turnos.js';
import { estaDeVacaciones, ocupacionDeLaSemana } from './escuela.js';

/**
 * La plantilla de la semana, ajustada: las franjas fijas de la escuela (menos en vacaciones), la facultad y el trabajo van sí o sí (lo que había ahí se pierde); en
 * las sesiones del club se sacan los ejercicios (los elige el profe); las clases particulares solo con un profe que
 * aceptó (si no, la franja queda libre) y lo que pide una edad mínima, solo con esa edad. Con los `turnos` de su club (v0.75), una sesión
 * del club fuera de turno pasa a entrenar por cuenta propia.
 * @param {{ usuario, mundo }} partida
 * @param {Set<string>} profesDeClases ids de los profes que aceptaron darle clases ('propio' para el de su club)
 * @param {Array<{ dia, franja }>|null} turnos los turnos del club del usuario, o null si no hay restricción
 * @returns {{ plantilla, ajustes: Array<{ dia, franja, motivo }> }}
 */
export function ajustarPlantilla(partida, plantilla, profesDeClases, turnos = null) {
  const { usuario: jugador } = partida;
  const ajustes = [];
  const resultado = {};
  for (const dia of DIAS) {
    resultado[dia] = {};
    for (const franja of FRANJAS) {
      let actividad = plantilla?.[dia]?.[franja] ?? { tipo: 'libre' };
      const ajustar = (nueva, motivo) => { actividad = nueva; ajustes.push({ dia, franja, motivo }); };
      const ocupacion = ocupacionDeLaSemana(partida, dia, franja);
      if (ocupacion) {
        if (actividad.tipo !== ocupacion) ajustar({ tipo: ocupacion }, `franja de ${OCUPACIONES[ocupacion].nombre.toLowerCase()}`);
      } else if (['escuela', 'facultad', 'trabajo'].includes(actividad.tipo)) {
        ajustar({ tipo: 'libre' }, actividad.tipo === 'escuela' && estaDeVacaciones(partida) ? 'vacaciones de la escuela' : 'no es su ocupación');
      } else if (!ACTIVIDADES[actividad.tipo] && actividad.tipo !== 'hobby') {
        throw new Error(`Actividad desconocida: ${actividad.tipo}`);
      } else if (jugador.edad < (ACTIVIDADES[actividad.tipo]?.edadMinima ?? 0)) {
        ajustar({ tipo: 'libre' }, `${ACTIVIDADES[actividad.tipo].nombre}: desde los ${ACTIVIDADES[actividad.tipo].edadMinima} años`);
      } else if (actividad.tipo === 'club' && turnos && !turnos.some((t) => t.dia === dia && t.franja === franja)) {
        ajustar({ tipo: 'porCuenta', intensidad: actividad.intensidad ?? 'normal', ejercicios: [...TURNOS.ejerciciosFueraDeTurno] }, 'fuera del turno del club');
      } else if (actividad.tipo === 'club' && actividad.ejercicios) {
        actividad = { tipo: 'club', intensidad: actividad.intensidad ?? 'normal' };
      } else if (actividad.tipo === 'clase' && !profesDeClases.has(actividad.profeId ?? 'propio')) {
        ajustar({ tipo: 'libre' }, 'ese profe no le da clases');
      }
      resultado[dia][franja] = actividad;
    }
  }
  return { plantilla: resultado, ajustes };
}
