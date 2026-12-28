// Las competencias de los alumnos (v0.48): lo que comparten el inicio, "Torneos" y "A dónde vas". Lee el calendario y el motor
// de presencia y devuelve datos simples; no cambia nada de la partida.

import { PRESENCIA } from '../../data/entrenador.js';
import { EVENTOS_CALENDARIO, TIPOS_EVENTO } from '../../data/calendario.js';
import { claveDeEvento, opcionesDePresencia, alumnosQuePuedenJugar, costoDeViaje } from '../../engine/entrenador/presencia.js';
import { eventosDeLaSemana } from '../../engine/mundo.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { diaDelEvento } from './comun.js';

const DIAS = /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo|Del )/;

// El detalle del calendario puede ser largo ("Del 8 al 10 de mayo (la sede se sortea...)"): se deja el primer tramo, y si
// es un día o unas fechas se omite porque el día ya va aparte.
const detalleCorto = (detalle) => {
  const tramo = detalle.replace(/\s*\(.*$/, '').split(',')[0].trim();
  return DIAS.test(tramo) ? '' : tramo;
};

/**
 * Las competencias de la semana a las que van sus alumnos, con lo que lo decidido esta semana dice (`decisiones.presencia`: las
 * claves de los eventos a los que va).
 * @returns {Array<{ clave, tipo, nombre, texto, dia, cuando, importante, vas, puedenJugar: number|null, quienes: Array<string>|null, viajes: number,
 *   costoViaje: number, afiliada: string|null, provincia: string|null }>}
 */
export function competenciasDeLaSemana(partida, decisiones = {}) {
  const { mundo, entrenador } = partida;
  const eventos = new Map(eventosDeLaSemana(mundo).map((e) => [claveDeEvento(e), e]));
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const elegidas = new Set(decisiones.presencia ?? []);
  return opcionesDePresencia(mundo).map((o) => {
    const dia = diaDelEvento(eventos.get(o.clave));
    const corto = detalleCorto(o.detalle);
    const pueden = alumnosQuePuedenJugar(mundo, alumnos, o);
    return {
      clave: o.clave, tipo: o.tipo, nombre: o.nombre, texto: corto ? `${o.nombre} · ${corto}` : o.nombre, dia,
      cuando: eventos.get(o.clave).entreSemana ? `${dia} a la noche` : dia,
      importante: o.importante, vas: elegidas.has(o.clave), puedenJugar: pueden?.length ?? null, quienes: pueden?.map((a) => a.id) ?? null,
      viajes: o.viajes, costoViaje: costoDeViaje(partida, o), afiliada: o.afiliada, provincia: o.provincia,
    };
  });
}

/** Las próximas competencias (de las semanas que vienen, una por tipo de evento): { nombre, semana }. */
export function proximasCompetencias(mundo, cuantas) {
  const faltan = (e) => (e.semana - mundo.semana + 52) % 52;
  const vistos = new Set();
  return EVENTOS_CALENDARIO
    .filter((e) => PRESENCIA.conPartidos.includes(e.tipo) && TIPOS_EVENTO[e.tipo]?.implementado && faltan(e) > 0)
    .sort((a, b) => faltan(a) - faltan(b))
    .filter((e) => !vistos.has(e.tipo) && vistos.add(e.tipo))
    .slice(0, cuantas)
    .map((e) => ({ nombre: TIPOS_EVENTO[e.tipo].nombre, semana: e.semana }));
}
