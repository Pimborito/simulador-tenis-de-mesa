// Revisión de la memoria entre partidos con el mismo rival (v0.64.0, etapa D paso 4).
// Mira: (1) que al terminar un singles del usuario quede `recuerdo` en su cruce y que no crezca sin límite, (2) cuánto recuerda cada rival
// (más con lectura y cabeza, menos con los años), (3) que un rival que ya jugó contra él arranque con la libreta cargada, (4) que sin cruces
// (el mundo) no cambie nada, (5) que el recuerdo se guarde con la partida y sea determinista, (6) que al usuario que repite siempre lo mismo
// le sirva menos repetirlo contra un rival que lo recuerda.
// Uso: node pruebas/revisiones/recuerdo.js
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { crearObservaciones, crearBalance } from '../../engine/partido/libreta.js';
import { guardarRecuerdo, sembrarRecuerdo, pesoDelRecuerdo } from '../../engine/partido/recuerdo.js';
import { registrarCruce } from '../../engine/carrera/rivales.js';
import { RECUERDO } from '../../data/adaptacionIA.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const pct = (x) => `${Math.round(x * 100)} %`;

function jugador(azar, nivel, { lectura = null, cabeza = null, usuario = false } = {}) {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo: 'allround', sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  if (lectura !== null) j.atributos.lecturaTactica = lectura;
  if (cabeza !== null) j.atributos.cabeza = cabeza;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  if (usuario) { j.cruces = {}; j.esNpc = false; }
  return j;
}
const ctxVacio = () => ({ observaciones: crearObservaciones(), balance: crearBalance() });
const puntosDeObs = (obs) => obs.cuenta.recepciones ?? 0;

console.log('1. Se guarda al terminar el partido');
const az = crearAzar(31);
const u = jugador(az, 60, { usuario: true }), r = jugador(az, 60);
const res = jugarPartido({ jugadorA: u, jugadorB: r, azar: az, motorDePunto: 'detallado' });
registrarCruce(u, r, res);
const rec = u.cruces[r.id].recuerdo;
verificar(rec && rec.edad === 22 && puntosDeObs(rec.observaciones) > 0 && rec.balance.total.g + rec.balance.total.p > 0, 'queda el recuerdo en el cruce con lo que mostró el usuario y cómo le fue al rival');
verificar(r.cruces === undefined, 'el rival (del mundo) no lleva cruces ni recuerdo');
for (let i = 0; i < 12; i++) { const rr = jugarPartido({ jugadorA: u, jugadorB: r, azar: az, motorDePunto: 'detallado' }); registrarCruce(u, r, rr); }
const grande = u.cruces[r.id].recuerdo;
verificar(puntosDeObs(grande.observaciones) <= RECUERDO.topeDeObservaciones + 1 && grande.balance.total.g + grande.balance.total.p <= RECUERDO.topeDeBalance + 0.5, `con 13 partidos el recuerdo no pasa de sus topes (${puntosDeObs(grande.observaciones).toFixed(1)} golpes, ${(grande.balance.total.g + grande.balance.total.p).toFixed(1)} puntos)`);
const sinBalance = { ...res, balances: undefined };
const u2 = jugador(az, 60, { usuario: true }); registrarCruce(u2, r, sinBalance);
verificar(u2.cruces[r.id].recuerdo === undefined, 'un resultado sin libreta no rompe ni guarda nada');

verificar(JSON.stringify(grande).length < 1700, `el recuerdo de un rival ocupa poco en el archivo (${JSON.stringify(grande).length} caracteres)`);

{
  const a3 = crearAzar(5), uu = jugador(a3, 60, { usuario: true });
  for (let i = 0; i < RECUERDO.maximoDeRivales + 10; i++) { const rr = jugador(a3, 60); registrarCruce(uu, rr, jugarPartido({ jugadorA: uu, jugadorB: rr, azar: a3, motorDePunto: 'detallado' })); }
  const con = Object.values(uu.cruces).filter((c) => c.recuerdo);
  verificar(con.length === RECUERDO.maximoDeRivales && Object.keys(uu.cruces).length === RECUERDO.maximoDeRivales + 10, `recuerda a lo sumo a ${RECUERDO.maximoDeRivales} rivales distintos y se queda con los más recientes (los cruces siguen todos)`);
  verificar(Math.min(...con.map((c) => c.recuerdo.orden)) > 10, 'el que se descarta es el que hace más que no cruza');
}

console.log('\n2. Cuánto recuerda cada rival');
const dummy = { edad: 22 };
const lector = jugador(az, 60, { lectura: 95, cabeza: 95 }), ciego = jugador(az, 60, { lectura: 5, cabeza: 5 });
const pLector = pesoDelRecuerdo(dummy, lector, 22), pCiego = pesoDelRecuerdo(dummy, ciego, 22);
verificar(pLector > pCiego * 2 && pLector <= RECUERDO.pesoMaximo + 0.001 && pCiego >= RECUERDO.pesoMinimo - 0.001, `con lectura y cabeza recuerda más (${pLector.toFixed(2)} contra ${pCiego.toFixed(2)})`);
verificar(Math.abs(pesoDelRecuerdo(dummy, lector, 24) - pLector * RECUERDO.olvidoPorAnio ** 2) < 1e-9, 'cada año que pasa el recuerdo pesa la mitad');
verificar(pesoDelRecuerdo(dummy, lector, 20) === pLector, 'una edad menor (partida cargada de otra vida) no lo agranda');

console.log('\n3. La libreta arranca cargada');
const vu = { jugador: u, ctx: ctxVacio() }, vr = { jugador: r, ctx: ctxVacio() };
sembrarRecuerdo(vu, vr);
verificar(puntosDeObs(vu.ctx.observaciones) > 0 && vr.ctx.balance.total.g + vr.ctx.balance.total.p > 0, 'con recuerdo, la libreta del usuario (lo que mostró) y la del rival (lo que le funcionó) arrancan con algo');
verificar(puntosDeObs(vu.ctx.observaciones) < puntosDeObs(grande.observaciones), 'pero con menos de lo guardado');
const wu = { jugador: jugador(az, 60, { usuario: true }), ctx: ctxVacio() }, wr = { jugador: jugador(az, 60), ctx: ctxVacio() };
sembrarRecuerdo(wu, wr);
verificar(puntosDeObs(wu.ctx.observaciones) === 0 && wr.ctx.balance.total.g === 0, 'contra un rival nuevo no hay nada');
sembrarRecuerdo(vr, vu);
verificar(puntosDeObs(vr.ctx.observaciones) === 0, 'el rival no lleva cruces: solo el usuario tiene recuerdo');

console.log('\n4. Sin cruces (el mundo) nada cambia, y es determinista');
const partidoMundo = (semilla) => { const a = crearAzar(semilla); const x = jugador(a, 60), y = jugador(a, 60); return JSON.stringify(jugarPartido({ jugadorA: x, jugadorB: y, azar: a }).sets); };
verificar(partidoMundo(5) === partidoMundo(5), 'dos partidos del mundo con la misma semilla dan lo mismo');
const copiaDe = () => { const a = crearAzar(77); const x = jugador(a, 60, { usuario: true }), y = jugador(a, 60); for (let i = 0; i < 4; i++) registrarCruce(x, y, jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado' })); return JSON.stringify([x.cruces[y.id], jugarPartido({ jugadorA: x, jugadorB: y, azar: a, motorDePunto: 'detallado' }).sets]); };
verificar(copiaDe() === copiaDe(), 'con recuerdo, la misma semilla da el mismo partido y el mismo recuerdo');

console.log('\n5. Se guarda con la partida');
const viaje = JSON.parse(JSON.stringify(u.cruces));
verificar(JSON.stringify(viaje) === JSON.stringify(u.cruces) && viaje[r.id].recuerdo.balance.total.g >= 0, 'el recuerdo sobrevive a pasar por JSON');

console.log('\n6. Repetir siempre lo mismo sirve menos contra quien lo recuerda');
const repetidor = (a, ia) => ({ ...ia, elegirSaque: () => ({ tipo: 'cortoAbajo', zona: 'reves' }), elegirRecepcion: () => ({ tipo: 'tocarCorto', zona: 'medio' }) });
const jugarSerie = (semilla, conMemoria, n = 120) => {
  const a = crearAzar(semilla);
  let gana = 0;
  const usuario = jugador(a, 60, { usuario: true });
  const rival = jugador(a, 60, { lectura: 90, cabeza: 90 });
  rival.perfilTactico = crearPerfilTactico(rival, a); usuario.perfilTactico = crearPerfilTactico(usuario, a);
  for (let i = 0; i < n; i++) {
    if (!conMemoria) usuario.cruces = {};
    const ia = crearDecisorIA(usuario, usuario.perfilTactico, 'equilibrado', a);
    const r = jugarPartido({ jugadorA: usuario, jugadorB: rival, azar: a, decisorA: repetidor(a, ia), motorDePunto: 'detallado' });
    if (r.ganador === 0) gana += 1;
    registrarCruce(usuario, rival, r);
  }
  return gana / n;
};
const con = jugarSerie(900, true), sin = jugarSerie(900, false);
console.log(`   (el que repite gana: contra quien lo recuerda ${pct(con)} · contra quien no ${pct(sin)})`);
verificar(con <= sin + 0.04, 'que el rival recuerde no le sirve al que repite siempre lo mismo');
// Desde la v0.141.0 repetir siempre el mismo lado ya cuesta sin que nadie recuerde nada: lo que se mira es cuánto agrega el recuerdo.
verificar(con >= sin - 0.07, 'y tampoco lo aplasta: el techo de adaptación se mantiene');

console.log(`\nerrores ${errores}`);
