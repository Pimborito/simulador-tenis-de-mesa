// El peloteo de ejemplo: un punto como los del cuaderno con lo elegido, de principio a fin.

import { cargar, tocar } from './sonidos.js';

const esperar = (ms, corte) => new Promise((si) => { const t = setTimeout(si, ms); corte.addEventListener('abort', () => { clearTimeout(t); si(); }, { once: true }); });
const VUELOS = [340, 380, 420, 330, 460, 520]; // lo que tarda cada trazo, en ms: los últimos son los que aprietan

/**
 * @param {Record<string, string|null>} elegidos la opción de cada grupo, o null si no suena nada @param {(que: string) => void} contar lo que está pasando
 * @param {AbortSignal} corte para pararlo antes
 */
export async function peloteo(elegidos, contar, corte) {
  const con = (grupo, op) => elegidos[grupo] && tocar(grupo, elegidos[grupo], op); await Promise.all(Object.entries(elegidos).map(([g, o]) => o && cargar(g, o)));
  const espera = (ms) => esperar(ms, corte); const sigue = () => !corte.aborted; const suenan = []; let corazon = null;
  const punto = async (gano, tenso) => {
    contar(tenso ? 'Punto de partido: la gente se calla' : 'Un punto común');
    if (tenso) { const latir = () => con('corazon', { fuerza: 0.8 }); latir(); corazon = setInterval(latir, 800); await espera(1700); }
    for (const [i, ms] of VUELOS.entries()) {
      if (!sigue()) return; const dura = ms * (tenso ? 1.7 : 1); con('pelota', { tipo: 'paleta', fuerza: 0.5 }); con('lapiz', { dura: dura / 1000, fuerza: 0.9 }); await espera(dura);
      if (!sigue()) return; if (i < VUELOS.length - 1) { con('pelota', { tipo: 'mesa', fuerza: 0.4 }); await espera(tenso ? 330 : 210); }
    }
    clearInterval(corazon); if (!sigue()) return; contar(gano ? 'Lo ganaste' : 'Lo perdiste'); con(gano ? 'gano' : 'pierdo', { fuerza: 0.9 }); await espera(gano ? 3000 : 2100);
  };
  try {
    contar('Se abre la hoja'); con('hoja'); await espera(1100); let fondo = await con('fondo', { repite: true, fuerza: 0.55 }); suenan.push(fondo); await espera(1200);
    await punto(false, false); if (!sigue()) return; contar('El profe pide minuto'); con('papel'); await espera(1900); if (!sigue()) return;
    fondo.parar(); fondo = await con('fondo', { repite: true, fuerza: 0.06 }); suenan.push(fondo); await punto(true, true);
  } finally { clearInterval(corazon); for (const s of suenan) s.parar(); }
}
