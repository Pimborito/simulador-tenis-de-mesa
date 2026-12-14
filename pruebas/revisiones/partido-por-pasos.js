// Revisión del partido por pasos (v0.42): un partido jugado de corrido y el mismo por pasos (con el generador que se detiene después de
// cada punto y entre sets) dan exactamente el mismo resultado con la misma semilla; las pausas coinciden con los puntos y los sets
// jugados; y sin seguimiento el partido no se detiene nunca.
// Uso: node pruebas/revisiones/partido-por-pasos.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido, jugarPartidoPorPasos } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 300);

function jugador(azar, nivel, estilo) {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel + azar.entero(-4, 4);
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
}
const estilos = ['allround', 'atacante', 'defensor'];
const quitarVolatiles = (r) => JSON.stringify({ ...r, timeOuts: undefined }); // por pasos trae la lista de time-outs (vacía); de corrido, null

console.log('1. De corrido contra por pasos');
let iguales = 0, puntosVistos = 0, puntosJugados = 0, pausasDeSet = 0, setsEntreMedio = 0;
for (let i = 0; i < PARTIDOS; i++) {
  const semilla = 1000 + i;
  const armar = () => { const az = crearAzar(semilla); return { azar: az, a: jugador(az, 60 + (i % 30), estilos[i % 3]), b: jugador(az, 60 + ((i * 7) % 30), estilos[(i + 1) % 3]) }; };
  const x = armar();
  const mejorDe = [3, 5, 7][i % 3];
  const corrido = jugarPartido({ jugadorA: x.a, jugadorB: x.b, azar: x.azar, mejorDe, registrarPuntos: true });
  const y = armar();
  const gen = jugarPartidoPorPasos({ jugadorA: y.a, jugadorB: y.b, azar: y.azar, mejorDe, registrarPuntos: true });
  let paso = gen.next();
  while (!paso.done) { if (paso.value.tipo === 'punto') puntosVistos += 1; else pausasDeSet += 1; paso = gen.next(); }
  const porPasos = paso.value;
  puntosJugados += corrido.puntos.length;
  setsEntreMedio += corrido.sets.length - 1;
  if (quitarVolatiles(corrido) === quitarVolatiles(porPasos)) iguales += 1;
}
verificar(iguales === PARTIDOS, `los ${PARTIDOS} partidos dan lo mismo de corrido y por pasos (${iguales})`);
verificar(puntosVistos === puntosJugados, `una pausa por cada punto jugado (${puntosVistos} de ${puntosJugados})`);
verificar(pausasDeSet === setsEntreMedio, `una pausa entre cada par de sets, ninguna después del último (${pausasDeSet} de ${setsEntreMedio})`);

console.log('2. Sin seguimiento no se detiene');
const az = crearAzar(7);
const r = jugarPartido({ jugadorA: jugador(az, 70, 'allround'), jugadorB: jugador(az, 70, 'defensor'), azar: az });
verificar(r.sets.length >= 3 && r.ganadorId, 'jugarPartido sigue devolviendo el resultado directo');

console.log('3. Time-out en vivo (uno por partido, cualquier punto)');
/** Un partido con el lado 0 entrenado: el alumno es flojo, así que pierde y el plan automático entra entre sets. */
function conEntrenador({ cumple, entrenador = true, pedidos = [] }) {
  const az = crearAzar(21);
  const alumno = jugador(az, 40, 'allround'), rival = jugador(az, 90, 'atacante');
  if (entrenador) alumno.planDelEntrenador = { inicial: 'auto', siPierde: 'agresivo', lectura: 10, cumple };
  alumno.perfilTactico = crearPerfilTactico(alumno, az);
  const cambios = [];
  const decisor = crearDecisorIA(alumno, alumno.perfilTactico, 'equilibrado', az);
  const original = decisor.cambiarPlan;
  decisor.cambiarPlan = (plan) => { cambios.push(plan); original(plan); };
  const gen = jugarPartidoPorPasos({ jugadorA: alumno, jugadorB: rival, decisorA: decisor, azar: az, mejorDe: 5, entrenadoEnVivo: 0 });
  let paso = gen.next(), n = 0, avisos = [];
  while (!paso.done) {
    if (paso.value.tipo === 'timeOut') avisos.push(paso.value);
    n += paso.value.tipo === 'punto' ? 1 : 0;
    const pide = paso.value.tipo === 'punto' && pedidos.includes(n);
    paso = gen.next(pide ? { timeOut: 'seguro' } : undefined);
  }
  return { r: paso.value, cambios, avisos };
}
const sin = conEntrenador({ cumple: 1, entrenador: false, pedidos: [5] });
verificar(sin.r.timeOuts.length === 0 && sin.avisos.length === 0, 'sin entrenador no hay time-out');
const uno = conEntrenador({ cumple: 1, pedidos: [5, 9, 30] });
verificar(uno.r.timeOuts.length === 1 && uno.avisos.length === 1, 'pidiendo tres veces, solo cuenta el primero (uno por partido)');
verificar(uno.r.timeOuts[0].set === 1 && uno.r.timeOuts[0].plan === 'seguro' && uno.r.timeOuts[0].cumplido, 'queda registrado: set 1, plan seguro, cumplido');
verificar(uno.cambios.includes('seguro') && !uno.cambios.includes('agresivo'), 'aplica el plan pedido y el automático de ese lado no entra entre sets');
const noCumple = conEntrenador({ cumple: 0, pedidos: [5] });
verificar(noCumple.r.timeOuts.length === 1 && !noCumple.r.timeOuts[0].cumplido && !noCumple.cambios.includes('seguro'), 'si el alumno no lo cumple, se gasta igual pero el plan no cambia');
const auto = conEntrenador({ cumple: 1 });
verificar(auto.r.timeOuts.length === 0 && !auto.cambios.includes('agresivo'), 'en vivo y sin pedir nada, el plan automático tampoco entra entre sets');
const az2 = crearAzar(21);
const f = jugador(az2, 40, 'allround'), g = jugador(az2, 90, 'atacante');
f.planDelEntrenador = { inicial: 'auto', siPierde: 'agresivo', lectura: 10, cumple: 1 };
const corrido = jugarPartido({ jugadorA: f, jugadorB: g, azar: az2, mejorDe: 5 });
verificar(corrido.timeOuts === null, 'de corrido el resultado no trae time-outs y el plan automático sigue como antes');

console.log(`errores ${errores}`);
process.exit(errores ? 1 : 0);
