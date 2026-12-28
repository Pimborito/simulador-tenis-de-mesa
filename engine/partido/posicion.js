// El posicionamiento de cada jugador durante el punto (v0.63, etapa C). Cada jugador lleva tres datos: la distancia a la mesa, el lugar
// lateral y el equilibrio (ver data/posicion.js). Los golpes los mueven: el que recibe corre hacia donde va la pelota (y llega más o
// menos parado según sus piernas y lo difícil que viene) y entre golpe y golpe se acomoda. Funciones puras: no gastan azar, así que
// publicar la posición no cambia ningún partido.
//
// v0.63.2: además la fatiga (entra con parte del cansancio de la semana, sube con cada golpe según la resistencia y el riesgo del golpe)
// le quita a la recuperación entre golpes, y un golpe forzado deja al que pega desarmado.
//
// v0.141.0: lo que corre de costado hasta la pelota pesa en el golpe, y cada uno puede salir antes para el lado al que le vienen jugando.
// v0.155.0: al que viene apretado, la pelota que le mandan atrás lo agarra a contramano (`contramano`).
//
// Cómo lo usa el motor detallado (`puntoDetallado.js`): `posicionInicial` al empezar el punto, `alRecibir` cuando le toca pegar
// (esa es la posición con la que pega, la que se publica en el golpe) y `recuperar` cuando ya pegó, antes de que le llegue la
// pelota siguiente.

import { POSICION } from '../../data/posicion.js';
import { limitar } from '../util.js';

const LADO_MAXIMO = Math.max(...Object.values(POSICION.lateralDeZona));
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
  const cansancio = limitar((jugador.estado?.cansancio ?? 0) / 100, 0, 1);
  return {
    distancia: POSICION.distanciaBase[jugador.estilo] ?? POSICION.distanciaBase.allround,
    lateral: 0,
    recorrido: 0,
    contramano: 0,
    ultimoLado: 0,
    equilibrio: 1,
    fatiga: cansancio * POSICION.fatiga.inicialPorCansancio,
    aprieto: 0, // la presión que trae encima (v0.143.0, aprieto.js)
  };
}

/** Lo que le cuesta que la pelota vaya a la misma punta de la que viene volviendo apurado, como si corriera eso de más. */
function loQueCuestaElContrapie({ ultimoLado = 0, aprieto = 0 }, lateral, piernas) {
  const { fuerza, piernas: tope } = POSICION.contrapie;
  return ultimoLado * lateral > 0 ? fuerza * (tope - piernas) * Math.min(1, aprieto) : 0;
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
  const contramano = loQueCuestaElContrapie(pos, lateral, piernas);
  const E = POSICION.equilibrio;
  const estirada = Math.abs(objetivoDeDistancia - pos.distancia) * POSICION.estirada.porDistancia * (1.1 - piernas);
  const costo = (recorrido + contramano) * E.porRecorrido * (1.1 - piernas) + Math.max(0, dificultad - E.dificultadDesde) * E.porDificultad + estirada;
  return {
    distancia: limitar(pos.distancia + (objetivoDeDistancia - pos.distancia) * movilidad, 0, 1),
    fatiga: pos.fatiga ?? 0,
    aprieto: pos.aprieto ?? 0,
    lateral,
    recorrido,
    contramano,
    ultimoLado: lateral,
    equilibrio: limitar(pos.equilibrio - costo, E.minimo, 1),
  };
}

/**
 * Cómo se acomoda después de pegar: se cansa un poco más (según su resistencia, su estilo y el riesgo del golpe), un golpe forzado lo
 * deja desarmado y vuelve hacia el centro, hacia su distancia base y recupera el equilibrio, según sus piernas y su fatiga.
 * @param {{riesgo, tiempo}} golpe el golpe que acaba de tirar (`tiempo`: lo que le da para acomodarse, como el globo)
 * @param {number} [saleAntes] cuánto se corre de más hacia el otro lado porque la espera ahí; negativo, se queda del que está (ver anticipacion.js)
 */
export function recuperar(pos, jugador, golpe = {}, saleAntes = 0) {
  const piernas = piernasDe(jugador);
  const R = POSICION.recuperacion, F = POSICION.fatiga;
  const base = POSICION.distanciaBase[jugador.estilo] ?? POSICION.distanciaBase.allround;
  const resistencia = limitar((jugador.atributos?.resistencia ?? 50) / 100, 0, 1);
  const desgaste = F.porGolpe * (1 - F.alivioPorResistencia * resistencia) * (1 + F.porRiesgo * (golpe.riesgo ?? 0)) * (F.ritmoPorEstilo[jugador.estilo] ?? 1);
  const fatiga = limitar((pos.fatiga ?? 0) + desgaste, 0, 1);
  const desarmado = Math.max(0, pos.equilibrio - Math.max(0, (golpe.riesgo ?? 0) - POSICION.desarme.riesgoDesde) * POSICION.desarme.peso);
  const parte = (r) => limitar((r.base + r.porPiernas * piernas) * (1 - F.recuperaMenosPorFatiga * fatiga) + (golpe.tiempo ?? 0) * (r.delTiempo ?? 1), 0, 1);
  return {
    distancia: pos.distancia + (base - pos.distancia) * parte(R.distancia),
    lateral: limitar(pos.lateral * (1 - parte(R.lateral)) - Math.sign(pos.lateral) * saleAntes, -LADO_MAXIMO, LADO_MAXIMO),
    recorrido: 0,
    contramano: 0,
    ultimoLado: pos.lateral,
    equilibrio: desarmado + (1 - desarmado) * parte(R.equilibrio),
    fatiga,
  };
}

/**
 * Cuánto ayuda o complica la posición con la que pega al golpe que va a tirar (v0.63.1). Se suma a la afinidad del golpe con la pelota
 * que llega. Positivo es a favor: pega más parado de lo normal o casi sin correr. Negativo: pega apurado, tuvo que cruzarse, una pelota corta
 * lo agarra lejos de la mesa o una larga y rápida lo agarra pegado. Está centrado (ver `POSICION.efecto`): en promedio no mueve nada.
 * @param {{distancia, recorrido, equilibrio}} pos la posición con la que pega (la que sale de `alRecibir`)
 * @param {{zona, profundidad, velocidad}} pelota la que le llega
 */
export function ajusteDePosicion(pos, pelota) {
  const E = POSICION.efecto;
  const porEquilibrio = E.equilibrio.peso * (pos.equilibrio - (E.equilibrio.referencia[pelota.zona] ?? 0.85));
  const D = E.distancia;
  let porDistancia = 0;
  if (pelota.profundidad === 'corta') porDistancia = -D.pesoPelotaCorta * Math.max(0, pos.distancia - D.centro);
  else if (pelota.profundidad === 'larga') porDistancia = -D.pesoPelotaLarga * Math.max(0, D.centro - pos.distancia) * pelota.velocidad;
  return porEquilibrio + porDistancia - D.referencia - loQueCuestaCorrer(pos, pelota);
}

/** Cuánto corrió de costado comparado con lo normal para una pelota a esa zona: positivo, se cruzó o lo agarró a contramano; negativo, estaba cerca. */
export const loQueCorrioDeMas = (pos, pelota) => pos.recorrido + (pos.contramano ?? 0) - POSICION.efecto.recorrido.referencia[pelota.zona];
const loQueCuestaCorrer = (pos, pelota) => { const deMas = loQueCorrioDeMas(pos, pelota); const R = POSICION.efecto.recorrido; return deMas * (deMas > 0 ? R.siSeCruza : R.siEstabaAhi) - R.promedio; };

/**
 * Qué tan expuesto queda el rival si la pelota va a cada zona de la mesa, de 0 (ya está parado ahí) a 1 (tiene que cruzarse toda la
 * mesa). Es lo que le cuesta correr hacia esa zona desde donde está (ver `alRecibir`). Sirve de pista para elegir a dónde pegar.
 */
export function descubiertoPorZona(posRival) {
  const recorridoMaximo = Math.max(...Object.values(POSICION.lateralDeZona)) - Math.min(...Object.values(POSICION.lateralDeZona));
  return Object.fromEntries(Object.entries(POSICION.lateralDeZona).map(([zona, lateral]) => [zona, redondear(limitar(Math.abs(lateral - posRival.lateral) / recorridoMaximo, 0, 1))]));
}

/** La posición como se publica: números redondeados y con la cercanía dicha con palabras. `recorrido`: lo que corrió de costado para llegar a esta pelota; `contramano`: lo que le costó de más por ir a contrapié. */
export function posicionPublica(pos) {
  return { distancia: redondear(pos.distancia), cercania: cercaniaDe(pos.distancia), lateral: redondear(pos.lateral), recorrido: redondear(pos.recorrido), contramano: redondear(pos.contramano ?? 0), equilibrio: redondear(pos.equilibrio), fatiga: redondear(pos.fatiga ?? 0), aprieto: redondear(pos.aprieto ?? 0) };
}
