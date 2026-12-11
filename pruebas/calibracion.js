// Prueba de calibración del motor de partido.
// Metas (registro del proyecto, 10/12/2026): cuánto gana el de más nivel (mejor de 5) según la diferencia:
// 0 a 5 → 55 a 60 %, 5 a 10 → 70 %, 10 a 15 → 90 a 93 %, 15 a 20 → 96 a 97 %, 20 o más → 99 % o más.
// Dobles: con la diferencia de nivel promedio entre parejas debería pasar algo parecido; la pareja zurdo
// y diestro y el entendimiento tienen que notarse sin decidir los partidos solos.
// Cima de la escala (escala extendida, 11/12/2026): por encima de 100 la diferencia tiene que pesar igual, y la
// figura de Brasil (unos 105) tiene que ganarle más del 90 % al mejor argentino (unos 92). Al lado, lo que da el
// torneo resumido (PROBABILIDAD_POR_DIFERENCIA), que tiene que parecerse a lo que da el motor.
// Uso: node pruebas/calibracion.js [partidosPorFila]

import { crearAzar } from '../engine/azar.js';
import { crearJugador, nivelGeneral } from '../engine/jugador.js';
import { jugarPartido, jugarPartidoDobles } from '../engine/partido/partido.js';
import { DOBLES } from '../data/dobles.js';
import { CLAVES_ATRIBUTOS, ATRIBUTOS, ESTILOS } from '../data/atributos.js';
import { probabilidadDeGanar } from '../engine/internacional/torneoResumido.js';

const PARTIDOS = Number(process.argv[2] ?? 2000);
const azar = crearAzar(12345);

function clonar(j) {
  return structuredClone(j);
}

function jugadorBase(nivel, estilo = 'allround') {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
}

/**
 * Prodigio de 14 años con el mismo nivel general que un adulto: le faltan físico y algo de cabeza,
 * y lo compensa con técnica y táctica (registro: decisión del techo por madurez y la precocidad).
 */
function prodigio(nivel, estilo = 'allround') {
  const j = jugadorBase(nivel, estilo);
  j.edad = 14;
  const faltan = { fisica: 18, mental: 6 };
  const pesos = ESTILOS[estilo].pesos;
  let deficit = 0;
  let pesoResto = 0;
  for (const c of CLAVES_ATRIBUTOS) {
    const falta = faltan[ATRIBUTOS[c].madurez];
    if (falta) { j.atributos[c] = nivel - falta; deficit += falta * pesos[c]; } else pesoResto += pesos[c];
  }
  for (const c of CLAVES_ATRIBUTOS) if (!faltan[ATRIBUTOS[c].madurez]) j.atributos[c] = nivel + deficit / pesoResto;
  return j;
}

function fila(nivel, diferencia, estiloA = 'allround', estiloB = 'allround', { aProdigio = false, mejorDe = 5 } = {}) {
  const a = aProdigio ? prodigio(nivel + diferencia, estiloA) : jugadorBase(nivel + diferencia, estiloA);
  const b = jugadorBase(nivel, estiloB);
  let ganaA = 0;
  let golpes = 0;
  let puntos = 0;
  let ganadores = 0;
  let errores = 0;
  for (let i = 0; i < PARTIDOS; i++) {
    const r = jugarPartido({ jugadorA: clonar(a), jugadorB: clonar(b), azar, mejorDe });
    if (r.ganador === 0) ganaA++;
    for (const e of r.estadisticas) { ganadores += e.ganadores; errores += e.erroresNoForzados; }
    puntos += r.estadisticas[0].puntos + r.estadisticas[1].puntos;
    golpes += r.estadisticas[0].golpesTotales;
  }
  return {
    'nivel B': nivel,
    'dif.': `+${diferencia}`,
    estilos: `${aProdigio ? 'prodigio ' : ''}${estiloA} vs ${estiloB}`,
    'gana A %': ((ganaA / PARTIDOS) * 100).toFixed(1),
    'golpes/punto': (golpes / puntos).toFixed(2),
    'ganadores %': ((ganadores / puntos) * 100).toFixed(0),
  };
}

const filas = [];
for (const nivel of [30, 50, 70]) {
  for (const dif of [0, 5, 10, 15, 20, 25]) filas.push(fila(nivel, dif));
}
filas.push(fila(50, 0, 'atacante', 'defensor'));
filas.push(fila(50, 0, 'defensor', 'atacante'));
// Prodigio con el mismo nivel general que un adulto (debería rondar el 50 %).
for (const nivel of [60, 75]) filas.push(fila(nivel, 0, 'allround', 'allround', { aProdigio: true }));
console.log(`Calibración del partido (${PARTIDOS} partidos por fila, mejor de 5)`);
console.table(filas);

// --- Dobles ---

/** Pareja de dos jugadores del mismo nivel. manos: ['diestra', 'zurda']; partidosJuntos: entendimiento. */
function pareja(nivel, { manos = ['diestra', 'diestra'], partidosJuntos = 0 } = {}) {
  const [a, b] = manos.map((mano) => ({ ...jugadorBase(nivel), mano }));
  a.parejas = { [b.id]: partidosJuntos };
  b.parejas = { [a.id]: partidosJuntos };
  return [a, b];
}

function filaDobles(nivel, diferencia, descripcion, opcionesA = {}, opcionesB = {}) {
  const a = pareja(nivel + diferencia, opcionesA);
  const b = pareja(nivel, opcionesB);
  let ganaA = 0;
  let golpes = 0;
  let puntos = 0;
  for (let i = 0; i < PARTIDOS; i++) {
    const r = jugarPartidoDobles({ parejaA: a.map(clonar), parejaB: b.map(clonar), azar });
    if (r.ganador === 0) ganaA++;
    puntos += r.estadisticas[0].puntos + r.estadisticas[1].puntos;
    golpes += r.estadisticas[0].golpesTotales;
  }
  return {
    'nivel B': nivel,
    'dif.': `+${diferencia}`,
    pareja: descripcion,
    'gana A %': ((ganaA / PARTIDOS) * 100).toFixed(1),
    'golpes/punto': (golpes / puntos).toFixed(2),
  };
}

const zurdoDiestro = { manos: ['diestra', 'zurda'] };
const entendidos = { partidosJuntos: DOBLES.partidosParaEntendimientoMaximo };
const filasDobles = [];
for (const dif of [0, 5, 10, 15, 20]) filasDobles.push(filaDobles(50, dif, 'diestros vs diestros'));
filasDobles.push(filaDobles(50, 0, 'zurdo y diestro vs diestros', zurdoDiestro));
filasDobles.push(filaDobles(50, 0, 'entendimiento máximo vs nuevos', entendidos));
filasDobles.push(filaDobles(50, 0, 'zurdo y diestro, entendidos vs nuevos', { ...zurdoDiestro, ...entendidos }));
filasDobles.push(filaDobles(50, 5, 'diestros nuevos vs zurdo y diestro entendidos', {}, { ...zurdoDiestro, ...entendidos }));
console.log(`Calibración de dobles (${PARTIDOS} partidos por fila, mejor de 5)`);
console.table(filasDobles);

// --- Cima de la escala (mundo exterior) ---
const filasCima = [];
for (const mejorDe of [5, 7]) {
  for (const dif of [0, 4, 8, 13, 16]) {
    const f = fila(92, dif, 'allround', 'allround', { mejorDe });
    filasCima.push({ 'nivel B': f['nivel B'], 'dif.': f['dif.'], 'mejor de': mejorDe, 'gana A %': f['gana A %'], 'resumido %': (probabilidadDeGanar(92 + dif, 92) * 100).toFixed(1) });
  }
}
console.log(`Cima de la escala (${PARTIDOS} partidos por fila; la figura de Brasil contra el mejor argentino es +13)`);
console.table(filasCima);
