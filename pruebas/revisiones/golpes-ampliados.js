// Revisión del catálogo ampliado del motor detallado (v0.62.1, etapa B paso 2): 8 saques y 8 recepciones en los partidos del usuario.
// Mira: (1) que las reglas de efectividad den casi lo mismo que la tabla vieja con los golpes de siempre y tengan sentido con los nuevos,
// (2) que el balance del detallado sea el del rápido (tasas de victoria por diferencia de nivel, puntos por partido, errores de saque),
// (3) que ningún golpe nuevo domine (forzado siempre que se puede hacer no le gana al mejor de los de siempre por más de 5 puntos),
// (4) que cada golpe nuevo aparezca con frecuencia razonable según el estilo, (5) que el motor rápido y el mundo no vean los golpes nuevos.
// Uso: node pruebas/revisiones/golpes-ampliados.js [partidos por fila]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico, perfilAmpliado } from '../../engine/partido/ia.js';
import { sePuede } from '../../engine/partido/posibles.js';
import { efectividadDeRecepcion } from '../../engine/partido/efectividad.js';
import { SAQUES, RECEPCIONES, SAQUES_NUEVOS, RECEPCIONES_NUEVAS, SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, EFECTIVIDAD_RECEPCION } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const N = argumento(0, 3000);
const pct = (x) => Math.round(x * 1000) / 10;

function jugador(azar, nivel, estilo = 'allround') {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
}

console.log('1. Las reglas de efectividad');
let maxima = 0;
for (const s in SAQUES) for (const r in RECEPCIONES) maxima = Math.max(maxima, Math.abs(efectividadDeRecepcion(r, SAQUES[s].pelota) - EFECTIVIDAD_RECEPCION[s][r]));
verificar(maxima <= 0.05, `con los 4 saques y 4 recepciones de siempre dan casi lo mismo que la tabla vieja (diferencia máxima ${maxima.toFixed(3)})`);
const e = (r, s) => efectividadDeRecepcion(r, SAQUES_DETALLADOS[s].pelota);
verificar(e('banana', 'cortoAbajo') > 0.1 && e('banana', 'largoRapido') < -0.2, 'la banana rinde contra un saque corto y cuesta contra uno largo y rápido');
verificar(e('contraataque', 'largoRapido') > 0.1 && e('contraataque', 'cortoAbajo') < -0.3, 'el contraataque rinde contra un saque largo y rápido y cuesta contra uno corto');
verificar(e('bloqueoRecepcion', 'tomahawk') > 0.1 && e('bloqueoRecepcion', 'penduloCortoCortado') < -0.3, 'el bloqueo de recepción rinde contra un saque largo con velocidad y no se puede contra uno corto');
verificar(e('cortePesado', 'tomahawk') > 0.1 && e('cortePesado', 'cortoSinEfecto') < -0.1, 'el corte pesado rinde contra una pelota larga y topeada y cuesta contra una corta');
let acotado = true;
for (const s in SAQUES_DETALLADOS) for (const r in RECEPCIONES_DETALLADAS) { const v = e(r, s); if (v < -0.45 || v > 0.4) acotado = false; }
verificar(acotado, 'la efectividad queda entre -0.45 y 0.4 con los 8 saques y las 8 recepciones');
verificar(Object.keys(RECEPCIONES_DETALLADAS).length === 8 && Object.keys(SAQUES_DETALLADOS).length === 8 && Object.values({ ...SAQUES_NUEVOS, ...RECEPCIONES_NUEVAS }).every((g) => g.pelota && g.riesgo >= 0 && g.riesgo <= 1), 'hay 8 saques y 8 recepciones y cada golpe nuevo trae su pelota y su riesgo');

const PARA_EL_NIVEL = 4 * N; // con N la diferencia de victorias se movía más de un punto solo por azar
console.log(`\n2. El balance del detallado es el del rápido (${PARA_EL_NIVEL} partidos por fila, tolerancia 5 puntos)`);
const nivel = 55;
for (const dif of [0, 5, 10, 15]) {
  const corrida = (motor, semilla) => {
    const az = crearAzar(semilla);
    let gana = 0, golpes = 0, puntos = 0, erroresDeSaque = 0, ganadores = 0;
    for (let i = 0; i < PARA_EL_NIVEL; i++) {
      const a = jugador(az, nivel + dif), b = jugador(az, nivel);
      const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: motor, registrarPuntos: true });
      if (r.ganadorId === a.id || r.ganador === 'A' || r.ganadorIndice === 0) gana += 1;
      for (const p of r.puntos) { puntos += 1; golpes += p.golpes.length; if (p.final === 'errorSaque') erroresDeSaque += 1; if (p.final === 'ganador') ganadores += 1; }
    }
    return { gana: gana / PARA_EL_NIVEL, golpes: golpes / puntos, erroresDeSaque: erroresDeSaque / puntos, ganadores: ganadores / puntos };
  };
  const r = corrida('rapido', 100 + dif), d = corrida('detallado', 100 + dif); // la misma semilla: los mismos jugadores y sus tendencias
  console.log(`      +${dif}: gana A  rápido ${pct(r.gana)} % · detallado ${pct(d.gana)} % | golpes/punto ${r.golpes.toFixed(2)} · ${d.golpes.toFixed(2)} | errores de saque ${pct(r.erroresDeSaque)} % · ${pct(d.erroresDeSaque)} % | ganadores ${pct(r.ganadores)} % · ${pct(d.ganadores)} %`);
  verificar(Math.abs(r.gana - d.gana) <= 0.05, `+${dif}: la tasa de victoria del de más nivel difiere ${(Math.abs(r.gana - d.gana) * 100).toFixed(1)} puntos`);
  verificar(Math.abs(r.golpes - d.golpes) <= 0.35 && Math.abs(r.erroresDeSaque - d.erroresDeSaque) <= 0.02, `+${dif}: golpes por punto y errores de saque se parecen`);
  // Con la presión que se junta (v0.143.0, aprieto.js), en el detallado más puntos los gana el que aprieta y menos se regalan: tiene que notarse, sin llevarse el partido.
  verificar(d.ganadores > r.ganadores && d.ganadores - r.ganadores <= 0.13, `+${dif}: y se ganan más puntos (${pct(d.ganadores)} % contra ${pct(r.ganadores)} %)`);
}

console.log('\n3. Ningún golpe domina: cada golpe forzado siempre que se puede hacer, contra un rival igual que se adapta');
const forzar = (fase, tipo, semilla) => {
  const az = crearAzar(semilla);
  let gana = 0;
  const n = Math.round(N / 3);
  for (let i = 0; i < n; i++) {
    const a = jugador(az, 60), b = jugador(az, 60);
    a.perfilTactico = crearPerfilTactico(a, az); b.perfilTactico = crearPerfilTactico(b, az);
    const ia = crearDecisorIA(a, a.perfilTactico, 'equilibrado', az);
    const decisorA = { ...ia };
    if (fase === 'saque') decisorA.elegirSaque = (sit) => ({ ...ia.elegirSaque(sit), tipo });
    else decisorA.elegirRecepcion = (sit) => { const e = ia.elegirRecepcion(sit); return sePuede('recepcion', tipo, sit.pelotaQueLlega, sit.posicion) ? { ...e, tipo } : e; };
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, decisorA, motorDePunto: 'detallado' });
    if (r.ganadorId === a.id || r.ganador === 'A' || r.ganadorIndice === 0) gana += 1;
  }
  return gana / n;
};
const forzados = {};
for (const [fase, catalogo, viejos] of [['saque', SAQUES_DETALLADOS, SAQUES], ['recepcion', RECEPCIONES_DETALLADAS, RECEPCIONES]]) {
  for (const tipo in catalogo) forzados[`${fase}:${tipo}`] = forzar(fase, tipo, 500 + Object.keys(forzados).length);
  // Desde la v0.128.0 repetir también castiga a los de siempre: la vara no baja de un partido parejo (50 %).
  const mejorViejo = Math.max(0.5, ...Object.keys(viejos).map((t) => forzados[`${fase}:${t}`]));
  for (const tipo in catalogo) {
    const w = forzados[`${fase}:${tipo}`];
    const nuevo = !(tipo in viejos);
    console.log(`      ${fase.padEnd(9)} ${tipo.padEnd(20)} ${nuevo ? 'nuevo' : '     '} gana ${pct(w)} %`);
    if (nuevo) verificar(w <= mejorViejo + 0.05, `${tipo} forzado no domina (${pct(w)} % contra ${pct(mejorViejo)} % del mejor de siempre o de un partido parejo)`);
  }
}

console.log('\n4. Cuánto se usa cada golpe nuevo en el juego normal (la IA contra la IA, por estilo)');
const uso = { saque: {}, recepcion: {} };
for (const estilo of ['allround', 'atacante', 'defensor']) {
  const az = crearAzar(900 + estilo.length);
  const cuenta = { saque: {}, recepcion: {} }, totales = { saque: 0, recepcion: 0 };
  for (let i = 0; i < 150; i++) {
    const a = jugador(az, 60, estilo), b = jugador(az, 60, estilo);
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true });
    for (const p of r.puntos) for (const g of p.golpes) if (g.fase === 'saque' || g.fase === 'recepcion') { cuenta[g.fase][g.golpe] = (cuenta[g.fase][g.golpe] ?? 0) + 1; totales[g.fase] += 1; }
  }
  for (const fase of ['saque', 'recepcion']) for (const t in cuenta[fase]) (uso[fase][t] ??= {})[estilo] = cuenta[fase][t] / totales[fase];
}
for (const [fase, nuevos] of [['saque', SAQUES_NUEVOS], ['recepcion', RECEPCIONES_NUEVAS]]) {
  for (const t in nuevos) {
    const u = uso[fase][t] ?? {};
    console.log(`      ${fase.padEnd(9)} ${t.padEnd(20)} ${['allround', 'atacante', 'defensor'].map((s) => `${s} ${pct(u[s] ?? 0)} %`).join(' · ')}`);
    verificar(Math.max(...Object.values(u), 0) >= 0.02 && Math.max(...Object.values(u), 0) <= 0.45, `${t} se usa (con algún estilo más del 2 %) y no es lo único que se usa (menos del 45 %)`);
  }
}

console.log('\n5. El motor rápido y el mundo no ven los golpes nuevos');
const az6 = crearAzar(77);
let nuevosEnRapido = 0, partidosRapidos = 0;
for (let i = 0; i < 80; i++) {
  const a = jugador(az6, 60, ['allround', 'atacante', 'defensor'][i % 3]), b = jugador(az6, 60);
  const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az6, motorDePunto: 'rapido', registrarPuntos: true });
  partidosRapidos += 1;
  for (const p of r.puntos) for (const g of p.golpes) if (g.golpe in SAQUES_NUEVOS || g.golpe in RECEPCIONES_NUEVAS) nuevosEnRapido += 1;
}
verificar(nuevosEnRapido === 0, `en ${partidosRapidos} partidos del motor rápido no sale ningún golpe nuevo`);
const az7 = crearAzar(5);
const j7 = jugador(az7, 60, 'defensor'); j7.perfilTactico = crearPerfilTactico(j7, az7);
const antes = JSON.stringify(j7.perfilTactico);
const ampl = perfilAmpliado(j7.perfilTactico, j7);
verificar(JSON.stringify(j7.perfilTactico) === antes && Object.keys(ampl.saques).length === 8 && Object.keys(ampl.recepciones).length === 8, 'el perfil ampliado no toca el perfil guardado y trae 8 saques y 8 recepciones');
verificar(JSON.stringify(perfilAmpliado(j7.perfilTactico, j7)) === JSON.stringify(ampl), 'el perfil ampliado sale siempre igual (no gasta azar)');
const atac = jugador(az7, 60, 'atacante');
const pa = perfilAmpliado(j7.perfilTactico, atac);
verificar(ampl.recepciones.cortePesado / ampl.recepciones.empujarLargo > pa.recepciones.cortePesado / pa.recepciones.empujarLargo, 'un defensor tiende más al corte pesado que un atacante con las mismas tendencias de base');

console.log(`\nerrores ${errores}`);
