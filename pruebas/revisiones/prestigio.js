// Revisión del prestigio del entrenador (v0.136.0): hasta PRESTIGIO.sumaEnteroHasta cada logro suma entero y de ahí para arriba cada vez menos (engine/entrenador/prestigio.js).
// Uso: node pruebas/revisiones/prestigio.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Al final muestra en cuánto se estaciona según lo que junta por semana.
import { readFileSync, readdirSync } from 'node:fs';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { loQueSube, sumarPrestigio } from '../../engine/entrenador/prestigio.js';
import { organizarTmt, prestigioDelTmt } from '../../engine/entrenador/negocios.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { crearJuego } from '../../api/juego.js';
import { PRESTIGIO } from '../../data/entrenador.js';
import { REDES, SPONSORS_DEL_ENTRENADOR } from '../../data/redes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const igual = (a, b) => Math.abs(a - b) < 1e-9;
const DESDE = PRESTIGIO.sumaEnteroHasta;
const con = (prestigio, ...puntos) => { const e = { prestigio }; for (const p of puntos) sumarPrestigio(e, p); return e.prestigio; };

console.log('1. La cuenta');
verificar([0, 12, DESDE - 4].every((p) => igual(loQueSube(p, 4), 4)), `hasta ${DESDE} suma entero`);
verificar(Math.abs(loQueSube((100 + DESDE) / 2, 0.01) / 0.01 - 0.5) < 0.001, `en ${(100 + DESDE) / 2} suma la mitad`);
verificar([DESDE, 70, 80, 90, 99].every((p, i, lista) => !i || loQueSube(p, 4) < loQueSube(lista[i - 1], 4)), 'cuanto más arriba, menos');
verificar(igual(con(DESDE - 1, 4), con(DESDE - 1, 0.5, 2, 1.5)) && igual(con(80, 3, 1), con(80, 1, 3)), 'da igual sumar todo junto o de a partes, y en qué orden');
verificar(con(99, 500) <= 100 && con(100, 4) === 100 && con(100, -1) === 99, 'nunca pasa de 100, y el que ya estaba en 100 sigue desde ahí');
verificar(con(90, -0.5) === 89.5 && con(0.1, -2) === 0 && con(90, 0) === 90, 'lo que resta, resta entero y no baja de 0');
verificar(igual(sumarPrestigio({ prestigio: 80 }, 4), loQueSube(80, 4)), 'dice lo que sumó de verdad');

console.log('2. Todo pasa por ahí');
{
  const archivos = readdirSync('engine', { recursive: true }).filter((a) => a.endsWith('.js')).map((a) => `engine/${a}`);
  const aMano = archivos.filter((a) => a !== 'engine/entrenador/prestigio.js' && /entrenador\.prestigio\s*(\+=|-=|=(?!=))/.test(readFileSync(a, 'utf8')));
  verificar(!aMano.length, `nadie más cambia el prestigio a mano${aMano.length ? `: ${aMano}` : ''}`);
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  p.entrenador.prestigio = 80;
  const { prestigioPorTorneo } = crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'negocios' }).datos.tmt;
  organizarTmt(p, alumnosDelEntrenador(p.mundo, p.entrenador));
  const sumo = p.entrenador.prestigio - 80;
  verificar(sumo > 0 && sumo < prestigioDelTmt(p) && Math.abs(sumo - prestigioPorTorneo) < 0.01, `la pantalla de negocios dice lo que suma el torneo propio con 80 de prestigio: ${prestigioPorTorneo}`);
}

console.log('3. A cuánto se llega');
{
  const seEstaciona = (porSemana) => { const e = { prestigio: 0 }; for (let s = 0; s < 3000; s++) { sumarPrestigio(e, porSemana); e.prestigio *= 1 - PRESTIGIO.bajaPorSemana; } return e.prestigio; };
  const casos = [0.2, 0.5, 1, 2, 4].map((n) => [n, seEstaciona(n)]);
  console.log(`   juntando por semana: ${casos.map(([n, p]) => `${String(n).replace('.', ',')} → ${Math.round(p)}`).join(', ')}`);
  verificar(casos[1][1] > 65 && casos[2][1] < 88 && casos.at(-1)[1] < 97, 'un buen entrenador queda entre 65 y 88, y ni el que gana todo se queda en 100');
  const pide = SPONSORS_DEL_ENTRENADOR.escalones.marcaGlobal.fama / REDES.entrenador.famaPorPrestigio;
  verificar(Math.round(pide) === 70, `las marcas globales lo buscan desde ${Math.round(pide)}`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
