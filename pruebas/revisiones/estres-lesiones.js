// Revisión de estrés, cansancio y lesiones del mundo (v0.24). Simula el mundo sin jugador del usuario y mira:
// - Estrés: el de cada jugador cada semana (medio, cuántas semanas pasa de 60 y de 70), y el de los 40 mejores.
// - Cansancio: el de los 40 mejores por nivel (los que más entrenan y juegan): medio y semanas arriba de 50.
// - Cansancio y lesiones por cuánto juega cada uno (de los que más partidos juegan a los que menos), con su carga
//   habitual y su resistencia.
// - Lesiones por zona, lesionados y en parate por semana, y retiros por lesión o por quemarse (y por facultad: chicos
//   que bajan la dedicación).
// - El tiempo por semana.
// Con la semilla 7 y 2 años tiene que dar: estrés medio entre 15 y 35, menos del 2 % de las semanas arriba de 70;
// los 40 mejores con cansancio medio menor a 25 y menos del 15 % de las semanas arriba de 50; entre 0,3 y 0,8
// lesiones por jugador y año, con muñeca, codo y hombro como las zonas más comunes; pocos retiros por quemarse
// (menos que por lesión, la minoría de los que dejan) y menos de 1 jugador por semana en parate.
// Uso: node pruebas/revisiones/estres-lesiones.js [años] [semilla]

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { nombreDeZona } from '../../engine/lesiones.js';
import { argumento } from './comun.js';

const anios = argumento(0, 2);
const azar = crearAzar(argumento(1, 7));
const mundo = crearMundo({ azar });
const alEmpezar = new Map(mundo.jugadores.map((j) => [j.id, { partidos: j.historial.partidosJugados, lesiones: j.historial.lesiones, dedicacion: j.dedicacion }]));

const estres = [];
const estresMejores = [];
const cansancioMejores = [];
const lesionados = [];
const enParate = [];
let ms = 0;
for (let s = 0; s < anios * SEMANAS_POR_ANIO; s++) {
  const t = Date.now();
  avanzarSemanaMundo(mundo, azar);
  ms += Date.now() - t;
  const activos = mundo.jugadores.filter((j) => !j.retirado);
  for (const j of activos) estres.push(j.estado.estres);
  const mejores = [...activos].sort((a, b) => nivelGeneral(b) - nivelGeneral(a)).slice(0, 40);
  for (const j of mejores) {
    estresMejores.push(j.estado.estres);
    cansancioMejores.push(j.estado.cansancio);
  }
  lesionados.push(activos.filter((j) => j.estado.lesion).length);
  enParate.push(activos.filter((j) => j.estado.parate).length);
}

const promedio = (lista) => lista.reduce((a, b) => a + b, 0) / (lista.length || 1);
const parteArriba = (lista, umbral) => `${((100 * lista.filter((x) => x > umbral).length) / (lista.length || 1)).toFixed(1)} %`;

console.log(`Mundo de ${mundo.jugadores.length} jugadores, ${anios} años: ${(ms / (anios * SEMANAS_POR_ANIO)).toFixed(0)} ms por semana`);
console.log(`Estrés: medio ${promedio(estres).toFixed(1)}, arriba de 60 ${parteArriba(estres, 60)}, de 70 ${parteArriba(estres, 70)}; los 40 mejores: medio ${promedio(estresMejores).toFixed(1)}, arriba de 60 ${parteArriba(estresMejores, 60)}`);
console.log(`Cansancio de los 40 mejores: medio ${promedio(cansancioMejores).toFixed(1)}, arriba de 30 ${parteArriba(cansancioMejores, 30)}, de 50 ${parteArriba(cansancioMejores, 50)}`);
console.log(`Por semana: ${promedio(lesionados).toFixed(1)} lesionados (máximo ${Math.max(...lesionados)}), ${promedio(enParate).toFixed(2)} en parate`);

// Por cuánto juega cada uno: los de siempre (ya estaban al empezar y siguen).
const siguen = mundo.jugadores.filter((j) => !j.retirado && alEmpezar.has(j.id));
const filas = siguen.map((j) => ({
  partidos: (j.historial.partidosJugados - alEmpezar.get(j.id).partidos) / anios,
  lesiones: (j.historial.lesiones - alEmpezar.get(j.id).lesiones) / anios,
  nivel: nivelGeneral(j), cansancio: j.estado.cansancio, estres: j.estado.estres,
  habitual: j.carga?.habitual ?? 0, resistencia: j.atributos.resistencia,
})).sort((a, b) => b.partidos - a.partidos);
const tramos = [[0, 20], [20, 80], [80, 200], [200, 400], [400, filas.length]];
console.table(tramos.map(([desde, hasta]) => {
  const g = filas.slice(desde, hasta);
  const medio = (clave, decimales = 1) => promedio(g.map((f) => f[clave])).toFixed(decimales);
  return {
    'por partidos': `${desde + 1}-${Math.min(hasta, filas.length)}`, 'partidos/año': medio('partidos'), nivel: medio('nivel'),
    'lesiones/año': medio('lesiones', 2), cansancio: medio('cansancio'), estrés: medio('estres'), 'carga habitual': medio('habitual'), resistencia: medio('resistencia'),
  };
}));

const todos = mundo.jugadores.filter((j) => alEmpezar.has(j.id));
const zonas = {};
for (const j of todos) for (const [zona, cuantas] of Object.entries(j.historial.lesionesPorZona ?? {})) zonas[nombreDeZona(zona)] = (zonas[nombreDeZona(zona)] ?? 0) + cuantas;
const motivos = {};
for (const j of todos) if (j.retirado) motivos[j.historial.motivoRetiro ?? 'otros'] = (motivos[j.historial.motivoRetiro ?? 'otros'] ?? 0) + 1;
const bajaronDedicacion = todos.filter((j) => !j.retirado && j.dedicacion < alEmpezar.get(j.id).dedicacion && j.edad >= 18 && j.edad < 18 + anios + 1).length;
console.log('Lesiones por zona:', zonas);
console.log(`Lesiones por jugador y año: ${promedio(filas.map((f) => f.lesiones)).toFixed(2)}; graves en total: ${todos.reduce((a, j) => a + (j.historial.lesionesGraves ?? 0), 0)}`);
console.log('Retiros por motivo:', motivos, `| se quemaron alguna vez: ${todos.filter((j) => j.historial.vecesQuemado).length} | chicos que bajaron la dedicación al empezar la facultad: ${bajaronDedicacion}`);
