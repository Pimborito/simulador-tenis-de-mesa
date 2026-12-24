// Cursos de entrenador y capacitaciones (v0.26). Un módulo es un fin de semana del calendario (evento cursoEntrenadores,
// con "Nivel N, módulo M" en el detalle); cuatro módulos distintos completan el nivel, y cada nivel pide el anterior, una
// edad y horas de práctica. Los puede hacer el jugador (lo normal: el nivel 1) y el entrenador (los niveles 2 y 3, que
// abren la Selección y los torneos internacionales). La formación vive en `formacion` de quien la hace:
//   { nivel: 0 a 3, modulos: { 1: [1, 3], ... } (módulos hechos del nivel que cursa), capacitaciones: n,
//     titulos: [carreras en que se recibió] (v0.117.0; ver engine/carrera/estudioYTrabajo.js) }
// Valores en data/entrenador.js.

import { CURSOS } from '../../data/entrenador.js';
import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';

/** La formación de alguien que todavía no hizo nada. */
export function crearFormacion() {
  return { nivel: 0, modulos: {}, capacitaciones: 0, titulos: [] };
}

/** Nivel y módulo de un evento del calendario (null si no es un módulo). */
export function moduloDelEvento(evento) {
  if (evento.tipo !== 'cursoEntrenadores') return null;
  const m = /Nivel (\d), módulo (\d)/.exec(evento.detalle ?? '');
  return m ? { nivel: Number(m[1]), modulo: Number(m[2]) } : null;
}

/** El nivel que está cursando: el siguiente al que tiene (null si ya hizo los tres). */
export function nivelQueCursa(formacion) {
  return formacion.nivel < Object.keys(CURSOS.niveles).length ? formacion.nivel + 1 : null;
}

/**
 * Si se puede anotar al módulo de esta semana: es del nivel que cursa, todavía no lo hizo y cumple la edad y la
 * práctica del nivel.
 * @param {{ edad, practica }} quien practica: franjas de práctica (clases dadas o semanas de entrenador)
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function puedeAnotarseAlModulo(formacion, evento, { edad, practica }) {
  const modulo = moduloDelEvento(evento);
  if (!modulo) return { ok: false, motivo: 'No es un módulo del curso' };
  const nivel = nivelQueCursa(formacion);
  if (!nivel) return { ok: false, motivo: 'Ya hizo los tres niveles' };
  if (modulo.nivel !== nivel) return { ok: false, motivo: `Está cursando el nivel ${nivel}` };
  const datos = CURSOS.niveles[nivel];
  if (edad < datos.edadMinima) return { ok: false, motivo: `El nivel ${nivel} pide ${datos.edadMinima} años` };
  if (practica < datos.practicaMinima) return { ok: false, motivo: `El nivel ${nivel} pide ${datos.practicaMinima} franjas de práctica` };
  if ((formacion.modulos[nivel] ?? []).includes(modulo.modulo)) return { ok: false, motivo: 'Ya hizo ese módulo' };
  return { ok: true };
}

/**
 * Anota un módulo hecho. Si completa el nivel, lo suma y devuelve el nivel nuevo.
 * @returns {{ nivel: number, completoNivel: boolean }}
 */
export function registrarModulo(formacion, evento) {
  const { nivel, modulo } = moduloDelEvento(evento);
  formacion.modulos[nivel] = [...(formacion.modulos[nivel] ?? []), modulo];
  const completo = formacion.modulos[nivel].length >= CURSOS.modulosPorNivel;
  if (completo) {
    formacion.nivel = nivel;
    delete formacion.modulos[nivel];
  }
  return { nivel, completoNivel: completo };
}

/** Lo que habilita la formación: los alcances de su nivel (ver CURSOS.alcances). */
export function puedeSerTecnicoDe(formacion, alcance) {
  return Object.entries(CURSOS.alcances).some(([nivel, lista]) => formacion.nivel >= Number(nivel) && lista.includes(alcance));
}

/** Lo que suman los niveles hechos y los títulos: lectura táctica, nivel como profe y cuánto cumplen los alumnos el plan. */
export function aporteDeLaFormacion(formacion) {
  const total = { lecturaTactica: 0, nivelDeProfe: 0, cumplePlan: 0 };
  for (let n = 1; n <= formacion.nivel; n++) for (const k of Object.keys(total)) total[k] += CURSOS.porNivel[n][k];
  total.nivelDeProfe += efectoDelTitulo(formacion, 'nivelDeProfe', 0);
  total.lecturaTactica += formacion.capacitaciones * CURSOS.capacitacion.lecturaTactica;
  return total;
}
