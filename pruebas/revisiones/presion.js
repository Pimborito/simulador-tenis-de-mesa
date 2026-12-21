// Revisión de la cabeza bajo presión (v0.64.1, etapa D paso 5; por estilo desde la v0.65.1): en los puntos importantes la IA con la cabeza débil
// se tienta y elige más los golpes de riesgo (el atacante más; el defensor, al revés, se achica y elige los seguros); con la cabeza fría juega lo de siempre.
// Mira: (1) qué es un punto importante, (2) cuánto se tienta cada cabeza, (3) cómo se mueven los pesos (y que el motor rápido no cambia),
// (4) que en los partidos del usuario el que tiene la cabeza débil de verdad elige golpes más arriesgados en los puntos importantes y no en los
// demás, (5) que el efecto es chico: no cambia mucho quién gana, (6) que es determinista, (7) el estilo: el atacante se tienta más y el defensor
// se achica, en los pesos y en los partidos, y ningún estilo queda muy por debajo del otro.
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
verificar(esPuntoImportante({ marcador: [0, 0], puntoClave: false, setDecisivo: true }) && !esPuntoImportante({ marcador: [0, 0], puntoClave: false, setDecisivo: false }) && !esPuntoImportante({ marcador: [1, 0], puntoClave: false, setDecisivo: true }), 'el primer punto del set decisivo es importante (0-0); el del set común y el segundo del decisivo, no');

console.log('\n2. Cuánto se tienta cada cabeza');
const az = crearAzar(3);
const debil = jugador(az, 10), media = jugador(az, 50), fria = jugador(az, 100);
const importante = { marcador: [10, 9], puntoClave: true }, comun = { marcador: [4, 3], puntoClave: false };
verificar(tentacionBajoPresion(debil, comun) === 0 && tentacionBajoPresion(fria, comun) === 0, 'en un punto común no se tienta nadie');
verificar(tentacionBajoPresion(fria, importante) === 0, 'la cabeza fría no se tienta ni en un punto importante');
const td = tentacionBajoPresion(debil, importante), tm = tentacionBajoPresion(media, importante);
verificar(td > tm && tm > 0 && td <= 1, `cuanto más débil la cabeza, más se tienta (débil ${td.toFixed(2)}, media ${tm.toFixed(2)})`);
const atacante = jugador(az, 50, { estilo: 'atacante' }), defensor = jugador(az, 50, { estilo: 'defensor' });
verificar(tentacionBajoPresion(atacante, importante) > tm, 'con la misma cabeza, el atacante se tienta más que el allround');
verificar(tentacionBajoPresion(defensor, importante) < 0, 'el defensor no se tienta: se achica (tentación negativa)');
verificar(PRESION.estilos.allround === 1 && PRESION.estilos.atacante > 1 && PRESION.estilos.defensor < 0, 'los factores de PRESION.estilos: allround 1, atacante más y defensor negativo');
verificar(tentacionBajoPresion(jugador(az, 100, { estilo: 'defensor' }), importante) === 0 && tentacionBajoPresion(jugador(az, 100, { estilo: 'atacante' }), importante) === 0, 'con la cabeza fría ningún estilo cambia');
verificar(tentacionBajoPresion(jugador(az, 10, { estilo: 'defensor' }), comun) === 0, 'en un punto común, tampoco el defensor');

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
const movDef = aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(jugador(az, 10, { estilo: 'defensor' }), importante));
verificar(movDef.ataque < 1 && movDef.bloqueo > 1 && movDef.corte > 1, 'el defensor con la cabeza débil hace al revés: baja el ataque y sube el bloqueo y el corte');
const movAta = aplicarPresion(pesosBase(), PELOTEO_DETALLADO, situacion(jugador(az, 10, { estilo: 'atacante' }), importante));
verificar(movAta.ataque > mov.ataque, 'el atacante con la cabeza débil sube el ataque más que el allround');
verificar(Object.values(movDef).every((p) => p >= PRESION.pesoMinimo), 'con tentación negativa tampoco baja un peso del mínimo');
verificar(riesgoDe('ataque') > PRESION.riesgoNeutro && riesgoDe('bloqueo') < PRESION.riesgoNeutro, 'los golpes de prueba están a los dos lados del riesgo neutro');

console.log('\n4. En los partidos del usuario');
/** Juega `n` partidos del usuario (cabeza `cabezaA`) y mide el riesgo medio de lo que eligió él en puntos importantes y en los demás. */
function medir(cabezaA, fuerza, n, estilo = 'allround') {
  const guardada = PRESION.fuerza;
  PRESION.fuerza = fuerza;
  const a = crearAzar(5);
  const importantes = [0, 0], comunes = [0, 0];
  let gana = 0;
  for (let i = 0; i < n; i++) {
    const x = jugador(a, cabezaA, { estilo }), y = jugador(a, 60, { usuario: false });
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

console.log('\n7. Por estilo, en los partidos del usuario');
const porEstilo = {};
for (const e of ['atacante', 'allround', 'defensor']) porEstilo[e] = { con: medir(20, PRESION.fuerza, 600, e), sin: medir(20, 0, 600, e) };
for (const e in porEstilo) console.log(`   (${e}, cabeza 20: riesgo medio en los puntos importantes con presión ${f(porEstilo[e].con.importantes)}, sin ${f(porEstilo[e].sin.importantes)}; gana ${(porEstilo[e].con.gana * 100).toFixed(0)} % con y ${(porEstilo[e].sin.gana * 100).toFixed(0)} % sin)`);
verificar(porEstilo.atacante.con.importantes > porEstilo.atacante.sin.importantes + 0.008, 'el atacante con la cabeza débil elige más riesgo en los puntos importantes');
verificar(porEstilo.defensor.con.importantes < porEstilo.defensor.sin.importantes - 0.004, 'el defensor con la cabeza débil elige menos riesgo en los puntos importantes');
verificar(Math.abs(porEstilo.defensor.con.comunes - porEstilo.defensor.sin.comunes) < 0.006, 'y en los puntos comunes el defensor no cambia');
for (const e in porEstilo) verificar(Math.abs(porEstilo[e].con.gana - porEstilo[e].sin.gana) <= 0.08, `la presión no cambia en más de 8 puntos los partidos que gana el ${e}`);

console.log('\n6. Determinista');
const huella = () => { const a = crearAzar(11); const x = jugador(a, 20), y = jugador(a, 60, { usuario: false }); return JSON.stringify(jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado' })); };
verificar(huella() === huella(), 'la misma semilla da el mismo partido');

console.log(`\nerrores ${errores}`);
