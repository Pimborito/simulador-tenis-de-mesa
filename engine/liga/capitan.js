// Capitán de cada equipo (IA): arma la formación de la serie según el sistema de la categoría.
// Pone a los más fuertes en los lugares que juegan 2 singles y para el dobles busca la pareja que mejor se
// combina (nivel, zurdo y diestro, entendimiento). No conoce cómo vive cada uno jugar en equipo (es oculto).
// En la etapa de entrenador, la formación la arma el usuario.

import { SISTEMAS } from '../../data/liga.js';
import { nivelGeneral } from '../jugador.js';
import { ventajaDePareja } from '../dobles.js';
import { PENALIDAD_LESION } from '../partido/habilidad.js';

/** Cómo ve el capitán a un jugador para la serie: su nivel, con el cansancio y la lesión. */
export function rendimientoEsperado(j) {
  return nivelGeneral(j) - j.estado.cansancio * 0.05 - (j.estado.lesion ? PENALIDAD_LESION : 0);
}

/** Valor de una pareja de dobles para el capitán. */
export function valorDePareja(a, b) {
  return (rendimientoEsperado(a) + rendimientoEsperado(b)) / 2 + ventajaDePareja(a, b);
}

/** Mejor pareja entre los disponibles. */
export function mejorPareja(disponibles) {
  let mejor = null;
  for (let i = 0; i < disponibles.length; i++) {
    for (let k = i + 1; k < disponibles.length; k++) {
      const valor = valorDePareja(disponibles[i], disponibles[k]);
      if (!mejor || valor > mejor.valor) mejor = { pareja: [disponibles[i], disponibles[k]], valor };
    }
  }
  return mejor?.pareja ?? null;
}

/**
 * Formación de la serie: { lugares: { A: jugador, … }, pareja: [j, j] | null }. En los dobles libres la
 * pareja se elige entre todos los presentes; en el Olímpico, B y C son la pareja.
 * @param {string} sistema clave de SISTEMAS
 * @param {Array} presentes jugadores del equipo que vinieron (al menos el mínimo de la lista)
 */
export function armarFormacion(sistema, presentes) {
  const def = SISTEMAS[sistema];
  const ordenados = [...presentes].sort((a, b) => rendimientoEsperado(b) - rendimientoEsperado(a));
  const lugares = {};
  if (def.pareja) {
    // Olímpico: A es el mejor; B y C, la mejor pareja entre los demás.
    lugares.A = ordenados[0];
    const [b, c] = mejorPareja(ordenados.slice(1));
    lugares.B = b;
    lugares.C = c;
    return { lugares, pareja: [b, c] };
  }
  def.singlistas.forEach((lugar, i) => { lugares[lugar] = ordenados[i]; });
  return { lugares, pareja: mejorPareja(ordenados) };
}
