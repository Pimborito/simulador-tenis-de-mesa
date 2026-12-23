// Qué chance tiene el usuario de entrar a un torneo de afuera al que se anote (v0.89.0). Usa las mismas reglas con que se arma cada cuadro (mundoExterior.js y
// wtt.js), sin jugarlo: cuántos se anotarían antes que él, según el ranking de hoy, contra los lugares del cuadro y contra el cupo de los argentinos.
// No gasta azar ni cambia nada.

import { CATEGORIAS_WTT_JUVENILES } from '../../data/internacional/circuito.js';
import { idsDeLaSeleccion, jugadoresArgentinos } from './seleccion.js';
import { puestoMundial } from './rankingMundial.js';
import { participantesDelCircuito, listasDelTorneo, entraEnLista, chanceDeAnotarse, tipoDe, rankingMaximoDe, SIN_PUESTO } from './mundoExterior.js';
import { vistaArgentina, argentinosFueraDeLaSeleccion, seJuegaCompleto, capacidadDelCuadroCompleto, cupoArgentino, ordenDeLosArgentinos } from './wtt.js';

/** Las categorías de un torneo que puede jugar el usuario por su edad. */
export const categoriasDelUsuario = (usuario, torneo) => listasDelTorneo(torneo).filter((lista) => entraEnLista(usuario, lista));

/** La chance de que se anoten menos de `lugares`, si cada uno se anota por su cuenta con la chance de `chances`. */
function chanceDeQueSobreLugar(chances, lugares) {
  if (chances.length < lugares) return 1;
  let cuantos = [1, ...Array(lugares - 1).fill(0)]; // cuantos[k]: la chance de que ya haya k anotados (los que llenan el cupo se pierden)
  for (const p of chances) cuantos = cuantos.map((x, k) => x * (1 - p) + (k ? cuantos[k - 1] * p : 0));
  return cuantos.reduce((a, b) => a + b, 0);
}

/**
 * Lo que se necesita del circuito para calcular varios torneos con el ranking de hoy (armarlo cuesta: se hace una vez).
 * @returns {{ mundo, usuario, vista: Array, idsSeleccion: Set, localesDeAca: function }}
 */
export function mirarElCircuito({ mundo, usuario }) {
  const idsSeleccion = idsDeLaSeleccion(mundo, mundo.anio);
  let locales = null;
  return {
    mundo, usuario, idsSeleccion, vista: participantesDelCircuito(mundo),
    localesDeAca: () => (locales ??= argentinosFueraDeLaSeleccion(mundo, { argentinos: jugadoresArgentinos(mundo), idsSeleccion, jugadorUsuario: usuario })),
  };
}

/**
 * La chance (0 a 1) de entrar al cuadro de una categoría y su puesto mundial de hoy en ella (null si no figura).
 * @param {object} circuito de mirarElCircuito
 * @param {object} torneo del calendario (ver torneoPorId)
 * @param {string} lista una de categoriasDelUsuario
 */
export function chanceDeEntrar({ mundo, usuario, vista, idsSeleccion, localesDeAca }, torneo, lista) {
  const tipo = tipoDe(torneo);
  const listaMundial = torneo.juvenil ? CATEGORIAS_WTT_JUVENILES[lista].listaMundial : 'mayores';
  const puestoMundialDe = (p) => (listaMundial ? puestoMundial(mundo.internacional.ranking, listaMundial, p.id) : null);
  const puestoDe = (p) => puestoMundialDe(p) ?? SIN_PUESTO;
  const todos = seJuegaCompleto(torneo, tipo) ? [...vista, ...localesDeAca()] : vista;
  const suyo = vistaArgentina(usuario, { esUsuario: true });
  if (puestoDe(suyo) > (rankingMaximoDe(tipo) ?? Infinity)) return { chance: 0, puesto: puestoMundialDe(suyo) };
  const otros = todos.filter((p) => p.sexo === usuario.sexo && entraEnLista(p, lista)).map((p) => ({ ...p, chance: chanceDeAnotarse(tipo, torneo, p, puestoDe(p)) }));

  const orden = ordenDeLosArgentinos([suyo, ...otros.filter((p) => p.pais === suyo.pais)], { mundo, lista, sexo: usuario.sexo, juvenil: torneo.juvenil, idsSeleccion, puestoMundialDe });
  const enElCupo = chanceDeQueSobreLugar(orden.slice(0, orden.indexOf(suyo)).map((p) => p.chance), cupoArgentino({ juvenil: torneo.juvenil, local: torneo.pais === suyo.pais }));
  const mejorRankeados = otros.filter((p) => puestoDe(p) < puestoDe(suyo) || (puestoDe(p) === puestoDe(suyo) && p.nivel > suyo.nivel));
  const enElCuadro = chanceDeQueSobreLugar(mejorRankeados.map((p) => p.chance), capacidadDelCuadroCompleto(tipo, torneo.juvenil));
  return { chance: enElCupo * enElCuadro, puesto: puestoMundialDe(suyo) };
}
