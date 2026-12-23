// El equipo propio del entrenador (v0.99.0): a quién puede contratar, qué hace cada uno, cuánto cobra y para cuánto le alcanza la plata. Solo lee; las reglas
// están en engine/entrenador/equipoPropio.js.

import { EQUIPO_PROPIO, PUESTOS_DEL_EQUIPO } from '../../data/equipoPropio.js';
import { sueldoDe, motivoDeNoContratar, tieneEnSuEquipo, quienesSonSuEquipo } from '../../engine/entrenador/equipoPropio.js';
import { accionesDeLaSemana, fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

export function vistaDelEquipoPropio(partida, decisiones = {}) {
  const { entrenador, economia } = partida;
  const sueldos = quienesSonSuEquipo(entrenador).reduce((s, puesto) => s + sueldoDe(economia, puesto), 0);
  return {
    disponible: entrenador.rol === 'principal', motivo: entrenador.rol === 'principal' ? null : 'El equipo propio es del entrenador principal',
    acciones: accionesDeLaSemana(partida, decisiones),
    sueldosPorSemana: monto(sueldos), semanasQueAlcanza: sueldos ? Math.max(0, Math.floor(economia.saldo / sueldos)) : null,
    gente: PUESTOS_DEL_EQUIPO.map((puesto) => {
      const contratado = tieneEnSuEquipo(entrenador, puesto);
      const motivo = contratado ? null : motivoDeNoContratar(partida, puesto);
      return {
        clave: puesto, nombre: EQUIPO_PROPIO[puesto].nombre, efecto: EQUIPO_PROPIO[puesto].efecto, sueldo: monto(sueldoDe(economia, puesto)),
        contratado, desde: contratado ? fechaDeLaSemana(entrenador.equipo[puesto].desde) : null, puedeContratarlo: !contratado && !motivo, motivo,
      };
    }),
  };
}
