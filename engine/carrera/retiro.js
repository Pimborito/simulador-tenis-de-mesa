// Retiro del entrenador (v0.31): el final de la vida. Desde RETIRO.edadVoluntaria puede retirarse cuando quiera y a la
// RETIRO.edadObligatoria el juego se lo exige (freno `retiroDisponible` con `obligatorio`). Si tiene un club propio tiene que
// decidir qué pasa con él: venderlo, cerrarlo o traspasarlo a un alumno formado. Al retirarse se liquida la plata (el
// patrimonio es el saldo menos las deudas), se arma el legado de toda la vida con su puntaje y se guarda en `partida.vidas`;
// la partida queda en la etapa 'retirado' hasta que se renazca (engine/carrera/renacer.js). Los números están en data/retiro.js.

import { valorDeSusBienes } from '../entrenador/nivelDeVida.js';
import { RETIRO, TRASPASO } from '../../data/retiro.js';
import { deudaTotal } from '../economia/prestamos.js';
import { quitarDelClub } from '../entrenador/profeDelUsuario.js';
import { dejarSeleccion } from '../entrenador/seleccionTecnica.js';
import { salirDelClub } from '../club/fundar.js';
import { legadoDeLaVida } from './legado.js';
import { revisarMetas, revisarLogros } from '../metas.js';

/** Los alumnos formados a los que se les puede traspasar el club: activos y con la edad mínima. */
export function formadosParaTraspasar(partida) {
  const { mundo, entrenador } = partida;
  return entrenador.formados
    .map((id) => mundo.jugadores.find((j) => j.id === id))
    .filter((j) => j && !j.retirado && j.edad >= TRASPASO.edadMinimaDelAlumno);
}

/**
 * Si puede retirarse hoy y qué tiene que decidir.
 * @returns {{ puede: boolean, obligatorio: boolean, edad: number, club: Array<'vender'|'cerrar'|'traspasar'>, formados: Array }}
 */
export function estadoDelRetiro(partida) {
  const { usuario } = partida;
  const formados = partida.club ? formadosParaTraspasar(partida) : [];
  return {
    puede: partida.etapa === 'entrenador' && usuario.edad >= RETIRO.edadVoluntaria,
    obligatorio: partida.etapa === 'entrenador' && usuario.edad >= RETIRO.edadObligatoria,
    edad: usuario.edad,
    club: partida.club ? ['vender', 'cerrar', ...(formados.length ? ['traspasar'] : [])] : [],
    formados,
  };
}

/** Lo que tiene hoy (la plata, la casa y el auto) menos lo que debe, y su valor en pesos de 2026 (para comparar entre vidas). */
export function patrimonioDelUsuario(partida) {
  const { economia } = partida;
  const patrimonio = Math.round(economia.saldo + valorDeSusBienes(partida) - deudaTotal(economia));
  return { patrimonio, patrimonioReal: Math.round(patrimonio / economia.indice) };
}

/**
 * Se retira del todo: termina la vida.
 * @param {object} [op]
 * @param {'vender'|'cerrar'|'traspasar'} [op.club] qué hace con su club propio (obligatorio si tiene uno)
 * @param {string} [op.alumnoId] a quién se lo traspasa
 * @param {'quiebra'} [op.forzado] la plata lo obliga: no mira la edad y, con club propio, lo cierra
 * @returns {{ ok: boolean, motivo?: string, vida?: object }} la vida que quedó en partida.vidas
 */
export function retirarseDeEntrenador(partida, { club: comoClub = null, alumnoId = null, forzado = null } = {}) {
  if (partida.etapa !== 'entrenador') throw new Error('Solo se retira del todo quien está en la etapa entrenador');
  const { mundo, azar, entrenador, usuario } = partida;
  const estado = estadoDelRetiro(partida);
  const teniaClub = Boolean(partida.club);
  if (forzado) comoClub = comoClub ?? 'cerrar';
  else if (!estado.puede) return { ok: false, motivo: `Puede retirarse desde los ${RETIRO.edadVoluntaria} años` };
  if (partida.club) {
    if (!comoClub) return { ok: false, motivo: 'Tiene un club propio: hay que vender, cerrar o traspasar' };
    const salida = salirDelClub(partida, comoClub, { alumnoId });
    if (!salida.ok) return salida;
  }
  quitarDelClub(mundo, azar, entrenador);
  entrenador.rol = null;
  dejarSeleccion(partida, 'retiro');

  revisarMetas(partida, { edad: usuario.edad, quiebra: forzado === 'quiebra' ? 1 : 0 });
  const legado = legadoDeLaVida(partida);
  const vida = { ...legado, retiro: { anio: mundo.anio, edad: usuario.edad, obligatorio: estado.obligatorio, motivo: forzado ?? (estado.obligatorio ? 'obligatorio' : 'voluntario'), club: teniaClub ? comoClub : null, ...patrimonioDelUsuario(partida) } };
  partida.vidas.push(vida);
  revisarLogros(partida);
  partida.legado = legado;
  partida.etapa = 'retirado';
  partida.ofertasPendientes = { clubes: [], entrenador: [], seleccion: null };
  return { ok: true, vida };
}
