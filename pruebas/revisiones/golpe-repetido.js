// Revisión de la lectura del golpe repetido (v0.79.0): la IA que ya vio los golpes de peloteo que le piden su lectura táctica y encuentra que
// el rival repite un golpe (desde `ADAPTACION.repeticionMinima`) prefiere los golpes que mejor le salen contra la pelota que ese golpe deja.
// Mira: (1) que los pesos se muevan hacia lo que mejor rinde contra la pelota del golpe repetido y nunca pasen del techo, (2) que no pase nada sin
// repetición, con pocos puntos vistos o en el motor rápido, (3) que en los partidos del usuario la IA que lee bien le gane más a quien repite el
// bloqueo y la que lee mal casi igual, (4) que el efecto sea chico contra quien no repite, (5) que sea determinista.
// Uso: node pruebas/revisiones/golpe-repetido.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico, techoDeAdaptacion, pesosContraElGolpeRepetido } from '../../engine/partido/ia.js';
import { crearObservaciones, crearBalance } from '../../engine/partido/libreta.js';
import { efectividadDeGolpe } from '../../engine/partido/efectividad.js';
import { ADAPTACION, ANTICIPACION } from '../../data/adaptacionIA.js';
import { PELOTEO_DETALLADO } from '../../data/golpes.js';
import { sePuede } from '../../engine/partido/posibles.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const N = argumento(0, 4000); // el efecto es de 1 a 2 puntos: con pocos partidos lo tapa el azar

function jugador(azar, { nivel = 60, lectura = 60, estilo = 'allround', usuario = false } = {}) {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.atributos.lecturaTactica = lectura;
  j.atributos.cabeza = lectura;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  if (usuario) j.esNpc = false;
  return j;
}

// Una situación de peloteo con el rival que ya mostró `golpes` (un objeto golpe -> veces).
function eleccionesDe(lector, golpesDelRival, { detallado = true, lectura = 1, n = 4000 } = {}) {
  const azar = crearAzar(11);
  const rival = jugador(azar);
  const observaciones = crearObservaciones();
  for (const [g, veces] of Object.entries(golpesDelRival)) { observaciones.golpes.peloteos[g] = veces; observaciones.cuenta.peloteos += veces; }
  const perfil = crearPerfilTactico(lector, azar);
  const decisor = crearDecisorIA(lector, perfil, 'equilibrado', crearAzar(5), lectura);
  const cuenta = {};
  for (let i = 0; i < n; i++) {
    const sit = {
      propio: lector, rival, detallado, dificultad: 0.5, pelotaCortada: false, marcador: [3, 3], puntoClave: false,
      ctxPropio: { balance: crearBalance(), observaciones: crearObservaciones() }, ctxRival: { balance: crearBalance(), observaciones },
      pelotaQueLlega: PELOTEO_DETALLADO.bloqueo.pelota,
    };
    const e = decisor.elegirPeloteo(sit);
    cuenta[e.tipo] = (cuenta[e.tipo] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(cuenta).map(([k, v]) => [k, v / n]));
}

console.log('1. Los pesos se mueven hacia lo que mejor rinde contra la pelota repetida');
const lector = jugador(crearAzar(1), { lectura: 90 });
const sinNada = eleccionesDe(lector, {});
const repiteBloqueo = eleccionesDe(lector, { bloqueo: 40, top: 10, ataque: 10 });
const pelota = PELOTEO_DETALLADO.bloqueo.pelota;
const ordenPorAfinidad = Object.keys(sinNada).sort((a, b) => efectividadDeGolpe(b, pelota) - efectividadDeGolpe(a, pelota));
const mejor = ordenPorAfinidad[0], peor = ordenPorAfinidad[ordenPorAfinidad.length - 1];
console.log(`   (contra un bloqueo repetido: mejor ${mejor} ${(sinNada[mejor] * 100).toFixed(1)} % -> ${((repiteBloqueo[mejor] ?? 0) * 100).toFixed(1)} %, peor ${peor} ${((sinNada[peor] ?? 0) * 100).toFixed(1)} % -> ${((repiteBloqueo[peor] ?? 0) * 100).toFixed(1)} %)`);
verificar(repiteBloqueo[mejor] > sinNada[mejor], 'el golpe que mejor rinde contra la pelota del bloqueo se elige más');
verificar((repiteBloqueo[peor] ?? 0) < (sinNada[peor] ?? 0), 'el que peor rinde se elige menos');
const techo = techoDeAdaptacion(lector);
verificar(Object.keys(sinNada).every((g) => (repiteBloqueo[g] ?? 0) <= sinNada[g] * (1 + techo) * 1.35 + 0.01), `ningún golpe sube más de lo que permite el techo de adaptación (${techo.toFixed(2)})`);

console.log('\n2. Sin repetición, con pocos puntos o en el motor rápido no pasa nada');
const parejo = eleccionesDe(lector, { bloqueo: 10, top: 10, ataque: 10, corte: 10 });
verificar(Object.keys(sinNada).every((g) => Math.abs((parejo[g] ?? 0) - sinNada[g]) < 0.02), 'si el rival no repite ningún golpe (todos por debajo de repeticionMinima) juega como siempre');
const pocos = eleccionesDe(lector, { bloqueo: 3 });
verificar(Object.keys(sinNada).every((g) => Math.abs((pocos[g] ?? 0) - sinNada[g]) < 0.02), 'si vio menos puntos de los que pide su lectura, tampoco');
const rapido = eleccionesDe(lector, { bloqueo: 40, top: 10, ataque: 10 }, { detallado: false });
const rapidoSin = eleccionesDe(lector, {}, { detallado: false });
verificar(Object.keys(rapidoSin).every((g) => Math.abs((rapido[g] ?? 0) - rapidoSin[g]) < 0.02), 'en el motor rápido (el del mundo) no hace nada');
// Los pesos directos: cuánto se mueven con cada lectura (sin el ruido de elegir al azar).
const pesosBase = () => Object.fromEntries(Object.keys(PELOTEO_DETALLADO).map((g) => [g, 1]));
const observacionesDe = (golpes) => { const o = crearObservaciones(); for (const [g, v] of Object.entries(golpes)) { o.golpes.peloteos[g] = v; o.cuenta.peloteos += v; } return o; };
const repite = observacionesDe({ bloqueo: 40, top: 10, ataque: 10 });
const movimiento = (lectorDe, lecturaDificultad = 1) => {
  const pesos = pesosContraElGolpeRepetido(pesosBase(), lectorDe, repite, techoDeAdaptacion(lectorDe, lecturaDificultad), lecturaDificultad);
  return Math.max(...Object.values(pesos).map((v) => Math.abs(v - 1)));
};
const lectorMalo = jugador(crearAzar(1), { lectura: 5 });
const mueveBueno = movimiento(lector), mueveMalo = movimiento(lectorMalo), mueveFacil = movimiento(lector, 0.5);
console.log(`   (cuánto se mueve el peso que más cambia: lee bien ${mueveBueno.toFixed(3)}, lee mal ${mueveMalo.toFixed(3)}, dificultad fácil ${mueveFacil.toFixed(3)})`);
verificar(mueveBueno > 0.05, 'quien lee bien mueve los pesos de verdad');
verificar(mueveMalo < mueveBueno * 0.5, 'quien lee poco se mueve menos de la mitad');
verificar(mueveFacil < mueveBueno && mueveFacil > mueveMalo, 'en dificultad fácil (la mitad de lectura) se mueve menos que normal');
verificar(mueveBueno <= techoDeAdaptacion(lector) + 1e-9, 'y nunca más que el techo de adaptación');

console.log('\n3. En los partidos del usuario');
// El usuario repite el bloqueo en 7 de cada 10 golpes del peloteo (lo demás lo elige su IA de siempre) y se mide cuánto le gana la IA rival
// con y sin el castigo al golpe repetido, con una lectura buena y con una mala. El castigo son las dos cosas que hace: elegir lo que mejor le va contra esa pelota
// (`fuerzaContraElGolpe`) y esperárselo (`ANTICIPACION`, v0.93.0), que es lo que más pesa.
function ganaLaIA(lecturaDelRival, conCastigo, n) {
  const guardado = [ADAPTACION.fuerzaContraElGolpe, { ...ANTICIPACION }];
  if (!conCastigo) { ADAPTACION.fuerzaContraElGolpe = 0; Object.assign(ANTICIPACION, { porSeguida: 0, porCostumbre: { saque: 0, recepcion: 0, tercera: 0, peloteo: 0 }, deADos: {} }); }
  const a = crearAzar(23);
  let gana = 0;
  for (let i = 0; i < n; i++) {
    const usuario = jugador(a, { usuario: true, estilo: 'defensor' });
    const ia = jugador(a, { lectura: lecturaDelRival });
    const base = crearDecisorIA(usuario, crearPerfilTactico(usuario, a), 'equilibrado', a);
    let golpe = 0;
    const bloqueador = { ...base, elegirPeloteo(sit) { const e = base.elegirPeloteo(sit); return (golpe++ % 10) < 7 && sePuede('peloteo', 'bloqueo', sit.pelotaQueLlega, sit.posicion) ? { tipo: 'bloqueo', zona: e.zona } : e; } };
    const r = jugarPartido({ jugadorA: usuario, jugadorB: ia, decisorA: bloqueador, azar: a, motorDePunto: 'detallado' });
    if (r.ganador === 1) gana += 1;
  }
  ADAPTACION.fuerzaContraElGolpe = guardado[0];
  Object.assign(ANTICIPACION, guardado[1]);
  return gana / n;
}
const conBuena = ganaLaIA(90, true, N), sinBuena = ganaLaIA(90, false, N);
const conMala = ganaLaIA(5, true, N), sinMala = ganaLaIA(5, false, N);
const p = (x) => `${(x * 100).toFixed(1)} %`;
console.log(`   (partidos que gana la IA contra un usuario que repite el bloqueo, ${N} por fila: lectura 90 con ${p(conBuena)} y sin ${p(sinBuena)}; lectura 5 con ${p(conMala)} y sin ${p(sinMala)})`);
verificar(conBuena - sinBuena >= 0.01, 'la IA que lee bien le gana más a quien repite el bloqueo con el castigo que sin él');
verificar(Math.abs(conMala - sinMala) <= Math.abs(conBuena - sinBuena) + 0.03, 'la que lee mal casi no cambia');
verificar(conBuena - sinBuena <= 0.12, 'y castiga sin arrasar: no más de 12 puntos');

console.log('\n4. Es determinista');
verificar(JSON.stringify(eleccionesDe(lector, { bloqueo: 40, top: 10 })) === JSON.stringify(eleccionesDe(lector, { bloqueo: 40, top: 10 })), 'las mismas observaciones dan las mismas elecciones');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
