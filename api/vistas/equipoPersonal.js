// El equipo personal del jugador (v0.132.0): los tres que puede contratar, qué le da cada uno comparado con lo que ya tiene en su club, cuánto cobran y para cuánto le alcanza.
// Solo lee; las reglas están en engine/carrera/equipoPersonal.js.

import { EQUIPO_PERSONAL as E } from '../../data/equipoPersonal.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { motivoDeNoTenerEquipo, nivelDeSuEquipo, NIVELES_DEL_EQUIPO, sinSuEquipo, sueldoDelEquipo } from '../../engine/carrera/equipoPersonal.js';
import { fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });
const porCiento = (parte) => Math.round(parte * 1000) / 10;

export function vistaDelEquipoPersonal(partida) {
  const { usuario, economia } = partida;
  const actual = nivelDeSuEquipo(usuario);
  const sueldo = sueldoDelEquipo(economia, actual);
  const { profe, nivelSparring } = sinSuEquipo(partida);
  return {
    actual, nombre: actual && E.niveles[actual].nombre, desde: actual && fechaDeLaSemana(usuario.equipoPersonal.desde),
    sueldoPorSemana: monto(sueldo), semanasQueAlcanza: sueldo ? Math.max(0, Math.floor(economia.saldo / sueldo)) : null,
    sinEquipo: { entrenador: Math.round(profe?.nivel ?? 0), sparring: Math.round(nivelSparring ?? 0) },
    techoGanado: porCiento(usuario.techoGanado ?? 0),
    opciones: NIVELES_DEL_EQUIPO.map((clave) => {
      const e = E.niveles[clave];
      const motivo = clave === actual ? null : motivoDeNoTenerEquipo(partida, clave);
      return {
        clave, nombre: e.nombre, efecto: e.efecto, sueldo: monto(sueldoDelEquipo(economia, clave)), sueldoPorAnio: monto(sueldoDelEquipo(economia, clave) * SEMANAS_POR_ANIO),
        entrenador: e.entrenador, sparring: e.sparring, hastaCuantoElTecho: porCiento(e.techo), enPartido: e.enPartido, esElTuyo: clave === actual, puedeContratarlo: clave !== actual && !motivo, motivo,
      };
    }),
  };
}
