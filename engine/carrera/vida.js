// La vida alrededor del jugador del usuario (v0.25): la ocupación (escuela, facultad, trabajo o dedicarse de lleno)
// ocupa franjas fijas, y la plantilla que arma el usuario se ajusta a eso y a lo que se puede hacer: las sesiones del
// club las arma el profe, las clases particulares solo con un profe que aceptó y dar clases desde cierta edad.
// Valores en data/carrera.js y data/actividades.js.

import { OCUPACIONES, VIDA } from '../../data/carrera.js';
import { ACTIVIDADES, DIAS, FRANJAS } from '../../data/actividades.js';
import { TURNOS } from '../../data/turnos.js';

/** La ocupación que corresponde por edad si nadie eligió otra: escuela hasta VIDA.finEscuela. */
export function ocupacionInicial(edad) {
  return edad < VIDA.finEscuela ? 'escuela' : 'dedicacion';
}

/**
 * Si al cumplir años hay que elegir ocupación: al terminar la escuela (facultad, trabajo o dedicarse) y al terminar la
 * facultad (trabajo o dedicarse).
 * @returns {Array<string>|null} las opciones, o null si no hay nada que elegir
 */
export function opcionesDeOcupacion(jugador) {
  const actual = jugador.vida?.ocupacion;
  if (actual === 'escuela' && jugador.edad >= VIDA.finEscuela) return ['facultad', 'trabajo', 'dedicacion'];
  if (actual === 'facultad' && jugador.edad >= VIDA.finFacultad) return ['trabajo', 'dedicacion'];
  return null;
}

/**
 * Cambia la ocupación (escuela solo mientras tenga edad de escuela). Si viene de estudiar y no sigue, queda anotado en `dejoLosEstudios`: a algunas familias
 * les importa (ver parteDelAportePorEstudio en engine/economia/familia.js).
 */
export function elegirOcupacion(jugador, ocupacion, anio) {
  if (!OCUPACIONES[ocupacion]) throw new Error(`Ocupación desconocida: ${ocupacion}`);
  if (ocupacion === 'escuela' && jugador.edad >= VIDA.finEscuela) throw new Error('Ya terminó la escuela');
  const dejoLosEstudios = ocupacion !== 'facultad' && (jugador.vida?.dejoLosEstudios || ['escuela', 'facultad'].includes(jugador.vida?.ocupacion));
  jugador.vida = { ocupacion, desde: anio, ...(dejoLosEstudios ? { dejoLosEstudios } : {}) };
}

/** Si una franja la ocupa la ocupación. */
function esFranjaFija(ocupacion, dia, franja) {
  return (OCUPACIONES[ocupacion]?.franjas[franja] ?? []).includes(dia);
}

/**
 * La plantilla de la semana, ajustada: las franjas fijas de la ocupación van sí o sí (lo que había ahí se pierde); en
 * las sesiones del club se sacan los ejercicios (los elige el profe); las clases particulares solo con un profe que
 * aceptó (si no, la franja queda libre) y lo que pide una edad mínima, solo con esa edad. Con los `turnos` de su club (v0.75), una sesión
 * del club fuera de turno pasa a entrenar por cuenta propia.
 * @param {Set<string>} profesDeClases ids de los profes que aceptaron darle clases ('propio' para el de su club)
 * @param {Array<{ dia, franja }>|null} turnos los turnos del club del usuario, o null si no hay restricción
 * @returns {{ plantilla, ajustes: Array<{ dia, franja, motivo }> }}
 */
export function ajustarPlantilla(jugador, plantilla, profesDeClases, turnos = null) {
  const ocupacion = jugador.vida?.ocupacion ?? ocupacionInicial(jugador.edad);
  const ajustes = [];
  const resultado = {};
  for (const dia of DIAS) {
    resultado[dia] = {};
    for (const franja of FRANJAS) {
      let actividad = plantilla?.[dia]?.[franja] ?? { tipo: 'libre' };
      const ajustar = (nueva, motivo) => { actividad = nueva; ajustes.push({ dia, franja, motivo }); };
      if (esFranjaFija(ocupacion, dia, franja)) {
        if (actividad.tipo !== ocupacion) ajustar({ tipo: ocupacion }, `franja de ${OCUPACIONES[ocupacion].nombre.toLowerCase()}`);
      } else if (['escuela', 'facultad', 'trabajo'].includes(actividad.tipo)) {
        ajustar({ tipo: 'libre' }, 'no es su ocupación');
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
