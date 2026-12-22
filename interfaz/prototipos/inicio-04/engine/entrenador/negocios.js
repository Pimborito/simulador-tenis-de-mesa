// Los negocios del entrenador (v0.27): vender material de tenis de mesa (los entrenadores compran con descuento y revenden
// a sus alumnos y al club) y organizar un TMT propio (inscripciones menos sede, pelotas y árbitros). Los dos complementan
// el sueldo, no lo reemplazan. Valores en data/economia.js (ENTRENADOR).

import { ENTRENADOR } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { nivelGeneral } from '../jugador.js';
import { materialDeLaSemana } from '../economia/costos.js';
import { precio } from '../economia/cuenta.js';

/** Lo que gana en una semana de reventa: el margen sobre el material de cada alumno y, si es principal, lo que vende al club (si el club es suyo, no se vende a sí mismo). */
export function ventasDeMaterial(cuenta, entrenador, alumnos, { propio = false } = {}) {
  const r = ENTRENADOR.reventa;
  const alumnosQueCompran = alumnos.filter((a) => a.edad >= 8);
  const alAlumnos = alumnosQueCompran.reduce((s, a) => s + materialDeLaSemana(cuenta, nivelGeneral(a), false) * r.margenSobreElMaterial, 0);
  return Math.round(alAlumnos + (entrenador.rol === 'principal' && !propio ? precio(cuenta, r.ventaAlClub) : 0));
}

const semanaAbsoluta = (mundo) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;

/** Los TMT que organizó en la ventana y si puede organizar uno hoy: { recientes, semanasParaElProximo (0 si ya puede) }. */
export function estadoDelTmt(partida) {
  const t = ENTRENADOR.tmtPropio;
  const hoy = semanaAbsoluta(partida.mundo);
  const recientes = (partida.entrenador.tmtPropios ?? []).filter((s) => hoy - s <= t.inscriptos.ventanaSemanas);
  const ultimo = recientes.length ? Math.max(...recientes) : null;
  return { recientes, semanasParaElProximo: ultimo === null ? 0 : Math.max(0, t.enfriamientoSemanas - (hoy - ultimo)) };
}

/** Cuántos se anotan en promedio en un TMT de hoy (sin el azar): lo que depende del prestigio, de los alumnos y de los que organizó hace poco. */
export function inscriptosEsperados(partida, alumnos) {
  const i = ENTRENADOR.tmtPropio.inscriptos;
  const media = i.base + partida.entrenador.prestigio * i.porPrestigio + alumnos.length * i.porAlumno - estadoDelTmt(partida).recientes.length * i.restaPorTorneoReciente;
  return Math.min(i.maximo, Math.max(i.minimo, media));
}

/**
 * Organizar un TMT propio (solo el principal; hace falta dejar pasar unas semanas entre uno y otro, y si organiza seguido
 * se anotan menos). La inscripción depende del prestigio y de cuántos alumnos tiene.
 * @returns {{ ok: boolean, motivo?: string, inscriptos?: number, ingreso?: number, gasto?: number }}
 */
export function organizarTmt(partida, alumnos) {
  const { mundo, entrenador, azar, economia: cuenta } = partida;
  const t = ENTRENADOR.tmtPropio;
  if (entrenador.rol !== 'principal') return { ok: false, motivo: 'Solo el entrenador principal organiza un TMT' };
  const hoy = semanaAbsoluta(mundo);
  const { recientes, semanasParaElProximo } = estadoDelTmt(partida);
  if (semanasParaElProximo > 0) return { ok: false, motivo: 'Organizó uno hace poco' };
  const i = t.inscriptos;
  const inscriptos = Math.round(Math.min(i.maximo, Math.max(i.minimo, inscriptosEsperados(partida, alumnos) + azar.normal(0, i.desvio))));
  entrenador.tmtPropios = [...recientes, hoy];
  entrenador.prestigio += t.prestigio;
  return {
    ok: true, inscriptos,
    ingreso: precio(cuenta, inscriptos * t.cuotaDeInscripcion),
    gasto: precio(cuenta, t.costoFijo + inscriptos * t.costoPorInscripto),
  };
}
