// Revisión de la cabeza bajo presión (v0.64.1, etapa D paso 5): en los puntos importantes la IA con la cabeza débil se tienta y elige más
// los golpes de riesgo; con la cabeza fría juega lo de siempre.
// Mira: (1) qué es un punto importante, (2) cuánto se tienta cada cabeza, (3) cómo se mueven los pesos (y que el motor rápido no cambia),
// (4) que en los partidos del usuario el que tiene la cabeza débil de verdad elige golpes más arriesgados en los puntos importantes y no en los
// demás, (5) que el efecto es chico: no cambia mucho quién gana, (6) que es determinista.
// Uso: node pruebas/revisiones/presion.js
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { esPuntoImportante, tentacionBajoPresion, aplicarPresion } from '../../engine/partido/presion.js';
import { PRESION } from '../../data/adaptacionIA.js';
import { SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const catalogoDe = { saque: SAQUES_DETALLADOS, recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };

function jugador(azar, cabeza, { usuario = true, estilo = 'allround' } = {}) {
  const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = 60;
  j.atributos.cabeza = cabeza;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  if (usuario) j.esNpc = false;
  return j;
}

console.log('1. Qué es un punto importante');
verificar(esPuntoImportante({ marcador: [10, 3], puntoClave: false }) && esPuntoImportante({ marcador: [4, 10], puntoClave: false }), 'un punto de set es importante con la ventaja que sea');
verificar(!esPuntoImportante({ marcador: [5, 5], puntoClave: false }) && !esPuntoImportante({ marcador: [9, 7], puntoClave: false }), 'uno del medio del set no lo es');
verificar(esPuntoImportante({ marcador: [9, 9], puntoClave: true }) && esPuntoImportante({ marcador: [8, 8], puntoClave: true }), 'los puntos clave del motor sí');

console.log('\n2. Cuánto se tienta cada cabeza');
const az = crearAzar(3);
const debil = jugador(az, 10), media = jugador(az, 50), fria = jugador(az, 100);
const importante = { marcador: [10, 9], puntoClave: true }, comun = { marcador: [4, 3], puntoClave: false };
verificar(tentacionBajoPresion(debil, comun) === 0 && tentacionBajoPresion(fria, comun) === 0, 'en un punto común no se tienta nadie');
verificar(tentacionBajoPresion(fria, importante) === 0, 'la cabeza fría no se tienta ni en un punto importante');
const td = tentacionBajoPresion(debil, importante), tm = tentacionBajoPresion(media, importante);
verificar(td > tm && tm > 0 && td <= 1, `cuanto más débil la cabeza, más se tienta (débil ${td.toFixed(2)}, media ${tm.toFixed(2)})`);
const conEstilos = { ...PRESION.estilos };
PRESION.estilos.atacante = 1.5;
const atacante = jugador(az, 50, { estilo: 'atacante' });
verificar(tentacionBajoPresion(atacante, importante) > tm, 'el factor por estilo está listo: con otro valor, el atacante se tienta más');
Object.assign(PRESION.estilos, conEstilos);
verificar(new Set(Object.values(PRESION.estilos)).size === 1, 'hoy los tres estilos se tientan igual (la versión simple)');

console.log('\n3. Cómo se mueven los pesos');
const pesosBase = () => ({ ataque: 1, top: 1, bloqueo: 1, corte: 1 });
const riesgoDe = (c) => PELOTEO_DETALLADO[c].riesgo;
const situacion = (propio, sit, detallado = true) => ({ ...sit, propio, detallado });
const mov = aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(debil, importante));
verificar(mov.ataque > 1 && mov.bloqueo < 1 && mov.corte < 1, 'la cabeza débil sube el peso del ataque (riesgo alto) y baja el del bloqueo y el corte (riesgo bajo)');
const medioNeutro = aplicarPresion({ x: 1 }, { x: { riesgo: PRESION.riesgoNeutro } }, situacion(debil, importante));
verificar(medioNeutro.x === 1, 'un golpe con el riesgo neutro no cambia');
verificar(Object.values(mov).every((p) => p >= PRESION.pesoMinimo), 'ningún peso baja del mínimo');
verificar(Math.max(...Object.keys(mov).map((c) => Math.abs(mov[c] - 1))) <= PRESION.fuerza + 1e-9, 'el cambio de un peso nunca pasa de la fuerza');
verificar(JSON.stringify(aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(fria, importante))) === JSON.stringify(pesosBase()), 'la cabeza fría deja los pesos como estaban');
verificar(JSON.stringify(aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(debil, comun))) === JSON.stringify(pesosBase()), 'en un punto común, también');
verificar(JSON.stringify(aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(debil, importante, false))) === JSON.stringify(pesosBase()), 'en el motor rápido (el del mundo) no hace nada');
verificar(riesgoDe('ataque') > PRESION.riesgoNeutro && riesgoDe('bloqueo') < PRESION.riesgoNeutro, 'los golpes de prueba están a los dos lados del riesgo neutro');

console.log('\n4. En los partidos del usuario');
/** Juega `n` partidos del usuario (cabeza `cabezaA`) y mide el riesgo medio de lo que eligió él en puntos importantes y en los demás. */
function medir(cabezaA, fuerza, n) {
  const guardada = PRESION.fuerza;
  PRESION.fuerza = fuerza;
  const a = crearAzar(5);
  const importantes = [0, 0], comunes = [0, 0];
  let gana = 0;
  for (let i = 0; i < n; i++) {
    const x = jugador(a, cabezaA), y = jugador(a, 60, { usuario: false });
    const r = jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado', registrarPuntos: true });
    if (r.ganador === 0) gana += 1;
    for (const p of r.puntos) {
      const acumulado = esPuntoImportante({ marcador: p.marcador, puntoClave: p.puntoClave }) ? importantes : comunes;
      for (const g of p.golpes) {
        if ((g.pegador === 0) !== (p.sacador === 0)) continue; // solo lo que pegó A (en el golpe 0 pega el que saca)
        const riesgo = catalogoDe[g.fase]?.[g.golpe]?.riesgo;
        if (riesgo === undefined) continue;
        acumulado[0] += riesgo;
        acumulado[1] += 1;
      }
    }
  }
  PRESION.fuerza = guardada;
  return { importantes: importantes[0] / importantes[1], comunes: comunes[0] / comunes[1], gana: gana / n };
}
const debilCon = medir(20, PRESION.fuerza, 600), debilSin = medir(20, 0, 600), friaCon = medir(100, PRESION.fuerza, 600), friaSin = medir(100, 0, 600);
const f = (x) => x.toFixed(3);
console.log(`   (riesgo medio elegido, importantes / comunes — cabeza 20: con ${f(debilCon.importantes)} / ${f(debilCon.comunes)}, sin ${f(debilSin.importantes)} / ${f(debilSin.comunes)}; cabeza 100: con ${f(friaCon.importantes)} / ${f(friaCon.comunes)}, sin ${f(friaSin.importantes)} / ${f(friaSin.comunes)})`);
verificar(debilCon.importantes > debilSin.importantes + 0.008, 'con la cabeza débil elige golpes más arriesgados en los puntos importantes que sin la presión');
verificar(Math.abs(debilCon.comunes - debilSin.comunes) < 0.006, 'y en los puntos comunes elige lo mismo');
verificar(Math.abs(friaCon.importantes - friaSin.importantes) < 0.008, 'con la cabeza fría, los puntos importantes se juegan como siempre');

console.log('\n5. El efecto es chico');
const efecto = (medir(20, PRESION.fuerza, 1500).gana) - (medir(20, 0, 1500).gana);
console.log(`   (cabeza 20 contra un rival de cabeza 60: la presión le cambia el ${(efecto * 100).toFixed(1)} % de partidos ganados)`);
verificar(Math.abs(efecto) <= 0.06, 'la presión no cambia en más de 6 puntos los partidos que gana quien se tienta');

console.log('\n6. Determinista');
const huella = () => { const a = crearAzar(11); const x = jugador(a, 20), y = jugador(a, 60, { usuario: false }); return JSON.stringify(jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado' })); };
verificar(huella() === huella(), 'la misma semilla da el mismo partido');

console.log(`\nerrores ${errores}`);
