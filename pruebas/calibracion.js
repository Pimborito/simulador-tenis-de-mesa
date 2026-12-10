// Prueba de calibración del motor de partido.
// Meta (registro del proyecto): 10 puntos de nivel de diferencia ≈ 75% de victorias (mejor de 5).
// Uso: node pruebas/calibracion.js [partidosPorFila]

import { crearAzar } from '../engine/azar.js';
import { crearJugador } from '../engine/jugador.js';
import { jugarPartido } from '../engine/partido/partido.js';
import { CLAVES_ATRIBUTOS } from '../data/atributos.js';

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

function fila(nivel, diferencia, estiloA = 'allround', estiloB = 'allround') {
  const a = jugadorBase(nivel + diferencia, estiloA);
  const b = jugadorBase(nivel, estiloB);
  let ganaA = 0;
  let golpes = 0;
  let puntos = 0;
  let ganadores = 0;
  let errores = 0;
  for (let i = 0; i < PARTIDOS; i++) {
    const r = jugarPartido({ jugadorA: clonar(a), jugadorB: clonar(b), azar });
    if (r.ganador === 0) ganaA++;
    for (const e of r.estadisticas) { ganadores += e.ganadores; errores += e.erroresNoForzados; }
    puntos += r.estadisticas[0].puntos + r.estadisticas[1].puntos;
    golpes += r.estadisticas[0].golpesTotales;
  }
  return {
    'nivel B': nivel,
    'dif.': `+${diferencia}`,
    estilos: `${estiloA} vs ${estiloB}`,
    'gana A %': ((ganaA / PARTIDOS) * 100).toFixed(1),
    'golpes/punto': (golpes / puntos).toFixed(2),
    'ganadores %': ((ganadores / puntos) * 100).toFixed(0),
  };
}

const filas = [];
for (const nivel of [30, 50, 70]) {
  for (const dif of [0, 5, 10, 20]) filas.push(fila(nivel, dif));
}
filas.push(fila(50, 0, 'atacante', 'defensor'));
filas.push(fila(50, 0, 'defensor', 'atacante'));
console.log(`Calibración del partido (${PARTIDOS} partidos por fila, mejor de 5)`);
console.table(filas);
