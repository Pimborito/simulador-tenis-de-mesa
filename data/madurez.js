// Techo por madurez (decisión del 10/12/2026): a cada edad solo se puede llegar a una parte del techo
// de cada atributo. A los 14 o 15 años todavía falta mucho desarrollo físico y más todavía de madurez
// mental (dato del usuario), así que se sigue mejorando hasta pasados los 20.
//
// Precocidad (atributo oculto de cada jugador, de 0 a 1): adelanta la madurez. Un prodigio madura la
// técnica y la táctica como alguien 4 años mayor, pero el cuerpo casi no se apura: hay sub-15 jugando
// en División de Honor con calidad de bola y táctica, compensando la falta de físico (dato del usuario).

import { ATRIBUTOS } from './atributos.js';
import { interpolar } from '../engine/util.js';

// Parte del techo alcanzable según la edad: [edad, parte]. Antes de la primera edad vale la primera
// parte; después de la última, el techo completo.
export const CURVAS_MADUREZ = {
  tecnica: [[8, 0.45], [12, 0.75], [16, 0.9], [20, 1]],
  tactica: [[8, 0.35], [12, 0.6], [16, 0.8], [22, 1]],
  mental: [[8, 0.3], [12, 0.5], [18, 0.8], [26, 1]],
  fisica: [[8, 0.35], [12, 0.6], [16, 0.82], [21, 1]],
};

// Años que adelanta la madurez un jugador con precocidad 1.
export const ADELANTO_POR_PRECOCIDAD = { tecnica: 4, tactica: 4, mental: 2, fisica: 1 };

// Los precoces además aprenden más rápido lo que maduran antes: la mejora se multiplica por
// 1 + precocidad × aceleración.
export const ACELERACION_POR_PRECOCIDAD = { tecnica: 0.6, tactica: 0.6, mental: 0.2, fisica: 0 };

// Precocidad: la mayoría baja; unos pocos prodigios (más chance cuanto más talento) y, muy de vez en
// cuando, un fenómeno (precocidad mayor que 1: técnica y táctica hasta 6 años adelantadas y 90 % más
// rápidas). El fenómeno viene siempre con talento alto y techo de nivel internacional: es el chico que
// a los 14 juega como un Honor medio/alto (caso real que contó el usuario: top 10 mundial de menores).
// Su techo puede pasar de 100 (escala extendida, ver ESCALA en data/atributos.js): de grande llega a un
// nivel de hasta unos 103, el de un top 20 a 30 del mundo.
export const PRECOCIDAD = {
  media: 0.2, desvio: 0.15, // jugadores comunes
  chanceProdigio: 0.02, chanceExtraPorTalento: 0.1, // + (talento - 1) × extra, con talento de 0,6 a 1,45
  rangoProdigio: [0.7, 1],
};

export const FENOMENO = {
  chance: 1 / 300, // por jugador nuevo: más o menos uno por década en el mundo
  rangoPrecocidad: [1, 1.5],
  talentoMinimo: [1.3, 1.45], // talento al azar en este rango si el suyo es menor
  techoMedioMinimo: [92, 100],
  // Solo un chico puede ser fenómeno (v0.24): en el mundo inicial no hay adultos fenómeno, porque en la realidad
  // el mejor argentino de hoy anda por el puesto 70 a 90 del mundo (Mundo real).
  edadMaxima: 15,
};

/** Multiplicador de la mejora de un atributo por la precocidad del jugador. */
export function aceleracionPorPrecocidad(clave, precocidad = 0) {
  return 1 + precocidad * ACELERACION_POR_PRECOCIDAD[ATRIBUTOS[clave].madurez];
}

/** Parte del techo de un atributo a la que se puede llegar con esa edad y precocidad (0 a 1). */
export function parteDeMadurez(clave, edad, precocidad = 0) {
  const grupo = ATRIBUTOS[clave].madurez;
  return interpolar(CURVAS_MADUREZ[grupo], edad + precocidad * ADELANTO_POR_PRECOCIDAD[grupo]);
}
