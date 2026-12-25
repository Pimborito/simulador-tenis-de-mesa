// Revisión de las terceras bolas y el peloteo ampliados del motor detallado (v0.62.2, etapa B paso 3; v0.92.0): 8 terceras y 15 golpes de peloteo.
// Mira: (1) que las afinidades con la pelota tengan sentido, (2) que ningún golpe nuevo domine (forzado en su fase siempre que se puede hacer no le
// gana al mejor de los de siempre por más de 5 puntos), (3) que cada golpe nuevo aparezca con frecuencia razonable según el estilo,
// (4) que el motor rápido no vea los golpes nuevos. El balance general contra el rápido lo mira `golpes-ampliados.js`.
// Uso: node pruebas/revisiones/golpes-de-peloteo.js [partidos por golpe forzado]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { sePuede } from '../../engine/partido/posibles.js';
import { efectividadDeGolpe } from '../../engine/partido/efectividad.js';
import { crearPelota } from '../../engine/partido/pelota.js';
import { SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_BOLAS, GOLPES_PELOTEO, TERCERAS_NUEVAS, PELOTEO_NUEVO, TERCERAS_DETALLADAS, PELOTEO_DETALLADO, AFINIDAD_DE_GOLPE } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const N = argumento(0, 1000);
const pct = (x) => Math.round(x * 1000) / 10;

function jugador(azar, nivel, estilo = 'allround') {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
}
const pelotaDe = (golpe, calidad = 0.5) => crearPelota(golpe, calidad, 'derecha');

console.log('1. Las afinidades con la pelota');
verificar(Object.keys(TERCERAS_DETALLADAS).length === 8 && Object.keys(PELOTEO_DETALLADO).length === 15, 'hay 8 terceras y 15 golpes de peloteo');
verificar(Object.keys(TERCERAS_DETALLADAS).concat(Object.keys(PELOTEO_DETALLADO)).every((k) => AFINIDAD_DE_GOLPE[k]), 'cada golpe tiene su afinidad');
verificar(Object.values({ ...TERCERAS_NUEVAS, ...PELOTEO_NUEVO }).every((g) => g.pelota && g.riesgo >= 0 && g.riesgo <= 1 && g.nombre), 'cada golpe nuevo trae nombre, riesgo y pelota');
const alta = pelotaDe(GOLPES_PELOTEO.top), rasante = pelotaDe(GOLPES_PELOTEO.bloqueo), corta = pelotaDe(SAQUES_DETALLADOS.cortoAbajo), cortada = pelotaDe(GOLPES_PELOTEO.corte), rapida = pelotaDe(GOLPES_PELOTEO.ataque);
verificar(efectividadDeGolpe('remate', alta) > 0.05 && !sePuede('peloteo', 'remate', rasante), 'el remate rinde contra una pelota alta y no se puede contra una rasante');
verificar(efectividadDeGolpe('toqueCorto', corta) > 0 && !sePuede('peloteo', 'toqueCorto', rapida), 'el toque corto rinde contra una pelota corta y no se puede contra una larga y rápida');
verificar(efectividadDeGolpe('salidaConEfecto', cortada) > efectividadDeGolpe('salidaConEfecto', rapida) + 0.1, 'la salida con efecto prefiere la pelota cortada a la rápida');
verificar(efectividadDeGolpe('contraataque', rapida) > 0.05 && !sePuede('peloteo', 'contraataque', corta), 'el contraataque rinde contra una pelota rápida y no se puede contra una corta');
verificar(efectividadDeGolpe('ataque', cortada) < -0.04 && efectividadDeGolpe('ataque', alta) === 0, 'atacar una pelota cortada cuesta (como en el rápido) y una alta no cambia nada');
let acotado = true;
for (const g of Object.keys(AFINIDAD_DE_GOLPE)) for (const d of [...Object.values(SAQUES_DETALLADOS), ...Object.values(RECEPCIONES_DETALLADAS), ...Object.values(TERCERAS_DETALLADAS), ...Object.values(PELOTEO_DETALLADO)]) { const v = efectividadDeGolpe(g, d.pelota); if (v < -0.45 || v > 0.4) acotado = false; }
verificar(acotado, 'la efectividad queda entre -0.45 y 0.4 con cualquier pelota del catálogo');

console.log('\n2. Ningún golpe domina: cada golpe forzado en su fase siempre que se puede hacer, contra un rival igual que se adapta');
const forzar = (fase, tipo, semilla) => {
  const az = crearAzar(semilla);
  let gana = 0;
  for (let i = 0; i < N; i++) {
    const a = jugador(az, 60), b = jugador(az, 60);
    a.perfilTactico = crearPerfilTactico(a, az); b.perfilTactico = crearPerfilTactico(b, az);
    const ia = crearDecisorIA(a, a.perfilTactico, 'equilibrado', az);
    const decisorA = { ...ia };
    const metodo = fase === 'tercera' ? 'elegirTercera' : 'elegirPeloteo';
    decisorA[metodo] = (sit) => { const e = ia[metodo](sit); return sePuede(fase, tipo, sit.pelotaQueLlega, sit.posicion) ? { ...e, tipo } : e; };
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, decisorA, motorDePunto: 'detallado' });
    if (r.ganadorId === a.id) gana += 1;
  }
  return gana / N;
};
let semilla = 300;
for (const [fase, catalogo, viejos] of [['tercera', TERCERAS_DETALLADAS, TERCERAS_BOLAS], ['peloteo', PELOTEO_DETALLADO, GOLPES_PELOTEO]]) {
  const forzados = {};
  for (const tipo in catalogo) forzados[tipo] = forzar(fase, tipo, semilla++);
  // Desde la v0.128.0 repetir también castiga a los de siempre: la vara no baja de un partido parejo (50 %).
  const mejorViejo = Math.max(0.5, ...Object.keys(viejos).map((t) => forzados[t]));
  for (const tipo in catalogo) {
    const nuevo = !(tipo in viejos);
    console.log(`      ${fase.padEnd(8)} ${tipo.padEnd(18)} ${nuevo ? 'nuevo' : '     '} gana ${pct(forzados[tipo])} %`);
    if (nuevo) verificar(forzados[tipo] <= mejorViejo + 0.05, `${tipo} forzado no domina (${pct(forzados[tipo])} % contra ${pct(mejorViejo)} % del mejor de siempre o de un partido parejo)`);
  }
}

console.log('\n3. Cuánto se usa cada golpe nuevo en el juego normal (la IA contra la IA, por estilo)');
const uso = { tercera: {}, peloteo: {} };
const SOLO_CON_CORTA = new Set(['flip', 'banana', 'empujarLargo']); // estos se miden sobre las pelotas cortas que llegaron, que son pocas
for (const estilo of ['allround', 'atacante', 'defensor']) {
  const az = crearAzar(900 + estilo.length);
  const cuenta = { tercera: {}, peloteo: {} }, totales = { tercera: 0, peloteo: 0 }, cortas = { tercera: 0, peloteo: 0 };
  for (let i = 0; i < 150; i++) {
    const a = jugador(az, 60, estilo), b = jugador(az, 60, estilo);
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true });
    for (const p of r.puntos) p.golpes.forEach((g, i) => {
      if (g.fase !== 'tercera' && g.fase !== 'peloteo') return;
      cuenta[g.fase][g.golpe] = (cuenta[g.fase][g.golpe] ?? 0) + 1;
      totales[g.fase] += 1;
      if (p.golpes[i - 1].pelota.profundidad === 'corta') cortas[g.fase] += 1;
    });
  }
  for (const fase of ['tercera', 'peloteo']) for (const t in cuenta[fase]) (uso[fase][t] ??= {})[estilo] = cuenta[fase][t] / (SOLO_CON_CORTA.has(t) ? cortas : totales)[fase];
}
for (const [fase, nuevos] of [['tercera', TERCERAS_NUEVAS], ['peloteo', PELOTEO_NUEVO]]) {
  for (const t in nuevos) {
    const u = uso[fase][t] ?? {};
    console.log(`      ${fase.padEnd(8)} ${t.padEnd(18)} ${['allround', 'atacante', 'defensor'].map((s) => `${s} ${pct(u[s] ?? 0)} %`).join(' · ')}`);
    const max = Math.max(...Object.values(u), 0);
    verificar(max >= 0.02 && max <= 0.45, `${t} se usa (con algún estilo más del 2 %) y no es lo único que se usa (menos del 45 %)`);
  }
  const mayor = Math.max(...Object.keys(uso[fase]).map((t) => Math.max(...Object.values(uso[fase][t]))));
  verificar(mayor <= 0.6, `en ${fase} ningún golpe pasa del 60 % de los golpes de la fase en ningún estilo (el mayor: ${pct(mayor)} %)`);
}

console.log('\n4. El motor rápido no ve los golpes nuevos');
const az6 = crearAzar(78);
let nuevosEnRapido = 0;
for (let i = 0; i < 80; i++) {
  const a = jugador(az6, 60, ['allround', 'atacante', 'defensor'][i % 3]), b = jugador(az6, 60);
  const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az6, motorDePunto: 'rapido', registrarPuntos: true });
  for (const p of r.puntos) for (const g of p.golpes) if ((g.fase === 'tercera' && g.golpe in TERCERAS_NUEVAS) || (g.fase === 'peloteo' && g.golpe in PELOTEO_NUEVO)) nuevosEnRapido += 1;
}
verificar(nuevosEnRapido === 0, 'en 80 partidos del motor rápido no sale ningún golpe nuevo de tercera ni de peloteo');

console.log(`\nerrores ${errores}`);
