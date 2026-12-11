// Prueba de carreras: simula el mundo varios años y mira cómo evolucionan los chicos que arrancan a los 10.
// Sirve para balancear la progresión (registro del proyecto: Diseño del juego > Motor > Balance y pruebas).
// Uso: node pruebas/carreras.js [años] [semilla]

import { crearAzar } from '../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, todosLosJugadores, SEMANAS_POR_ANIO } from '../engine/mundo.js';
import { divisionTmt } from '../engine/tmt.js';
import { DIVISIONES_TMT, NOMBRES_DIVISION_TMT } from '../data/tmt.js';
import { nivelGeneral } from '../engine/jugador.js';
import { NOMBRES_DIVISION, DIVISIONES } from '../data/ranking.js';
import { CATEGORIAS, RAMAS } from '../data/categorias.js';
import { AFILIADAS, AFILIADA_DEL_MUNDO } from '../data/nacional.js';
import { tablaDelRanking } from '../engine/nacional/rankingNacional.js';
import { tablaMundial } from '../engine/internacional/rankingMundial.js';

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
// TMT: inscriptos por fin de semana, cuadros por división (con su tamaño) y pases a FeTeMBA.
const tmtStats = { semanas: 0, inscriptos: 0, cuadros: 0, jugadoresPorDivision: {}, cuadrosPorDivision: {}, pases: [] };
// Mundo exterior: cuadros resumidos jugados y, por año, dónde están los argentinos y la figura de Brasil en el ranking
// mundial (real: el mejor argentino anda por el puesto 70 a 90 y el segundo por el 150; la figura de Brasil, top 5).
const exteriorStats = { cuadros: 0, anios: [] };
// WTT partido por partido (v0.22): los juveniles en Argentina, con su tiempo y cómo les fue a los argentinos.
const wttStats = { torneos: [] };
// Estrés, cansancio y lesiones (v0.24): por semana, los 40 mejores por nivel (cansancio medio y si pasan de 50) y
// cuántos tienen estrés alto, están lesionados o en parate (la revisión completa: pruebas/revisiones/estres-lesiones.js).
const cuidadoStats = { cansancioMejores: [], mejoresArriba50: 0, mejoresContados: 0, estresAlto: [], lesionados: [], parate: [] };
function contarCuidado() {
  const activos = mundo.jugadores.filter((j) => !j.retirado);
  const mejores = [...activos].sort((a, b) => nivelGeneral(b) - nivelGeneral(a)).slice(0, 40);
  cuidadoStats.cansancioMejores.push(mejores.reduce((a, j) => a + j.estado.cansancio, 0) / mejores.length);
  cuidadoStats.mejoresArriba50 += mejores.filter((j) => j.estado.cansancio > 50).length;
  cuidadoStats.mejoresContados += mejores.length;
  cuidadoStats.estresAlto.push(activos.filter((j) => j.estado.estres > 70).length);
  cuidadoStats.lesionados.push(activos.filter((j) => j.estado.lesion).length);
  cuidadoStats.parate.push(activos.filter((j) => j.estado.parate).length);
}
function resumirCuidado() {
  const medio = (lista) => (lista.reduce((a, b) => a + b, 0) / (lista.length || 1)).toFixed(1);
  const todos = mundo.jugadores;
  const motivos = {};
  for (const j of todos) if (j.retirado && j.historial.motivoRetiro) motivos[j.historial.motivoRetiro] = (motivos[j.historial.motivoRetiro] ?? 0) + 1;
  const zonas = {};
  for (const j of todos) for (const [zona, n] of Object.entries(j.historial.lesionesPorZona ?? {})) zonas[zona] = (zonas[zona] ?? 0) + n;
  console.log(`Estrés y lesiones: los 40 mejores con cansancio medio ${medio(cuidadoStats.cansancioMejores)} (arriba de 50, ${(100 * cuidadoStats.mejoresArriba50 / (cuidadoStats.mejoresContados || 1)).toFixed(1)} % de las semanas); por semana, ${medio(cuidadoStats.estresAlto)} con estrés arriba de 70, ${medio(cuidadoStats.lesionados)} lesionados y ${medio(cuidadoStats.parate)} en parate; lesiones por zona ${JSON.stringify(zonas)}; retiros por lesión o por quemarse ${JSON.stringify(motivos)}`);
}
// Selección (v0.21): selectivos, torneos continentales (medallero argentino, países) y puntos promedio.
const seleccionStats = { selectivos: [], continentales: [], ms: [] };
// Europa (v0.23): residentes y chicos de medio año por año, concentraciones, series de argentinos en las ligas y tiempo
// de las semanas con jornada.
const europaStats = { anios: [], firmas: { temporada: 0, medioAnio: 0 }, concentraciones: new Map(), seriesConArgentinos: 0, vinieronAJugar: 0, ms: [] };
function contarWtt(cuadros, ms) {
  const completos = cuadros.filter((c) => c.completo);
  if (!completos.length) return;
  const singles = completos.filter((c) => c.prueba !== 'mixto');
  const mejor = (c) => Math.min(99, ...c.argentinos.map((a) => a.ronda ?? 99));
  wttStats.torneos.push({
    torneo: `${completos[0].nombre.split(',')[0]} ${completos[0].anio}`,
    cuadros: completos.length,
    partidos: completos.reduce((s, c) => s + (c.partidos ?? 0), 0),
    ms,
    'argentinos por cuadro': (singles.reduce((s, c) => s + c.argentinos.length, 0) / singles.length).toFixed(1),
    'títulos argentinos': completos.filter((c) => mejor(c) === 1).length,
    'finales y semis': completos.filter((c) => mejor(c) === 2 || mejor(c) === 3).length,
  });
}

function contarTmt(tmt, pases) {
  tmtStats.semanas++;
  tmtStats.inscriptos += tmt.inscriptos;
  for (const t of tmt.torneos) {
    tmtStats.cuadros++;
    tmtStats.jugadoresPorDivision[t.division] = (tmtStats.jugadoresPorDivision[t.division] ?? 0) + t.posiciones.length;
    tmtStats.cuadrosPorDivision[t.division] = (tmtStats.cuadrosPorDivision[t.division] ?? 0) + 1;
  }
  tmtStats.pases.push(...pases);
}
// W.O. y abandonos: por fecha, cuántos partidos se dieron por W.O. (por motivo) y cuántos se abandonaron.
// Liga de Equipos: equipos por categoría de cada semestre, series, W.O. de equipo y campeones.
const ligaStats = { semestres: [], series: 0, woEquipo: 0, msFechas: 0, fechas: 0, campeones: [] };
function contarLiga(liga, ms) {
  if (!liga) return;
  ligaStats.fechas++;
  ligaStats.msFechas += ms;
  ligaStats.series += liga.series.length;
  ligaStats.woEquipo += liga.series.filter((serie) => serie.wo !== null).length;
  ligaStats.campeones.push(...liga.campeones);
  if (mundo.liga.semestre !== ligaStats.semestres.at(-1)?.semestre) {
    ligaStats.semestres.push({ semestre: mundo.liga.semestre, ...Object.fromEntries(Object.entries(mundo.liga.categorias).map(([c, e]) => [c, `${e.equipos.length}/${(e.equipos.reduce((a, x) => a + x.jugadorIds.length, 0) / e.equipos.length).toFixed(1)}`])) });
  }
}

// Copa de Clubes: equipos por año, series, W.O., fogueos y podios.
const copaStats = { series: 0, woEquipo: 0, fogueos: 0, msFechas: 0, fechas: 0, anios: [] };
function contarCopa(copa, ms) {
  if (!copa) return;
  copaStats.fechas++;
  copaStats.msFechas += ms;
  copaStats.series += copa.series.length;
  copaStats.woEquipo += copa.series.filter((serie) => serie.wo !== null).length;
  copaStats.fogueos += copa.fogueos;
  if (copa.campeones.length) {
    const zonas = Object.entries(mundo.copa.zonas1).map(([z, zona]) => `${z} ${zona.equipoIds.length}`).join(', ');
    copaStats.anios.push({ año: mundo.copa.anio, equipos: mundo.copa.equipos.length, zonas, ...Object.fromEntries(copa.campeones.map((c) => [`llave ${c.llave}`, `${c.campeon} / ${c.subcampeon} / ${c.tercero ?? '-'}`])) });
  }
}

// Campeonato Argentino: por año, sede, competencias, partidos, títulos de FeTeMBA y Copa Challenger.
const nacionalStats = { anios: [], ultimo: null };
function contarNacional(nacional, ms) {
  if (!nacional) return;
  const jugadas = nacional.competencias.filter((c) => !c.noSeJugo);
  const titulos = (modalidad) => {
    const lista = jugadas.filter((c) => c.modalidad === modalidad);
    return `${lista.filter((c) => c.podio[0]?.afiliada === AFILIADA_DEL_MUNDO).length}/${lista.length}`;
  };
  nacionalStats.anios.push({
    año: mundo.anio, edición: `${nacional.edicion}º`, sede: AFILIADAS[nacional.sede].sigla,
    competencias: `${jugadas.length} (${nacional.competencias.length - jugadas.length} sin jugar)`, partidos: nacional.partidos, ms,
    'FeTeMBA individual': titulos('individual'), 'FeTeMBA equipos': titulos('equipos'), 'FeTeMBA dobles': titulos('dobles'),
    'Copa Challenger': nacional.copaChallenger.slice(0, 3).map((c) => `${AFILIADAS[c.afiliada].sigla} ${c.puntos}`).join(', '),
  });
  nacionalStats.ultimo = nacional;
}

// Torneos abiertos (Abierto de la República, Grand Prix y Challenger): por torneo, sede, inscriptos, partidos, títulos de
// FeTeMBA y cómo se jugó el Todo Competidor. Los Regionales, resumidos aparte.
const abiertoStats = { anios: [], ultimo: null, regionales: [] };
function contarAbierto(abierto, ms) {
  if (abierto.tipo === 'regionalAbierto') {
    const jugadas = abierto.competencias.filter((c) => !c.noSeJugo);
    const tc = abierto.competencias.find((c) => c.clave === 'honor');
    abiertoStats.regionales.push({
      torneo: abierto.nombre, inscriptos: abierto.inscriptos, 'de FeTeMBA': abierto.jugaron.length,
      competencias: `${jugadas.length} (${abierto.competencias.length - jugadas.length} sin jugar)`, 'TC caballeros': tc.inscriptos, partidos: abierto.partidos, ms,
    });
    return;
  }
  const jugadas = abierto.competencias.filter((c) => !c.noSeJugo);
  const titulos = (modalidad) => {
    const lista = jugadas.filter((c) => c.modalidad === modalidad);
    return `${lista.filter((c) => c.podio[0]?.afiliada === AFILIADA_DEL_MUNDO).length}/${lista.length}`;
  };
  const tc = abierto.competencias.find((c) => c.clave === 'honor');
  const enLlave = (llave) => tc.posiciones?.filter((p) => p.llave === llave).length ?? 0;
  abiertoStats.anios.push({
    torneo: abierto.nombre, sede: AFILIADAS[abierto.sede].sigla, inscriptos: abierto.inscriptos, competencias: `${jugadas.length} (${abierto.competencias.length - jugadas.length} sin jugar)`,
    partidos: abierto.partidos, ms, 'FeTeMBA individual': titulos('individual'), 'FeTeMBA dobles': titulos('dobles'),
    'TC caballeros (A/B/afuera)': `${tc.inscriptos} (${enLlave('A')}/${enLlave('B')}/${enLlave(null)})`,
    'bajas dobles TC': abierto.competencias.reduce((s, c) => s + (c.bajas ?? 0), 0),
  });
  if (abierto.tipo === 'abiertoRepublica') abiertoStats.ultimo = abierto;
}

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
    const { cortes, torneos, fechasJugadas, liga, copa, nacional, torneosAbiertos, tmt, pasesAFetemba, internacional, continentales, selectivos, europa } = avanzarSemanaMundo(mundo, azar);
    contarEuropa(europa, Date.now() - t0);
    exteriorStats.cuadros += internacional.filter((c) => !c.completo).length;
    contarWtt(internacional, Date.now() - t0);
    contarSeleccion(continentales, selectivos, Date.now() - t0);
    contarTmt(tmt, pasesAFetemba);
    contarLiga(liga, Date.now() - t0);
    contarCuidado();
    contarCopa(copa, Date.now() - t0);
    contarNacional(nacional, Date.now() - t0);
    for (const abierto of torneosAbiertos) contarAbierto(abierto, Date.now() - t0);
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
  exteriorStats.anios.push(resumirMundoExterior());
  europaStats.anios.push(resumirEuropa());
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
function resumirTmt() {
  const { semanas, inscriptos, cuadros, jugadoresPorDivision, cuadrosPorDivision, pases } = tmtStats;
  const totalJugadores = Object.values(jugadoresPorDivision).reduce((a, b) => a + b, 0);
  console.log(`TMT: ${(inscriptos / semanas).toFixed(0)} inscriptos por fin de semana, ${(cuadros / semanas).toFixed(1)} cuadros; inscripciones por división (real 2026: 1ra 4 %, 2da 8 %, 3ra 11 %, 4ta 14 %, 5ta 17 %, 6ta 15 %, 7ma 16 %, 8va 15 %):`);
  console.table(DIVISIONES_TMT.map((d) => ({
    división: NOMBRES_DIVISION_TMT[d],
    'parte de las inscripciones': `${((100 * (jugadoresPorDivision[d] ?? 0)) / totalJugadores).toFixed(0)} %`,
    'jugadores por cuadro': cuadrosPorDivision[d] ? (jugadoresPorDivision[d] / cuadrosPorDivision[d]).toFixed(1) : '-',
    'rating hoy (jugadores)': mundo.jugadores.filter((j) => !j.retirado && divisionTmt(j.tmt?.rating) === d && j.tmt.perfil).length,
    'nivel medio hoy': promedio(mundo.jugadores.filter((j) => !j.retirado && j.tmt?.perfil && divisionTmt(j.tmt.rating) === d).map(nivelGeneral)),
  })));
  const perfiles = {};
  for (const j of mundo.jugadores) if (!j.retirado) perfiles[j.tmt?.perfil ?? 'sin TMT'] = (perfiles[j.tmt?.perfil ?? 'sin TMT'] ?? 0) + 1;
  console.log(`Perfiles TMT hoy: ${JSON.stringify(perfiles)}`);
  console.log(`Pases a FeTeMBA: ${(pases.length / ANIOS).toFixed(1)} por año; edad media ${promedio(pases.map((p) => p.edad))}; rating medio ${promedio(pases.map((p) => p.rating))}; entran con ${promedio(pases.map((p) => p.puntos))} puntos en promedio (mín. ${Math.min(...pases.map((p) => p.puntos))}, máx. ${Math.max(...pases.map((p) => p.puntos))})`);
}

function promedio(lista) {
  return lista.length ? (lista.reduce((a, b) => a + b, 0) / lista.length).toFixed(1) : '-';
}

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
resumirCuidado();
resumirTmt();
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

// Campeonato Argentino y Abierto de la República: resumen por año, campeones del último y nivel por edad del
// mundo y de los padrones de las otras afiliadas (tienen que crecer parecido).
console.log('Campeonato Argentino por año');
console.table(nacionalStats.anios);
if (nacionalStats.ultimo) {
  const porId = new Map([...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((p) => p.jugadores)].map((j) => [j.id, j]));
  console.log(`Campeones individuales del ${nacionalStats.ultimo.edicion}º Campeonato Argentino:`);
  console.table(nacionalStats.ultimo.competencias.filter((c) => c.modalidad === 'individual' && !c.noSeJugo).map((c) => {
    const campeon = porId.get(c.podio[0].ids[0]);
    return { categoría: c.nombre, inscriptos: c.inscriptos, campeón: `${campeon.nombre} (${nivelGeneral(campeon).toFixed(0)}, ${AFILIADAS[c.podio[0].afiliada].sigla})` };
  }));
}
console.log('Torneos abiertos (Challenger, Grand Prix y Abierto de la República; los Regionales, más abajo)');
console.table(abiertoStats.anios);
if (abiertoStats.ultimo) {
  const porId = new Map([...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((p) => p.jugadores)].map((j) => [j.id, j]));
  const sigla = (a) => (a ? AFILIADAS[a].sigla : 'mixta');
  console.log(`Campeones del Abierto de la República ${abiertoStats.ultimo.anio}:`);
  console.table(abiertoStats.ultimo.competencias.filter((c) => !c.noSeJugo).map((c) => ({
    categoría: `${c.modalidad === 'individual' ? 'Individual' : 'Dobles'} ${c.nombre}`, inscriptos: c.inscriptos,
    campeón: `${c.podio[0].ids.map((id) => porId.get(id).nombre).join(' y ')} (${sigla(c.podio[0].afiliada)})`,
  })));
}
console.log('Regionales Abiertos de las otras afiliadas');
console.table(abiertoStats.regionales);

// Ranking Nacional al final de la prueba (planilla real de octubre 2026: de 13 a 302 rankeados por categoría; el
// primero, de 1000 a 1700 puntos; el décimo, de 250 a 1000).
{
  const porId = new Map([...mundo.jugadores, ...Object.values(mundo.padrones).flatMap((p) => p.jugadores)].map((j) => [j.id, j]));
  const afiliada = (id) => porId.get(id)?.afiliada ?? AFILIADA_DEL_MUNDO;
  const categorias = Object.keys(mundo.rankingNacional.tablas).sort();
  console.log(`Ranking Nacional (${mundo.rankingNacional.resultados.length} resultados en la grilla)`);
  console.table(categorias.filter((c) => !c.startsWith('parejas-')).map((c) => {
    const tabla = tablaDelRanking(mundo.rankingNacional, c);
    return {
      categoría: c, rankeados: tabla.length, '1º': tabla[0].total.toFixed(0), '10º': tabla[9]?.total.toFixed(0) ?? '-',
      'top 10 de FeTeMBA': tabla.slice(0, 10).filter((f) => afiliada(f.participante) === AFILIADA_DEL_MUNDO).length,
    };
  }));
  const parejas = categorias.filter((c) => c.startsWith('parejas-'));
  console.log(`Ranking de parejas Senior: ${parejas.length} categorías, ${parejas.reduce((s, c) => s + tablaDelRanking(mundo.rankingNacional, c).length, 0)} parejas`);
  const ratings = [...porId.values()].filter((j) => !j.retirado && j.ratingFatm !== null);
  const cuantil = (lista, q) => lista[Math.floor(q * (lista.length - 1))];
  const conRating = (filtro) => ratings.filter(filtro).map((j) => j.ratingFatm).sort((a, b) => a - b);
  console.log('Rating FATM (cuantiles 10/50/90 y máximo):');
  console.table([['menores de 19', (j) => j.edad < 19], ['19 a 39', (j) => j.edad >= 19 && j.edad < 40], ['40 o más', (j) => j.edad >= 40]].map(([tramo, filtro]) => {
    const lista = conRating(filtro);
    return { tramo, jugadores: lista.length, p10: cuantil(lista, 0.1), p50: cuantil(lista, 0.5), p90: cuantil(lista, 0.9), máximo: lista.at(-1) };
  }));
}

const tramoDeEdad = (e) => (e < 12 ? 'menos de 12' : e < 16 ? '12 a 15' : e < 20 ? '16 a 19' : e < 30 ? '20 a 29' : e < 45 ? '30 a 44' : '45 o más');
const nivelPorEdad = (jugadores) => {
  const tramos = {};
  for (const j of jugadores) if (!j.retirado) (tramos[tramoDeEdad(j.edad)] ??= []).push(nivelGeneral(j));
  return tramos;
};
const delMundo = nivelPorEdad(mundo.jugadores);
const deLosPadrones = nivelPorEdad(Object.values(mundo.padrones).flatMap((p) => p.jugadores));
console.log('Nivel medio por edad: mundo (FeTeMBA) y padrones de las otras afiliadas');
console.table(['menos de 12', '12 a 15', '16 a 19', '20 a 29', '30 a 44', '45 o más'].map((t) => ({ edad: t, mundo: promedio(delMundo[t] ?? []), padrones: promedio(deLosPadrones[t] ?? []) })));

// Liga de Equipos. Lista real del 2° semestre 2026 (equipos de Honor a 8va): 14/24/19/20/20/30/38/39/62,
// con un mundo más grande que el del juego: se compara la forma, no la cantidad.
console.log('Liga de Equipos: equipos/jugadores por equipo de cada categoría, por semestre');
console.table(ligaStats.semestres);
console.log(`Liga: ${ligaStats.series} series, ${ligaStats.woEquipo} W.O. de equipo; ${ligaStats.fechas} fechas, ${(ligaStats.msFechas / Math.max(1, ligaStats.fechas)).toFixed(0)} ms por semana con Liga`);
console.log('Campeones de la Liga (último semestre):');
console.table(ligaStats.campeones.slice(-9).map((c) => ({ categoría: c.categoria, campeón: c.campeon, subcampeón: c.subcampeon, tercero: c.tercero ?? '-' })));

// Copa de Clubes (podio de cada llave: campeón / subcampeón / tercero).
console.log('Copa de Clubes por año');
console.table(copaStats.anios);
console.log(`Copa: ${copaStats.series} series, ${copaStats.woEquipo} W.O. de equipo, ${copaStats.fogueos} partidos de fogueo; ${(copaStats.msFechas / Math.max(1, copaStats.fechas)).toFixed(0)} ms por semana con Copa`);

// Mundo exterior (v0.20): ranking mundial, argentinos afuera, reputación y seguidores.
function resumirMundoExterior() {
  const porId = new Map(todosLosJugadores(mundo).map((j) => [j.id, j]));
  const nivel = (j) => (j.liviano ? j.nivel : nivelGeneral(j));
  const fila = { año: mundo.anio - 1 };
  for (const sexo of ['m', 'f']) {
    const tabla = tablaMundial(mundo.internacional.ranking, 'mayores', sexo).map((f, i) => ({ puesto: i + 1, j: porId.get(f.id) }));
    const delPais = (pais) => tabla.filter((x) => (x.j.pais ?? 'argentina') === pais);
    fila[`argentinos ${sexo} (puesto, nivel)`] = delPais('argentina').slice(0, 2).map((x) => `${x.puesto}, ${nivel(x.j).toFixed(0)}`).join(' | ') || '-';
    if (sexo === 'm') {
      const brasil = delPais('brasil')[0];
      fila['1º de Brasil m'] = brasil ? `${brasil.puesto}, ${nivel(brasil.j).toFixed(0)}` : '-';
    }
    fila[`rankeados ${sexo}`] = tabla.length;
  }
  return fila;
}
// Europa (v0.23).
function contarEuropa(europa, ms) {
  for (const f of europa.mercado.firmaron) europaStats.firmas[f.tipo] += 1;
  if (europa.concentracion) europaStats.concentraciones.set(europa.concentracion.clave, { concentración: `${europa.concentracion.nombre} ${europa.concentracion.anio}`, semanas: `${europa.concentracion.desde}-${europa.concentracion.hasta}`, fueron: europa.concentracion.ids.length, 'no fueron': europa.concentracion.rechazaron.length });
  const series = europa.ligas.flatMap((l) => l.series);
  europaStats.seriesConArgentinos += series.filter((x) => x.argentinos.length).length;
  europaStats.vinieronAJugar += europa.volvieronAEuropa.length;
  if (europa.ligas.length) europaStats.ms.push(ms);
}
function resumirEuropa() {
  const argentinos = todosLosJugadores(mundo).filter((j) => !j.retirado && !j.pais && !j.liviano);
  const residentes = argentinos.filter((j) => j.residencia?.tipo === 'temporada');
  const chicos = argentinos.filter((j) => j.residencia?.tipo === 'medioAnio');
  const enMirandela = argentinos.filter((j) => !j.residencia && j.afiliada === undefined && j.historial.seriesEnEuropa);
  const ultimas = mundo.internacional.europa.historial.at(-1);
  return {
    año: mundo.anio - 1,
    'residentes (edad/nivel/rama)': residentes.map((j) => `${j.edad}/${nivelGeneral(j).toFixed(0)}/${j.sexo}`).join(' ') || '-',
    'chicos de medio año': chicos.length,
    'jugaron en Europa y volvieron': enMirandela.length,
    'campeones argentinos': ultimas ? ultimas.divisiones.filter((d) => d.argentinosCampeones.length).map((d) => d.nombre).join(', ') || '-' : '-',
  };
}
// Selección (v0.21).
function contarSeleccion(continentales, selectivos, ms) {
  if (continentales.length || selectivos.length) seleccionStats.ms.push(ms);
  const porId = new Map(todosLosJugadores(mundo).map((j) => [j.id, j]));
  const nivel = (id) => (porId.get(id) ? nivelGeneral(porId.get(id)).toFixed(0) : '?');
  for (const s of selectivos) {
    seleccionStats.selectivos.push({
      selectivo: s.nombre, directos: s.directos.length, convocados: s.convocados.length, jugados: s.selectivos.length,
      'titulares (nivel)': s.titulares.map(nivel).join(' '), 'suplentes (nivel)': s.suplentes.map(nivel).join(' '),
      'puntos (1º..)': s.puntos.slice(0, 5).map((p) => p.puntos).join(' '),
    });
  }
  for (const c of continentales) {
    const arg = c.medallero.find((m) => m.pais === 'argentina') ?? { oro: 0, plata: 0, bronce: 0 };
    const paises = new Set(c.medallero.map((m) => m.pais));
    seleccionStats.continentales.push({
      torneo: c.nombre, viajaron: c.viajaron.length, partidos: c.partidos, 'países con medalla': paises.size,
      'primero': c.medallero[0]?.pais ?? '-', 'Argentina (O-P-B)': `${arg.oro}-${arg.plata}-${arg.bronce}`,
    });
  }
}
console.log('Selectivos (titulares y suplentes con su nivel; puntos de los 5 primeros)');
console.table(seleccionStats.selectivos.slice(-10));
console.log('Torneos continentales');
console.table(seleccionStats.continentales);
{
  const promedios = mundo.rankingNacional.resultados.filter((r) => r.promedio).length;
  const pases = Object.values(mundo.internacional.seleccion.pasesDirectos).flatMap((p) => Object.values(p)).flat().length;
  const ms = seleccionStats.ms;
  console.log(`Puntos promedio vigentes: ${promedios}; pases directos guardados: ${pases}; ${ms.length} semanas con Selección, ${(ms.reduce((s, x) => s + x, 0) / Math.max(1, ms.length)).toFixed(0)} ms por semana`);
}
console.log(`Europa (Mirandela y ligas): ${europaStats.firmas.temporada} contratos por temporada y ${europaStats.firmas.medioAnio} chicos de medio año en ${ANIOS} años; ${europaStats.seriesConArgentinos} series con argentinos; ${europaStats.vinieronAJugar} viajes de residentes a jugar el Campeonato Argentino o un selectivo; ${(europaStats.ms.reduce((s, x) => s + x, 0) / Math.max(1, europaStats.ms.length)).toFixed(0)} ms por semana con jornada`);
console.table(europaStats.anios);
console.log('Concentraciones en Mirandela');
console.table([...europaStats.concentraciones.values()]);
{
  const ultima = mundo.internacional.europa.historial.at(-1);
  if (ultima) {
    console.log(`Campeones de Europa ${ultima.temporada}:`);
    console.table(ultima.divisiones.map((d) => ({ división: d.nombre, campeón: d.campeon, 'último': d.tabla.at(-1), argentinos: d.argentinosCampeones.length })));
  }
}
console.log('WTT juveniles en Argentina (partido por partido)');
console.table(wttStats.torneos);
console.log(`Mundo exterior: ${exteriorStats.cuadros} cuadros resumidos (${(exteriorStats.cuadros / Math.max(1, semanas)).toFixed(1)} por semana)`);
console.table(exteriorStats.anios);
{
  const porId = new Map(todosLosJugadores(mundo).map((j) => [j.id, j]));
  for (const sexo of ['m', 'f']) {
    console.log(`Ranking mundial ${sexo === 'm' ? 'masculino' : 'femenino'}: los 5 primeros`);
    console.table(tablaMundial(mundo.internacional.ranking, 'mayores', sexo).slice(0, 5).map((f, i) => {
      const j = porId.get(f.id);
      return { puesto: i + 1, país: j.pais ?? 'argentina', edad: j.edad, nivel: (j.liviano ? j.nivel : nivelGeneral(j)).toFixed(1), puntos: f.puntos, reputación: j.reputacion.valores.internacional, seguidores: j.seguidores };
    }));
  }
  const activos = todosLosJugadores(mundo).filter((j) => !j.retirado);
  const argentinos = activos.filter((j) => !j.pais && !j.liviano);
  console.log('Reputación (0 a 100) y seguidores: el 1º, el 10º y el 100º de cada ámbito (todos) y de los argentinos');
  const puestoDe = (lista, k) => lista[Math.min(k, lista.length) - 1];
  console.table(['local', 'nacional', 'internacional', 'seguidores'].map((ambito) => {
    const valor = (j) => (ambito === 'seguidores' ? j.seguidores : j.reputacion.valores[ambito]);
    const todos = activos.map(valor).sort((a, b) => b - a);
    const arg = argentinos.map(valor).sort((a, b) => b - a);
    return { ámbito: ambito, '1º': puestoDe(todos, 1), '10º': puestoDe(todos, 10), '100º': puestoDe(todos, 100), '1º argentino': puestoDe(arg, 1), '10º argentino': puestoDe(arg, 10), '100º argentino': puestoDe(arg, 100) };
  }));
}
