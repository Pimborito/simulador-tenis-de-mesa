// Qué frena a "Hasta que pase algo" del entrenador. Funciones puras: no tocan la pantalla.

import { ESTADOS, escalon } from '../comun/estados.js';

export const DE_ENTRADA = { importantes: true, otras: false, pedidos: true, estresados: true, maximo: 12 };

/** Los avisos que se pueden apagar, con la opción que los maneja. Apagados, se contestan solos y se cuentan. */
const APAGABLES = { pedidoDeAlumno: 'pedidos', alumnoEstresado: 'estresados' };
export const sigueDeLargo = (freno, elegidos) => APAGABLES[freno.tipo] !== undefined && !elegidos[APAGABLES[freno.tipo]];

/** La competencia de la semana que viene por la que hay que parar, ya dicha. */
export function competenciaQueFrena(competencias, elegidos) {
  const c = competencias.find((x) => x.puedenJugar !== 0 && elegidos[x.importante ? 'importantes' : 'otras']);
  return c ? `Esta semana hay ${c.texto}.` : null;
}

const enRojo = (valor) => escalon(ESTADOS.find((e) => e.clave === 'estres').escalones, valor)[2] === 'mal';
/** Solo cuando llega: si ya estaba en rojo, no frena de nuevo. */
export const estresLlegoARojo = (antes, despues) => !enRojo(antes) && enRojo(despues);
