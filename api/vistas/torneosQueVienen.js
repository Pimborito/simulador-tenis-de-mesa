// Los torneos que vienen (v0.125.0): los que puede jugar en las próximas semanas, lo que sale cada uno y si llega con la plata como viene gastando. Solo lee: anotarse
// es la semana de cada torneo (pantalla `inscripciones`). La cuenta está en engine/carrera/torneosQueVienen.js.

import { TORNEOS_QUE_VIENEN as T } from '../../data/torneosQueVienen.js';
import { cuando } from '../../engine/carrera/consejos.js';
import { escribirElTope, torneosQueVienen } from '../../engine/carrera/torneosQueVienen.js';
import { llenar, mayuscula } from '../../engine/textos.js';
import { diaDelEvento, fechaDeLaSemana, pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

export function vistaDeLosTorneosQueVienen(partida, decisiones = {}) {
  const { plata, torneos, paraIrATodos } = torneosQueVienen(partida, { decisiones });
  const { tope, cuantos } = paraIrATodos;
  return {
    semanas: T.semanas, plata: { tiene: dinero(plata.tiene), quedaPorSemana: dinero(plata.queda), gastaPorSemana: dinero(plata.gasta) },
    torneos: torneos.map(({ tipo, nombre, detalle, sede, semana, anio, semanas, costo, llega, evento }) => ({
      clave: `${anio}:${semana}:${tipo}${sede ? `:${sede}` : ''}`, tipo, nombre, detalle, sede: sede ? { clave: sede, texto: detalle } : null,
      fecha: fechaDeLaSemana({ semana, anio }), dia: diaDelEvento(evento), faltan: semanas, cuando: cuando(semanas), costo: dinero(costo),
      llega: { clave: llega.clave, topePorSemana: llega.clave === 'noLlega' ? null : dinero(llega.tope), texto: llenar(T.textos[llega.clave], { tope: escribirElTope(llega.tope), tendria: pesosEnPantalla(llega.tendria) }) },
    })),
    paraIrATodos: tope === null ? null : { torneos: cuantos, topePorSemana: dinero(tope), texto: `${mayuscula(cuantos === 1 ? 'para ir' : `para ir a uno por semana, ${cuantos} en total`)}, ${escribirElTope(tope)}.` },
  };
}
