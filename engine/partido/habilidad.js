// Habilidad efectiva de un jugador para un golpe concreto en un momento del partido.
// Combina el atributo con la forma del día, el cansancio dentro del partido y los nervios en puntos clave.

import { estadoDelDia } from '../jugador.js';

/**
 * Forma del día para un partido: se calcula una vez al empezar.
 * El estado del día mueve el nivel; la consistencia define cuánto varía.
 */
export function calcularFormaPartido(jugador, azar) {
  const dia = estadoDelDia(jugador, azar);
  const variacion = ((100 - jugador.atributos.consistencia) / 100) * 6;
  const ritmo = (jugador.estado.ritmo - 50) / 25; // sin competir se pierde algo de ritmo
  const lesion = jugador.estado.lesion ? -12 : 0;
  return {
    tipoDia: dia.tipo,
    ajuste: (dia.multiplicador - 1) * 9 + azar.normal(0, variacion) + ritmo + lesion,
  };
}

/** Valor del atributo que usa un golpe. 'lado' = derecha o revés según la zona. */
export function atributoDeGolpe(jugador, atributo, zona) {
  const a = jugador.atributos;
  if (atributo !== 'lado') return a[atributo];
  if (zona === 'derecha') return a.derecha;
  if (zona === 'reves') return a.reves;
  return Math.min(a.derecha, a.reves) - 2; // al medio se incomoda el cambio de lado
}

/**
 * Habilidad efectiva para un golpe.
 * @param {object} ctx contexto del jugador en el partido { forma, setsJugados, puntoClave }
 */
export function habilidadEfectiva(jugador, atributo, zona, ctx, { conMovimiento = true } = {}) {
  const a = jugador.atributos;
  let valor = atributoDeGolpe(jugador, atributo, zona);
  if (conMovimiento) valor = valor * 0.82 + a.piernas * 0.18; // llegar bien a la pelota
  valor += ctx.forma.ajuste;
  // Cansancio dentro del partido: pesa más con poca resistencia.
  valor -= ctx.setsJugados * (1 - a.resistencia / 100) * 1.4;
  // Nervios en puntos clave: el estrés empuja, la cabeza frena.
  if (ctx.puntoClave) {
    const nervios = (2 + (jugador.estado.estres / 100) * 7) * (1 - a.cabeza / 100);
    valor -= nervios;
  }
  return valor;
}
