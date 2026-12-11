// Revisión de los WTT en un año sin usuario: los juveniles en Argentina se juegan partido por partido (cuadros,
// partidos, tiempo, campeones, argentinos) y los demás de América, resumidos con los argentinos de la Selección.
// Uso: node pruebas/revisiones/wtt-locales.js [semilla]

import { crearAzar } from '../../engine/azar.js';
import { crearMundo, avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { argumento } from './comun.js';

const azar = crearAzar(argumento(0, 5));
const mundo = crearMundo({ azar });
const mejorRonda = (c) => Math.min(...c.argentinos.map((a) => a.ronda ?? 99));
for (let s = 0; s < SEMANAS_POR_ANIO; s++) {
  const semana = mundo.semana;
  const inicio = Date.now();
  const r = avanzarSemanaMundo(mundo, azar, {});
  const ms = Date.now() - inicio;
  const completos = r.internacional.filter((c) => c.completo);
  if (completos.length) {
    console.log(`sem ${semana}: ${ms} ms, ${completos.length} cuadros completos, ${completos.reduce((t, c) => t + (c.partidos ?? 0), 0)} partidos`);
    for (const c of completos) {
      const campeon = c.campeon?.pais ?? c.podio?.[0]?.afiliada;
      console.log(`   ${c.nombre}: ${c.inscriptos} inscriptos; campeón ${campeon}; argentinos ${c.argentinos.length}, mejor ronda ${mejorRonda(c)}`);
    }
  }
  for (const c of r.internacional) {
    if (!c.completo && c.argentinos.length && /Buenos Aires|Asunción|Río|Caracas|Cuenca|Montería|Mississauga|Smash|São José/.test(c.nombre)) {
      console.log(`   resumido ${c.nombre}: ${c.inscriptos} inscriptos; rondas de los argentinos ${c.argentinos.map((a) => a.ronda).join(',')}`);
    }
  }
}
