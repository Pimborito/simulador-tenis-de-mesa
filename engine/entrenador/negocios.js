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
  const recientes = (entrenador.tmtPropios ?? []).filter((s) => hoy - s <= t.inscriptos.ventanaSemanas);
  if (recientes.some((s) => hoy - s < t.enfriamientoSemanas)) return { ok: false, motivo: 'Organizó uno hace poco' };
  const i = t.inscriptos;
  const media = i.base + entrenador.prestigio * i.porPrestigio + alumnos.length * i.porAlumno - recientes.length * i.restaPorTorneoReciente;
  const inscriptos = Math.round(Math.min(i.maximo, Math.max(i.minimo, media + azar.normal(0, i.desvio))));
  entrenador.tmtPropios = [...recientes, hoy];
  entrenador.prestigio += t.prestigio;
  return {
    ok: true, inscriptos,
    ingreso: precio(cuenta, inscriptos * t.cuotaDeInscripcion),
    gasto: precio(cuenta, t.costoFijo + inscriptos * t.costoPorInscripto),
  };
}
