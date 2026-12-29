// La plata de la semana del entrenador (v0.27): el sueldo según el rol y el prestigio (y, desde la v0.34, el de la federación si dirige una categoría de la Selección), la reventa de material y el TMT
// propio, la vida (cuando se independizó), lo que se gastó en los alumnos (psicólogo, viajes a ver chicos), los cursos y
// las capacitaciones, y desde la v0.41 sus redes (sponsors, community manager). Después se cierra la cuenta (préstamos, deuda; desde v0.31 el entrenador también quiebra y la vida termina).

import { costoDeUnViaje, costoDeLasVacaciones } from '../entrenador/nivelDeVida.js';
import { pagarASuEquipo } from '../entrenador/equipoPropio.js';
import { semanaDeLaEscuelita } from '../entrenador/escuelita.js';
import { ENTRENADOR, PRECIOS } from '../../data/economia.js';
import { ROLES } from '../../data/entrenador.js';
import { asentar, precio } from './cuenta.js';
import { aporteSemanal } from './familia.js';
import { gastosDeSuVida, venderParaPagar } from './bienes.js';
import { costoDelModulo } from './costos.js';
import { cerrarLaCuenta } from './cierre.js';
import { liquidarClub } from '../club/caja.js';
import { avisarSiConvieneOtraMesa } from '../club/otraMesa.js';
import { salirDelClub } from '../club/fundar.js';
import { sueldoDeSeleccion } from '../entrenador/seleccionTecnica.js';
import { cerrarSemanaDeRedes } from '../redes/redes.js';

/** El sueldo de una semana en un rol, con el prestigio. */
export function sueldoSemanal(cuenta, rol, prestigio) {
  if (!rol) return 0;
  return precio(cuenta, ENTRENADOR.sueldoSemanalBase * ROLES[rol].sueldo * (1 + prestigio * ENTRENADOR.sueldoPorPuntoDePrestigio));
}

/**
 * Asienta la semana del entrenador y cierra la cuenta.
 * @param {object} hecho { acciones (de la semana del entrenador: psicologo, scouting, reventa, tmt), curso ({ tipo, nivel }
 *   o null; publicadas: las que hizo en sus redes), ventas (monto de la reventa), titulos (los de sus alumnos esta semana), anioAntes }
 * @returns {Array} frenos de la economía
 */
export function liquidarSemana(partida, { acciones, curso, ventas, titulos = [], anioAntes }) {
  const { economia: cuenta, entrenador, usuario } = partida;
  cuenta.semana = { ingresos: {}, gastos: {} };
  asentar(cuenta, 'ingreso', 'aporteFamiliar', aporteSemanal(cuenta, usuario.edad));
  const sueldo = sueldoSemanal(cuenta, entrenador.rol, entrenador.prestigio);
  let clubFrenos = [];
  if (partida.club) {
    // Con club propio, la reventa y el TMT son del club, que le paga el sueldo hasta donde alcanza; lo que retira entra a su cuenta.
    const { frenos, retiro, sueldoPagado } = liquidarClub(partida, { ventas, tmt: acciones.tmt, sueldo, retirar: acciones.club?.retirar, anioAntes });
    asentar(cuenta, 'ingreso', 'sueldo', sueldoPagado);
    asentar(cuenta, 'ingreso', 'retiroDelClub', retiro);
    clubFrenos = [...frenos, ...avisarSiConvieneOtraMesa(partida)];
  } else {
    asentar(cuenta, 'ingreso', 'sueldo', sueldo);
    asentar(cuenta, 'ingreso', 'reventa', ventas);
    if (acciones.tmt?.ok) {
      asentar(cuenta, 'ingreso', 'tmtPropio', acciones.tmt.ingreso);
      asentar(cuenta, 'gasto', 'tmtPropio', acciones.tmt.gasto);
    }
  }
  asentar(cuenta, 'ingreso', 'trabajo', precio(cuenta, acciones.ganadoConSuTitulo ?? 0));
  asentar(cuenta, 'ingreso', 'sueldoSeleccion', sueldoDeSeleccion(cuenta, entrenador));
  const deSuVida = gastosDeSuVida(partida);
  asentar(cuenta, 'gasto', 'vida', deSuVida.vida);
  asentar(cuenta, 'gasto', 'gastosDeLaCasa', deSuVida.vivienda);
  asentar(cuenta, 'gasto', 'gastosDelAuto', deSuVida.auto);
  if (acciones.vacaciones) asentar(cuenta, 'gasto', 'vacaciones', costoDeLasVacaciones(partida));
  asentar(cuenta, 'gasto', 'pasantia', acciones.pasantia ?? 0);
  asentar(cuenta, 'gasto', 'psicologoDeAlumnos', acciones.psicologo * precio(cuenta, ENTRENADOR.psicologoDeAlumno));
  asentar(cuenta, 'gasto', 'kinesiologiaDeAlumnos', acciones.kinesiologia * precio(cuenta, ENTRENADOR.kinesiologiaDeAlumno));
  asentar(cuenta, 'gasto', 'viajesDeScouting', (acciones.scouting.length + (acciones.seleccion?.mirados.length ?? 0)) * costoDeUnViaje(partida));
  asentar(cuenta, 'gasto', 'viajesDeCompetencia', acciones.presencia?.gasto ?? 0);
  asentar(cuenta, 'gasto', 'giras', acciones.becas?.giras ?? 0);
  asentar(cuenta, 'gasto', 'becas', acciones.becas?.beca ?? 0);
  if (curso) asentar(cuenta, 'gasto', 'cursos', curso.tipo === 'capacitacion' ? precio(cuenta, PRECIOS.capacitacion) : costoDelModulo(cuenta, curso.nivel, entrenador.formacion));
  const { sueldos, frenos: delEquipo } = pagarASuEquipo(partida); // después de lo de la semana: en rojo se van
  asentar(cuenta, 'gasto', 'equipoPropio', sueldos);
  const deLaEscuelita = semanaDeLaEscuelita(partida, { finDeAnio: partida.mundo.anio !== anioAntes }); // en rojo, no hay clases
  asentar(cuenta, 'gasto', 'escuelita', deLaEscuelita.gasto);
  const deRedes = cerrarSemanaDeRedes(partida, { publicadas: acciones.publicadas ?? 0, titulos });
  if (clubFrenos.some((f) => f.tipo === 'vendedorSeQuedaConElClub')) salirDelClub(partida, 'devolver');
  const vendidos = venderParaPagar(partida);
  return [...clubFrenos, ...delEquipo, ...deLaEscuelita.frenos, ...vendidos, ...cerrarLaCuenta(partida, anioAntes, { puedeQuebrar: true }), ...deRedes];
}
