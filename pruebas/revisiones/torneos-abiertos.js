// Revisión de los torneos abiertos de la FATM (Abierto, Grand Prix, Challenger) en un año: inscriptos, partidos,
// tiempo y que nadie juegue el torneo y la Liga la misma semana.
// Uso: node pruebas/revisiones/torneos-abiertos.js [semilla] (en ambos: siempre 0)

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { argumento } from './comun.js';

const azar = crearAzar(argumento(0, 7));
const mundo = crearMundo({ azar });
for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
  const semana = mundo.semana;
  const inicio = Date.now();
  const r = avanzarSemanaMundo(mundo, azar, {});
  const ms = Date.now() - inicio;
  const liga = r.liga ? [...r.liga.jugaron] : [];
  for (const a of r.torneosAbiertos.filter((t) => t.tipo !== 'regionalAbierto')) {
    const enAmbos = liga.filter((id) => a.jugaron.includes(id)).length;
    console.log(`sem ${semana} ${a.nombre}: inscriptos ${a.inscriptos}, partidos ${a.partidos}, ${ms} ms; Liga esa semana: ${liga.length} jugaron, en ambos: ${enAmbos}`);
  }
}
