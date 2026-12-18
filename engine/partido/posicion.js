// El posicionamiento de cada jugador durante el punto (v0.63, etapa C). Cada jugador lleva tres datos: la distancia a la mesa, el lugar
// lateral y el equilibrio (ver data/posicion.js). Los golpes los mueven: el que recibe corre hacia donde va la pelota (y llega más o
// menos parado según sus piernas y lo difícil que viene) y entre golpe y golpe se acomoda. Funciones puras: no gastan azar, así que
// publicar la posición no cambia ningún partido.
//
// Cómo lo usa el motor detallado (`puntoDetallado.js`): `posicionInicial` al empezar el punto, `alRecibir` cuando le toca pegar
// (esa es la posición con la que pega, la que se publica en el golpe) y `recuperar` cuando ya pegó, antes de que le llegue la
// pelota siguiente.

import { POSICION } from '../../data/posicion.js';
import { limitar } from '../util.js';

const redondear = (n) => Math.round(n * 100) / 100;

/** Las piernas del jugador como proporción de 0 a 1 (la escala pasa de 100 en la élite; acá tiene tope). */
const piernasDe = (jugador) => limitar((jugador.atributos?.piernas ?? 50) / 100, 0, 1);

/** Cerca, media o lejos de la mesa. */
export function cercaniaDe(distancia) {
  if (distancia < POSICION.cercania.cerca) return 'cerca';
  return distancia > POSICION.cercania.lejos ? 'lejos' : 'media';
}

/** Dónde se para cada jugador al empezar el punto: según su estilo, al centro y bien parado. */
export function posicionInicial(jugador) {
  return { distancia: POSICION.distanciaBase[jugador.estilo] ?? POSICION.distanciaBase.allround, lateral: 0, equilibrio: 1 };
}

/**
 * La posición con la que pega el que recibe la pelota: corre hacia la zona a la que va, la pelota lo acerca o lo aleja de la mesa y,
 * si tuvo que correr mucho o la pelota viene difícil, pega menos parado.
 * @param {{distancia, lateral, equilibrio}} pos de donde sale
 * @param {object} jugador el que va a pegar
 * @param {{zona, profundidad, velocidad}} pelota la que le llega
 * @param {number} dificultad la calidad de esa pelota (de 0 a 1)
 */
export function alRecibir(pos, jugador, pelota, dificultad) {
  const piernas = piernasDe(jugador);
  const base = POSICION.distanciaBase[jugador.estilo] ?? POSICION.distanciaBase.allround;
  const empuje = (POSICION.empujeDeLaPelota.profundidad[pelota.profundidad] ?? 0) + (pelota.velocidad - 0.5) * POSICION.empujeDeLaPelota.velocidad;
  const objetivoDeDistancia = limitar(base + empuje, 0, 1);
  const movilidad = POSICION.movilidad.base + POSICION.movilidad.porPiernas * piernas;
  const lateral = POSICION.lateralDeZona[pelota.zona] ?? 0;
  const recorrido = Math.abs(lateral - pos.lateral);
  const E = POSICION.equilibrio;
  const costo = recorrido * E.porRecorrido * (1.1 - piernas) + Math.max(0, dificultad - E.dificultadDesde) * E.porDificultad;
  return {
    distancia: limitar(pos.distancia + (objetivoDeDistancia - pos.distancia) * movilidad, 0, 1),
    lateral,
    equilibrio: limitar(pos.equilibrio - costo, E.minimo, 1),
  };
}

/** Cómo se acomoda después de pegar: vuelve hacia el centro, hacia su distancia base y recupera el equilibrio, según sus piernas. */
export function recuperar(pos, jugador) {
  const piernas = piernasDe(jugador);
  const R = POSICION.recuperacion;
  const base = POSICION.distanciaBase[jugador.estilo] ?? POSICION.distanciaBase.allround;
  const parte = (r) => limitar(r.base + r.porPiernas * piernas, 0, 1);
  return {
    distancia: pos.distancia + (base - pos.distancia) * parte(R.distancia),
    lateral: pos.lateral * (1 - parte(R.lateral)),
    equilibrio: pos.equilibrio + (1 - pos.equilibrio) * parte(R.equilibrio),
  };
}

/** La posición como se publica: números redondeados y con la cercanía dicha con palabras. */
export function posicionPublica(pos) {
  return { distancia: redondear(pos.distancia), cercania: cercaniaDe(pos.distancia), lateral: redondear(pos.lateral), equilibrio: redondear(pos.equilibrio) };
}
