// Estado del momento: energía, ánimo, estrés, cansancio y ritmo.
// Actividades, hobbies y el cierre de cada semana lo modifican.

import { ACTIVIDADES, HOBBIES } from '../data/actividades.js';
import { limitar, aplicarCambios } from './util.js';

const ESTRES_BASE = 15;
const ANIMO_BASE = 60;

/** Aplica una actividad de franja (no incluye entrenamientos, que van por engine/progresion.js). */
export function aplicarActividad(jugador, actividadId) {
  const actividad = ACTIVIDADES[actividadId];
  if (!actividad) throw new Error(`Actividad desconocida: ${actividadId}`);
  aplicarCambios(jugador.estado, actividad.efectos);
}

/**
 * Aplica un hobby. El favorito rinde más; repetirlo mucho en la semana rinde cada vez menos.
 * @param {number} vecesEnSemana cuántas veces se hizo este hobby en la semana, contando esta
 * @param {string} franja 'manana' | 'tarde' | 'noche'
 */
export function aplicarHobby(jugador, hobbyId, { vecesEnSemana = 1, franja = 'tarde' } = {}) {
  const hobby = HOBBIES[hobbyId];
  if (!hobby) throw new Error(`Hobby desconocido: ${hobbyId}`);
  const favorito = jugador.hobbyFavorito === hobbyId ? 1.4 : 1;
  const repeticion = 1 / (1 + 0.35 * (vecesEnSemana - 1));
  aplicarCambios(jugador.estado, hobby.efectos, favorito * repeticion);

  if (hobby.nocheEnExceso && franja === 'noche' && vecesEnSemana > 3) aplicarCambios(jugador.estado, hobby.nocheEnExceso);
  if (hobby.excesoEstres && vecesEnSemana > 3) jugador.estado.estres = limitar(jugador.estado.estres + hobby.excesoEstres);
  if (hobbyId === 'series' && jugador.edad >= 12) {
    // Videos de tenis de mesa: algo de lectura táctica.
    const a = jugador.atributos;
    a.lecturaTactica = Math.min(jugador.techos.lecturaTactica, a.lecturaTactica + 0.03);
  }
}

/**
 * Cierre de la semana: recuperación base, el ánimo vuelve de a poco a lo normal y el estrés baja
 * solo un poco si no se lo trata. Lleva la cuenta de semanas con estrés alto (riesgo de quemarse).
 */
export function cierreSemanalEstado(jugador) {
  const e = jugador.estado;
  e.energia = limitar(e.energia + 18);
  e.cansancio = limitar(e.cansancio - 14);
  e.animo = limitar(e.animo + (ANIMO_BASE - e.animo) * 0.12);
  e.estres = limitar(e.estres + (ESTRES_BASE - e.estres) * 0.08);
  // Mucho cansancio sostenido también estresa.
  if (e.cansancio > 70) e.estres = limitar(e.estres + 3);
  e.ritmo = limitar(e.ritmo - 3);
  jugador.semanasEstresAlto = e.estres > 70 ? (jugador.semanasEstresAlto ?? 0) + 1 : 0;
}

/** Quemarse: con estrés alto muchas semanas seguidas, el jugador puede querer dejar. */
export function riesgoDeQuemarse(jugador) {
  const semanas = jugador.semanasEstresAlto ?? 0;
  return semanas < 6 ? 0 : Math.min(0.5, (semanas - 5) * 0.03);
}
