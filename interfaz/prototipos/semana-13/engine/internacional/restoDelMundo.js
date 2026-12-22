// Resto del mundo (Europa, Asia, África y Oceanía): una lista liviana de jugadores con nombre, país, edad y nivel,
// sin atributos. Solo juegan torneos resumidos (engine/internacional/torneoResumido.js) y suman al ranking mundial.
// Año a año crecen hacia su techo, declinan, se retiran y entran chicos nuevos, así la forma del ranking se mantiene
// (CURVA_NIVEL_MUNDIAL en data/internacional/paises.js).

import {
  CURVA_NIVEL_MUNDIAL, RESTO_DEL_MUNDO, PAISES_RESTO, CRECIMIENTO_POR_EDAD, CARRERA_DE_AFUERA,
} from '../../data/internacional/paises.js';
import { NOMBRES_POR_LENGUA } from '../../data/internacional/nombres.js';
import { crearReputacion } from '../reputacion.js';
import { interpolar } from '../util.js';

// Puestos de la curva que cuentan como élite (para elegir el país: los de élite salen más de China o Japón).
const PUESTOS_ELITE = 20;
// Edades de los mayores al empezar la partida, con su peso.
const EDADES_MAYORES = { 19: 1, 20: 2, 21: 3, 22: 3, 23: 4, 24: 4, 25: 4, 26: 4, 27: 4, 28: 3, 29: 3, 30: 3, 31: 2, 32: 2, 33: 1.5, 34: 1, 35: 0.5 };

/** Lista inicial: mayores según la curva del ranking y juveniles de 12 a 18 años, de cada rama. */
export function crearRestoDelMundo(azar) {
  const jugadores = [];
  for (const sexo of ['m', 'f']) {
    for (let puesto = 1; puesto <= RESTO_DEL_MUNDO.mayoresPorRama; puesto++) {
      const nivel = nivelDePuesto(sexo, puesto) + azar.normal(0, 0.6);
      const edad = Number(azar.elegirPonderado(EDADES_MAYORES));
      jugadores.push(crearLiviano(azar, { sexo, edad, nivel, elite: puesto <= PUESTOS_ELITE }));
    }
    const [desde, hasta] = RESTO_DEL_MUNDO.edadesJuveniles;
    for (let edad = desde; edad <= hasta; edad++) {
      for (let i = 0; i < RESTO_DEL_MUNDO.juvenilesPorEdad; i++) jugadores.push(crearChico(azar, sexo, edad));
    }
  }
  return { jugadores };
}

/** Nivel que corresponde a un puesto del ranking mundial mayor de una rama. */
export function nivelDePuesto(sexo, puesto) {
  return interpolar(CURVA_NIVEL_MUNDIAL[sexo], puesto);
}

/** Parte del techo que se alcanza a una edad; un chico precoz la alcanza antes. */
export function parteDelTecho(edad, precocidad = 0) {
  return interpolar(CRECIMIENTO_POR_EDAD, edad + precocidad * 2);
}

/** Nivel al que tiende un jugador según su edad: crece hasta el techo y desde los 30 declina. */
export function nivelQueLeCorresponde({ edad, techo, precocidad }) {
  const { declive } = CARRERA_DE_AFUERA;
  if (edad <= declive.desde) return techo * parteDelTecho(edad, precocidad);
  const anios = edad - declive.desde;
  const fuertes = Math.max(0, edad - declive.desdeFuerte);
  return techo - anios * declive.porAnio - fuertes * (declive.porAnioFuerte - declive.porAnio);
}

/** Un mayor de la lista liviana: su techo sale de su nivel y su edad (los jóvenes todavía crecen). */
function crearLiviano(azar, { sexo, edad, nivel, elite }) {
  return crearLivianoConNivel(azar, { sexo, edad, nivel, pais: paisAlAzar(azar, sexo, elite) });
}

/**
 * Un mayor liviano de un país y un nivel dados (también los de las ligas de Europa): su techo sale de su nivel y su
 * edad (los jóvenes todavía crecen; los de más de 30 ya perdieron algo).
 */
export function crearLivianoConNivel(azar, { sexo, edad, nivel, pais }) {
  const precocidad = round2(Math.max(0, azar.normal(0.3, 0.3)));
  let techo = nivel;
  if (edad < 25) techo = Math.min(nivel + 6, nivel / parteDelTecho(edad, precocidad));
  if (edad > CARRERA_DE_AFUERA.declive.desde) techo = nivel + perdidaPorEdad(edad);
  return {
    id: azar.nuevoId('x'),
    nombre: nombreAlAzar(azar, PAISES_RESTO[pais]?.lengua ?? 'hispano', sexo),
    pais, sexo, edad, precocidad,
    nivel: round1(nivel), techo: round1(techo),
    liviano: true, retirado: false,
    reputacion: crearReputacion(), seguidores: 0,
  };
}

// Lo que ya perdió por la edad un mayor de más de 30 (para calcularle el techo que tuvo).
function perdidaPorEdad(edad) {
  return -nivelQueLeCorresponde({ edad, techo: 0, precocidad: 0 });
}

/** Un chico nuevo: su techo sale de la curva del ranking (de élite muy de vez en cuando). */
function crearChico(azar, sexo, edad) {
  const puesto = Math.max(1, Math.round(Math.exp(azar.entre(0, Math.log(RESTO_DEL_MUNDO.puestoMaximoChicos)))));
  const techo = nivelDePuesto(sexo, puesto) + azar.normal(0, 2);
  const precocidad = round2(Math.max(0, azar.normal(0.4, 0.4)));
  const nivel = techo * parteDelTecho(edad, precocidad) + azar.normal(0, 1.5);
  const pais = paisAlAzar(azar, sexo, puesto <= PUESTOS_ELITE);
  return {
    id: azar.nuevoId('x'),
    nombre: nombreAlAzar(azar, PAISES_RESTO[pais].lengua, sexo),
    pais, sexo, edad, precocidad,
    nivel: round1(nivel), techo: round1(techo),
    liviano: true, retirado: false,
    reputacion: crearReputacion(), seguidores: 0,
  };
}

/**
 * Fin de año: cumplen años, se acercan al nivel que les corresponde, se retiran (o dejan al terminar la etapa
 * juvenil sin llegar al circuito) y se repone la lista: chicos de 12 años y, si faltan mayores, mayores del montón.
 * @returns {Set<string>} ids de los que se retiraron este año (las ligas de Europa reponen esos lugares)
 */
export function cerrarAnioRestoDelMundo(resto, azar) {
  const c = CARRERA_DE_AFUERA;
  for (const j of resto.jugadores) {
    avanzarAnioLiviano(j, azar);
    const noLlega = j.edad === c.abandonoJuvenil.edad && j.nivel < nivelDePuesto(j.sexo, RESTO_DEL_MUNDO.mayoresPorRama);
    if (!j.retirado && noLlega && azar.chance(c.abandonoJuvenil.chance)) j.retirado = true;
  }
  const retirados = new Set(resto.jugadores.filter((j) => j.retirado).map((j) => j.id));
  resto.jugadores = resto.jugadores.filter((j) => !j.retirado);

  const [edadMinima, edadMaxima] = RESTO_DEL_MUNDO.edadesJuveniles;
  for (const sexo of ['m', 'f']) {
    const deLaRama = resto.jugadores.filter((j) => j.sexo === sexo);
    const chicos = deLaRama.filter((j) => j.edad <= edadMaxima).length;
    const objetivoChicos = RESTO_DEL_MUNDO.juvenilesPorEdad * (edadMaxima - edadMinima + 1);
    for (let i = chicos; i < objetivoChicos; i++) resto.jugadores.push(crearChico(azar, sexo, edadMinima));
    const mayores = deLaRama.filter((j) => j.edad > edadMaxima).length;
    for (let i = mayores; i < RESTO_DEL_MUNDO.mayoresPorRama; i++) {
      const puesto = azar.entero(150, Math.round(RESTO_DEL_MUNDO.mayoresPorRama * 1.6)); // del montón: del 150 a 1,6 veces el tamaño de la lista
      resto.jugadores.push(crearLiviano(azar, { sexo, edad: azar.entero(20, 28), nivel: nivelDePuesto(sexo, puesto), elite: false }));
    }
  }
  return retirados;
}

/**
 * Un año de un jugador liviano del resto del mundo (los de las ligas de Europa también): cumple años, se acerca al nivel que le corresponde
 * y, desde cierta edad, se puede retirar.
 */
export function avanzarAnioLiviano(j, azar) {
  const c = CARRERA_DE_AFUERA;
  j.edad += 1;
  const objetivo = nivelQueLeCorresponde(j);
  j.nivel = round1(j.nivel + (objetivo - j.nivel) * c.acercamiento + azar.normal(0, c.ruido));
  const chanceRetiro = j.edad >= c.retiroSeguro ? 1 : Math.max(0, j.edad - c.retiroDesde) * c.chancePorAnio;
  if (azar.chance(chanceRetiro)) j.retirado = true;
}

/** País de un jugador del resto del mundo, según los pesos de élite o generales de cada rama. */
export function paisAlAzar(azar, sexo, elite) {
  const pesos = {};
  for (const [clave, p] of Object.entries(PAISES_RESTO)) {
    const peso = elite ? (sexo === 'f' ? p.eliteDamas ?? p.elite : p.elite) : p.general;
    if (peso > 0) pesos[clave] = peso;
  }
  return azar.elegirPonderado(pesos);
}

/** Nombre y apellido inventados de una lengua (data/internacional/nombres.js). */
export function nombreAlAzar(azar, lengua, sexo) {
  const l = NOMBRES_POR_LENGUA[lengua];
  return `${azar.elegir(l[sexo])} ${azar.elegir(l.apellidos)}`;
}

const round1 = (x) => Math.round(x * 10) / 10;
const round2 = (x) => Math.round(x * 100) / 100;
