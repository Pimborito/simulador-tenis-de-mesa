// La plata de la semana del entrenador (v0.27): el sueldo según el rol y el prestigio, la reventa de material y el TMT
// propio, la vida (cuando se independizó), lo que se gastó en los alumnos (psicólogo, viajes a ver chicos), los cursos y
// las capacitaciones. Después se cierra la cuenta (préstamos, deuda; el entrenador no quiebra).

import { ENTRENADOR, PRECIOS } from '../../data/economia.js';
import { ROLES } from '../../data/entrenador.js';
import { asentar, precio } from './cuenta.js';
import { aporteSemanal, gastoDeVida } from './familia.js';
import { costoDelModulo } from './costos.js';
import { cerrarLaCuenta } from './cierre.js';

/** El sueldo de una semana en un rol, con el prestigio. */
export function sueldoSemanal(cuenta, rol, prestigio) {
  if (!rol) return 0;
  return precio(cuenta, ENTRENADOR.sueldoSemanalBase * ROLES[rol].sueldo * (1 + prestigio * ENTRENADOR.sueldoPorPuntoDePrestigio));
}

/**
 * Asienta la semana del entrenador y cierra la cuenta.
 * @param {object} hecho { acciones (de la semana del entrenador: psicologo, scouting, reventa, tmt), curso ({ tipo, nivel }
 *   o null), ventas (monto de la reventa), anioAntes }
 * @returns {Array} frenos de la economía
 */
export function liquidarSemana(partida, { acciones, curso, ventas, anioAntes }) {
  const { economia: cuenta, entrenador, usuario } = partida;
  cuenta.semana = { ingresos: {}, gastos: {} };
  asentar(cuenta, 'ingreso', 'aporteFamiliar', aporteSemanal(cuenta, usuario.edad));
  asentar(cuenta, 'ingreso', 'sueldo', sueldoSemanal(cuenta, entrenador.rol, entrenador.prestigio));
  asentar(cuenta, 'ingreso', 'reventa', ventas);
  asentar(cuenta, 'gasto', 'vida', gastoDeVida(cuenta, usuario.edad));
  if (acciones.tmt?.ok) {
    asentar(cuenta, 'ingreso', 'tmtPropio', acciones.tmt.ingreso);
    asentar(cuenta, 'gasto', 'tmtPropio', acciones.tmt.gasto);
  }
  asentar(cuenta, 'gasto', 'psicologoDeAlumnos', acciones.psicologo * precio(cuenta, ENTRENADOR.psicologoDeAlumno));
  asentar(cuenta, 'gasto', 'viajesDeScouting', acciones.scouting.length * precio(cuenta, ENTRENADOR.viajeDeScouting));
  if (curso) asentar(cuenta, 'gasto', 'cursos', curso.tipo === 'capacitacion' ? precio(cuenta, PRECIOS.capacitacion) : costoDelModulo(cuenta, curso.nivel));
  return cerrarLaCuenta(partida, anioAntes, { puedeQuebrar: false });
}
