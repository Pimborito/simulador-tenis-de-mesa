// El nivel de vida del entrenador (v0.100.0; números en data/nivelDeVida.js): el estrés que le deja cada semana y las vacaciones. Su casa y su auto, que pueden venir de
// cuando jugaba, están en engine/economia/bienes.js.
// El estrés es `usuario.estado.estres`, el mismo que trae de jugador y que mueven los eventos de vida. Con el estrés alto tiene una acción menos.
//
// `entrenador.vida` (opcional): { vacaciones: el último año en que se tomó, semana: la cuenta del estrés de la última semana }.

import { ESTRES_DEL_ENTRENADOR as E, VACACIONES } from '../../data/nivelDeVida.js';
import { AUTO, VIVIENDAS } from '../../data/bienes.js';
import { ENTRENADOR } from '../../data/economia.js';
import { precio } from '../economia/cuenta.js';
import { tieneAuto, viviendaDe } from '../economia/bienes.js';
import { interpolar, limitar } from '../util.js';

const vidaDe = (entrenador) => (entrenador.vida ??= {});

// ---------------------------------------------------------------------------------------------------
// El estrés

export const estaPasadoDeEstres = (usuario) => usuario.estado.estres >= E.alto;

/** Si ya está cargado y le conviene dejar un rato libre, antes de pasarse. */
export const convieneAflojar = (usuario) => usuario.estado.estres >= E.aflojarDesde;

/** Las acciones que pierde esta semana por el estrés. */
export const accionesQueSacaElEstres = (usuario) => (estaPasadoDeEstres(usuario) ? E.accionesDeMenos : 0);

/**
 * El estrés de la semana que terminó: lo que sumó y lo que bajó cada cosa.
 * @param {{ usadas: number, libre: number, torneos: number, clubEnApuros: boolean, vacaciones: boolean }} semana
 * @returns {Array} frenos: `estresAlto` cuando pasa el límite
 */
export function cerrarSemanaDeEstres({ usuario, entrenador, economia }, { usadas, libre, torneos, clubEnApuros, vacaciones }) {
  const antes = usuario.estado.estres;
  const causas = {
    tiempo: vacaciones ? 0 : interpolar(E.porTiempoGastado, usadas / libre),
    torneos: Math.min(E.maximoPorTorneos, torneos * E.porTorneo) * (tieneAuto(usuario) ? AUTO.estresDeLosTorneos : 1),
    enRojo: economia.saldo < 0 ? E.enRojo : 0,
    clubEnApuros: clubEnApuros ? E.clubEnApuros : 0,
    vivienda: VIVIENDAS[viviendaDe(usuario)].estres,
    vacaciones: vacaciones ? VACACIONES.estres : 0,
    vuelta: (E.deBase - antes) * E.vuelta,
  };
  usuario.estado.estres = limitar(antes + Object.values(causas).reduce((a, b) => a + b, 0));
  vidaDe(entrenador).semana = { antes, despues: usuario.estado.estres, causas };
  return antes < E.alto && estaPasadoDeEstres(usuario) ? [{ tipo: 'estresAlto', accionesDeMenos: E.accionesDeMenos }] : [];
}

// ---------------------------------------------------------------------------------------------------
// La plata

/** Lo que cuesta un viaje a una competencia o a ver a un chico (con auto, la mitad). */
export const costoDeUnViaje = ({ economia, usuario }) => precio(economia, ENTRENADOR.viajeDeScouting) * (tieneAuto(usuario) ? AUTO.viajes : 1);

// ---------------------------------------------------------------------------------------------------
// Las vacaciones

export const costoDeLasVacaciones = ({ economia }) => precio(economia, VACACIONES.precio);

/** Por qué no se puede ir esta semana, sin mirar la plata (null si puede). */
export const motivoDeNoVacaciones = ({ entrenador, mundo }) => (entrenador.vida?.vacaciones === mundo.anio ? 'Ya te tomaste las vacaciones de este año' : null);

export function tomarseVacaciones({ entrenador, mundo }) {
  vidaDe(entrenador).vacaciones = mundo.anio;
}
