// Trabajador de la prueba de rendimiento: corre el motor real en segundo plano (Web Worker) para que la
// pantalla no se congele. Recibe { tamanios, semilla } y por cada tamaño de mundo simula un año entero,
// midiendo cuánto tarda cada tipo de semana y cuánto pesaría la partida guardada.

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, avanzarSemanaMundo } from '../../engine/mundo.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenIndexedDB } from '../../guardado/almacen.js';

const ahora = () => performance.now();

/** Clasifica la semana según lo que se jugó: la de Grand Slam pesa más que todas. */
function tipoDeSemana(fechasJugadas) {
  if (fechasJugadas.some((f) => f.tipo === 'grandSlam')) return 'grandSlam';
  if (fechasJugadas.length) return 'superSerie';
  return 'normal';
}

function medirMundo(tamanio, semilla) {
  const azar = crearAzar(semilla);
  const t0 = ahora();
  const mundo = crearMundo({ azar, cantidadJugadores: tamanio });
  const msCrear = ahora() - t0;

  const tiempos = { normal: [], superSerie: [], grandSlam: [] };
  const inicioAnio = ahora();
  for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
    const t = ahora();
    const { fechasJugadas } = avanzarSemanaMundo(mundo, azar);
    tiempos[tipoDeSemana(fechasJugadas)].push(ahora() - t);
    if (s % 4 === 3) self.postMessage({ tipo: 'avance', tamanio, semana: s + 1, total: SEMANAS_POR_ANIO });
  }
  const msAnio = ahora() - inicioAnio;

  const tg = ahora();
  const guardado = JSON.stringify(mundo);
  const msGuardar = ahora() - tg;

  const promedio = (lista) => (lista.length ? lista.reduce((s, x) => s + x, 0) / lista.length : null);
  const maximo = (lista) => (lista.length ? Math.max(...lista) : null);
  return {
    tamanio,
    activos: mundo.jugadores.filter((j) => !j.retirado).length,
    rankeados: mundo.jugadores.filter((j) => !j.retirado && !j.federacion.inactivo).length,
    msCrear,
    msSemanaNormal: promedio(tiempos.normal),
    msSuperSerie: promedio(tiempos.superSerie),
    msSuperSerieMax: maximo(tiempos.superSerie),
    msGrandSlam: promedio(tiempos.grandSlam),
    msGrandSlamMax: maximo(tiempos.grandSlam),
    msAnio,
    kbGuardado: guardado.length / 1024,
    msGuardar,
  };
}

/**
 * Mide el guardado de verdad: una partida completa (mundo de 800 y el usuario) guardada en IndexedDB, con y sin gzip,
 * cargada de nuevo y borrada. La base es de prueba y se borra al terminar.
 */
async function medirGuardado(semilla) {
  const nombreBase = `rendimiento-guardado-${Date.now()}`;
  const partida = crearPartida({ semilla, arranque: 'deAdolescente' });
  const resultado = {};
  for (const [clave, comprimir] of [['sinGzip', false], ['conGzip', true]]) {
    const guardado = crearGuardado({ almacen: crearAlmacenIndexedDB(`${nombreBase}-${clave}`), comprimir });
    let t = ahora();
    const { bytes } = await guardado.guardarEn('manual1', partida);
    const msGuardar = ahora() - t;
    t = ahora();
    await guardado.cargar('manual1');
    resultado[clave] = { kb: bytes / 1024, msGuardar, msCargar: ahora() - t };
    indexedDB.deleteDatabase(`${nombreBase}-${clave}`);
  }
  return resultado;
}

self.onmessage = async ({ data }) => {
  const { tamanios, semilla } = data;
  try {
    for (const tamanio of tamanios) {
      self.postMessage({ tipo: 'resultado', resultado: medirMundo(tamanio, semilla) });
    }
    self.postMessage({ tipo: 'guardado', resultado: await medirGuardado(semilla) });
    self.postMessage({ tipo: 'fin' });
  } catch (error) {
    self.postMessage({ tipo: 'error', mensaje: `${error.message}\n${error.stack ?? ''}` });
  }
};
