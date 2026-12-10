// Prueba de carreras: simula el mundo varios años y mira cómo evolucionan los chicos que arrancan a los 10.
// Sirve para balancear la progresión (registro del proyecto: Diseño del juego > Motor > Balance y pruebas).
// Uso: node pruebas/carreras.js [años] [semilla]

import { crearAzar } from '../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../engine/mundo.js';
import { nivelGeneral } from '../engine/jugador.js';
import { NOMBRES_DIVISION, DIVISIONES } from '../data/ranking.js';
import { CATEGORIAS, RAMAS } from '../data/categorias.js';

const ANIOS = Number(process.argv[2] ?? 12);
const azar = crearAzar(Number(process.argv[3] ?? 2026));

const inicio = Date.now();
const mundo = crearMundo({ azar });
const cohorte = mundo.jugadores.filter((j) => j.edad === 10 || j.edad === 9);
const seguimiento = new Map(cohorte.map((j) => [j.id, []]));

let semanas = 0;
let msFechas = 0;
let fechas = 0;
let ultimaCarrera = null; // tablas de la última temporada cerrada
let cuadrosUltimoAnio = []; // cuadros por edad jugados en el último año
const chicosArriba = []; // por año: chicos con nivel de Honor o 1ra y su división en el ranking
const grandSlams = []; // por Grand Slam: inscriptos por instancia y cuánto suman los chicos que vienen de abajo
let msGrandSlam = 0;
// W.O. y abandonos: por fecha, cuántos partidos se dieron por W.O. (por motivo) y cuántos se abandonaron.
const woPorFecha = { grandSlam: [], superSerie: [] };
const motivosWO = {};
let certificados = 0;
let abandonos = 0;
let partidosTotales = 0;
let torneosSinWO = 0;
let torneosContados = 0;
function contarWO(fecha) {
  let wo = 0;
  for (const t of fecha.torneos) {
    torneosContados++;
    if (!t.partidos.some((p) => p.wo)) torneosSinWO++;
    for (const p of t.partidos) {
      partidosTotales++;
      if (p.abandono) abandonos++;
      if (!p.wo) continue;
      wo++;
      motivosWO[p.wo.motivo] = (motivosWO[p.wo.motivo] ?? 0) + 1;
      if (p.wo.certificado) certificados++;
    }
  }
  (fecha.tipo === 'grandSlam' ? woPorFecha.grandSlam : woPorFecha.superSerie).push(wo);
}
for (let anio = 0; anio < ANIOS; anio++) {
  cuadrosUltimoAnio = [];
  for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
    const t0 = Date.now();
    const carreraAntes = mundo.carreraCampeones;
    const puntosAntes = new Map(mundo.jugadores.map((j) => [j.id, { puntos: j.federacion.puntos, division: j.federacion.division }]));
    const { cortes, torneos, fechasJugadas } = avanzarSemanaMundo(mundo, azar);
    const grandSlam = fechasJugadas.find((f) => f.tipo === 'grandSlam');
    if (grandSlam) {
      msGrandSlam = Date.now() - t0;
      grandSlams.push(resumirGrandSlam(grandSlam, puntosAntes));
    } else if (cortes) { msFechas += Date.now() - t0; fechas++; }
    for (const f of fechasJugadas) contarWO(f);
    if (mundo.carreraCampeones !== carreraAntes) ultimaCarrera = carreraAntes;
    cuadrosUltimoAnio.push(...torneos.filter((t) => t.categoria));
    semanas++;
  }
  for (const j of cohorte) seguimiento.get(j.id).push(j.retirado ? null : nivelGeneral(j));
  // Sub-15 con nivel de Honor (entre los 24 mejores niveles del mundo) y la división donde están:
  // muestra cuánto tarda el ranking en alcanzar el nivel (el Grand Slam tiene que achicar esa distancia).
  const activosAhora = mundo.jugadores.filter((j) => !j.retirado);
  const nivelHonor = activosAhora.map(nivelGeneral).sort((x, y) => y - x)[23];
  const chicosConNivel = (edadMax, nivelMin) => activosAhora.filter((j) => j.edad < edadMax && nivelGeneral(j) >= nivelMin);
  const nivelPrimera = activosAhora.map(nivelGeneral).sort((x, y) => y - x)[23 + 41];
  chicosArriba.push({
    año: mundo.anio - 1,
    'nivel de Honor desde': nivelHonor.toFixed(0),
    'sub-15 con nivel de Honor (edad, nivel, división)': chicosConNivel(15, nivelHonor).map((j) => `${j.edad}, ${nivelGeneral(j).toFixed(0)}, ${j.federacion.inactivo ? 'inactivo' : j.federacion.division}`).join(' | ') || '-',
    'sub-15 con nivel de 1ra o más': chicosConNivel(15, nivelPrimera).length,
    'sub-19 con nivel de Honor': chicosConNivel(19, nivelHonor).length,
    'sub-19 en Honor por ranking': activosAhora.filter((j) => j.edad < 19 && !j.federacion.inactivo && j.federacion.division === 'honor').length,
  });
}
const ms = Date.now() - inicio;

/** Quiénes jugaron cada instancia y cuánto sumaron los chicos (sub-19) y los fenómenos. */
function resumirGrandSlam(fecha, puntosAntes) {
  const ganancia = (j) => j.federacion.puntos - puntosAntes.get(j.id).puntos;
  const chicos = mundo.jugadores.filter((j) => !j.retirado && j.edad < 19 && puntosAntes.has(j.id));
  const ganancias = chicos.map(ganancia).sort((a, b) => b - a);
  const fenomenos = mundo.jugadores.filter((j) => !j.retirado && j.precocidad >= 1 && j.edad < 23 && puntosAntes.has(j.id));
  return {
    año: mundo.anio,
    inscriptos: fecha.inscriptos,
    'zonas por instancia': fecha.instancias.map((i) => `${i.clave} ${i.zonas}`).join(', '),
    'sub-19 con +200': ganancias.filter((g) => g > 200).length,
    'mejor suma sub-19': Math.round(ganancias[0] ?? 0),
    'fenómenos (edad, división antes → suma)': fenomenos.map((j) => `${j.edad}, ${puntosAntes.get(j.id).division} → ${Math.round(ganancia(j))}`).join(' | ') || '-',
  };
}

const resumenPorAnio = [];
for (let a = 0; a < ANIOS; a++) {
  const niveles = cohorte.map((j) => seguimiento.get(j.id)[a]).filter((n) => n != null).sort((x, y) => x - y);
  if (!niveles.length) continue;
  const p = (q) => niveles[Math.floor(q * (niveles.length - 1))].toFixed(1);
  resumenPorAnio.push({ 'edad aprox.': 10 + a + 1, activos: niveles.length, 'nivel p10': p(0.1), 'mediana': p(0.5), 'p90': p(0.9), 'máximo': niveles[niveles.length - 1].toFixed(1) });
}

console.log(`Mundo: ${mundo.jugadores.filter((j) => !j.retirado).length} activos, ${ANIOS} años en ${ms} ms (${(ms / semanas).toFixed(1)} ms por semana en promedio; semana con fecha: ${(msFechas / fechas).toFixed(0)} ms)`);
console.log(`Cohorte inicial de 9-10 años: ${cohorte.length} chicos`);
console.table(resumenPorAnio);
const describir = (lista) => lista.length ? `promedio ${(lista.reduce((a, b) => a + b, 0) / lista.length).toFixed(1)}, sin ninguno ${lista.filter((n) => n === 0).length} de ${lista.length}, máximo ${Math.max(...lista)}` : '-';
console.log(`W.O. por fecha | Súper Series: ${describir(woPorFecha.superSerie)} | Grand Slam: ${describir(woPorFecha.grandSlam)}`);
console.log(`Torneos (cuadros) sin ningún W.O.: ${torneosSinWO} de ${torneosContados}`);
console.log(`W.O. por motivo: ${JSON.stringify(motivosWO)} (con certificado: ${certificados}) | abandonos: ${abandonos} en ${partidosTotales} partidos`);
console.log(`Grand Slams (la última semana de Grand Slam tardó ${msGrandSlam} ms):`);
console.table(grandSlams);
console.log('Chicos con nivel de las divisiones de arriba y dónde están en el ranking:');
console.table(chicosArriba);
const prodigios = mundo.jugadores.filter((j) => !j.retirado && j.precocidad >= 0.7 && j.precocidad < 1);
console.log(`Prodigios activos (precocidad de 0,7 a 1): ${prodigios.length}; edades: ${prodigios.map((j) => j.edad).sort((a, b) => a - b).join(', ')}`);
const fenomenos = mundo.jugadores.filter((j) => j.precocidad >= 1);
console.log(`Fenómenos (precocidad 1 o más, activos o retirados hace poco): ${fenomenos.map((j) => `${j.edad} años, nivel ${nivelGeneral(j).toFixed(0)}, ${j.retirado ? 'retirado' : j.federacion.inactivo ? 'inactivo' : j.federacion.division}`).join(' | ') || 'ninguno'}`);

const activos = mundo.jugadores.filter((j) => !j.retirado);
const porEdad = {};
for (const j of activos) {
  const g = j.edad < 13 ? '<13' : j.edad < 19 ? '13-18' : j.edad < 30 ? '19-29' : j.edad < 40 ? '30-39' : '40+';
  (porEdad[g] ??= []).push(nivelGeneral(j));
}
console.table(Object.fromEntries(Object.entries(porEdad).map(([g, n]) => [g, { cantidad: n.length, 'nivel medio': (n.reduce((s, x) => s + x, 0) / n.length).toFixed(1), 'máximo': Math.max(...n).toFixed(1) }])));

const lesiones = activos.reduce((s, j) => s + j.historial.lesiones, 0) / activos.length;
const estresAlto = activos.filter((j) => j.estado.estres > 60).length;
console.log(`Lesiones promedio por jugador activo: ${lesiones.toFixed(2)} | con estrés > 60: ${estresAlto}`);
const rankeados = activos.filter((j) => !j.federacion.inactivo);
console.log(`Ranking de la federación: ${rankeados.length} rankeados, ${activos.length - rankeados.length} inactivos`);
console.table(DIVISIONES.map((d) => {
  const de = rankeados.filter((j) => j.federacion.division === d);
  const niveles = de.map(nivelGeneral);
  const pts = de.map((j) => j.federacion.puntosPublicados);
  return { división: NOMBRES_DIVISION[d], jugadores: de.length, damas: de.filter((j) => j.sexo === 'f').length, 'puntos mín.': pts.length ? Math.min(...pts) : '-', 'puntos máx.': pts.length ? Math.max(...pts) : '-', 'nivel medio': niveles.length ? (niveles.reduce((s, x) => s + x, 0) / niveles.length).toFixed(1) : '-' };
}));
console.log('Top 10 del ranking de la federación:');
console.table(rankeados.sort((a, b) => a.federacion.posicion - b.federacion.posicion).slice(0, 10).map((j) => ({
  puesto: j.federacion.posicion, nombre: j.nombre, puntos: j.federacion.puntosPublicados, edad: j.edad, nivel: nivelGeneral(j).toFixed(1), estilo: j.estilo, sexo: j.sexo,
})));

// Categorías por edad: cuántos jugadores sumaron en la última temporada (para comparar con la
// Carrera de Campeones real) y cuántas veces se jugó cada una sola o junto con otras en el último año.
const porEdad2 = activos.reduce((g, j) => {
  const r = j.edad < 19 ? 'menores' : j.edad < 24 ? '19-23' : j.edad < 40 ? '24-39' : j.edad < 55 ? '40-54' : '55+';
  g[r] = (g[r] ?? 0) + 1;
  return g;
}, {});
console.log('Jugadores activos por edad:', porEdad2);
if (ultimaCarrera) {
  console.log(`Categorías por edad (temporada ${ultimaCarrera.temporada} y último año):`);
  const filas = [];
  for (const clave of Object.keys(CATEGORIAS)) {
    for (const sexo of Object.keys(RAMAS)) {
      const tabla = ultimaCarrera.tablas[`${clave}-${sexo}`];
      const jugadas = cuadrosUltimoAnio.filter((t) => t.categoria === clave && t.claveCarrera.endsWith(`-${sexo}`));
      const absorbida = cuadrosUltimoAnio.filter((t) => t.claveCarrera.endsWith(`-${sexo}`) && t.juntadas.includes(clave) && t.categoria !== clave).length;
      if (!tabla && !jugadas.length && !absorbida) continue;
      filas.push({
        categoría: `${CATEGORIAS[clave].nombre} ${RAMAS[sexo]}`,
        'con puntos en la temporada': tabla ? Object.keys(tabla.jugadores).length : 0,
        'cuadros en el año': jugadas.length,
        'promedio por cuadro': jugadas.length ? (jugadas.reduce((s, t) => s + t.posiciones.length, 0) / jugadas.length).toFixed(1) : '-',
        'con otras juntadas': jugadas.filter((t) => t.juntadas.length > 1).length,
        'se juntó con otra': absorbida,
      });
    }
  }
  console.table(filas);
}

// Carrera de Campeones: clasificados al Nacional de la última temporada cerrada.
const ultima = mundo.clasificadosNacional[mundo.clasificadosNacional.length - 1];
if (ultima) {
  const porId = new Map(mundo.jugadores.map((j) => [j.id, j]));
  console.log(`Clasificados al Nacional ${ultima.temporada} (Carrera de Campeones):`);
  console.table(Object.entries(ultima.categorias).sort().map(([clave, ids]) => ({
    categoría: clave,
    clasificados: ids.map((id) => { const j = porId.get(id); return j ? `${j.nombre} (${nivelGeneral(j).toFixed(0)})` : id; }).join(', '),
  })));
}
