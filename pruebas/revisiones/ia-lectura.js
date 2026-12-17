// Revisión de la libreta de la IA (v0.61.0, etapa D paso 1) y de lo que la IA hace con ella (v0.61.1, paso 2).
// Paso 1: cada jugador anota lo que muestra (saques, recepciones, terceras y peloteos con su zona) y cómo le va (balance de puntos ganados y
// perdidos por golpe y por zona); anotar no gasta azar ni cambia ningún resultado.
// Uso: node pruebas/revisiones/ia-lectura.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, adaptarPesos, techoDeAdaptacion } from '../../engine/partido/ia.js';
import { crearBalance, crearObservaciones, registrarObservacion } from '../../engine/partido/libreta.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { ADAPTACION } from '../../data/adaptacionIA.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 200);

function jugador(azar, nivel, estilo) {
  const j = crearJugador({ azar, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel + azar.entero(-4, 4);
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
}
const estilos = ['allround', 'atacante', 'defensor'];
const suma = (tabla) => Object.values(tabla).reduce((s, n) => s + n, 0);
const sumaCeldas = (tabla) => Object.values(tabla).reduce((s, c) => s + c.g + c.p, 0);
const sumaDeFases = (golpes) => Object.values(golpes).reduce((s, fase) => s + sumaCeldas(fase), 0);

console.log('1. La libreta cierra con el partido');
const memoriaNormal = ADAPTACION.memoria;
ADAPTACION.memoria = 1; // sin olvido los totales cierran justos
let coherentes = 0, conTerceras = 0, conPeloteos = 0, zonasOk = 0;
for (let i = 0; i < PARTIDOS; i++) {
  const az = crearAzar(5000 + i);
  const a = jugador(az, 60 + (i % 30), estilos[i % 3]);
  const b = jugador(az, 60 + ((i * 7) % 30), estilos[(i + 1) % 3]);
  const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, mejorDe: 5, registrarPuntos: true });
  const [[obsA], [obsB]] = r.observaciones;
  const balances = r.balances;
  const puntos = r.puntos.length;
  const [balA, balB] = [balances[0][0], balances[1][0]];
  const ganadosA = r.puntos.filter((p) => (p.ganador === 0)).length;
  const bien = balA.total.g + balA.total.p === puntos && balB.total.g + balB.total.p === puntos
    && balA.total.g === ganadosA && balB.total.g === puntos - ganadosA
    && suma(obsA.saques) + suma(obsB.saques) === puntos
    && suma(obsA.recepciones) + suma(obsB.recepciones) === puntos - r.puntos.filter((p) => p.final === 'errorSaque').length;
  if (bien) coherentes += 1;
  if (suma(obsA.terceras) + suma(obsB.terceras) > 0) conTerceras += 1;
  if (suma(obsA.peloteos) + suma(obsB.peloteos) > 0) conPeloteos += 1;
  if (sumaDeFases(balA.golpes) >= sumaCeldas(balA.zonas)) zonasOk += 1;
}
verificar(coherentes === PARTIDOS, `en los ${PARTIDOS} partidos el total de cada libreta es la cantidad de puntos y lo ganado coincide con el marcador (${coherentes})`);
verificar(conTerceras === PARTIDOS, 'todos los partidos anotan terceras bolas');
verificar(conPeloteos > PARTIDOS * 0.9, `casi todos anotan peloteo (${conPeloteos})`);
verificar(zonasOk === PARTIDOS, 'las zonas se anotan como mucho una vez por golpe');

ADAPTACION.memoria = memoriaNormal;

console.log('\n2. Lo que la IA hace con la libreta (paso 2)');
const A = ADAPTACION;
const flojo = { atributos: { lecturaTactica: 0, cabeza: 0 } };
const medio = { atributos: { lecturaTactica: 50, cabeza: 50 } };
const crack = { atributos: { lecturaTactica: 95, cabeza: 95 } };
verificar(techoDeAdaptacion(flojo) < techoDeAdaptacion(medio) && techoDeAdaptacion(medio) < techoDeAdaptacion(crack), 'el techo de adaptación sube con la lectura táctica y la cabeza');
verificar(Math.abs(techoDeAdaptacion(flojo) - A.techoMinimo) < 1e-9 && techoDeAdaptacion(crack) <= A.techoMaximo + 1e-9, 'sin lectura ni cabeza el techo es el mínimo y nunca pasa del máximo');

const pesos = { ganador: 1, perdedor: 1, nuevo: 1 };
const celdas = { ganador: { g: 30, p: 2 }, perdedor: { g: 2, p: 30 }, nuevo: { g: 2, p: 1 } };
const total = { g: 40, p: 40 };
const ad = adaptarPesos(pesos, celdas, total, 0.3);
verificar(ad.ganador > 1 && ad.perdedor < 1, 'lo que gana puntos sube de peso y lo que los pierde baja');
verificar(ad.nuevo === 1, 'con pocas muestras el peso no se mueve');
verificar(ad.ganador <= 1.3 + 1e-9 && ad.perdedor >= 0.7 - 1e-9, 'ningún peso pasa del techo');
const sinNada = adaptarPesos(pesos, {}, { g: 0, p: 0 }, 0.3);
verificar(JSON.stringify(sinNada) === JSON.stringify(pesos), 'sin libreta la IA elige como siempre');

// Elegir el saque contra un rival que recibe siempre con top: sube lo que mejor funciona contra ese top.
const perfilPlano = { saques: { cortoAbajo: 1, cortoSinEfecto: 1, largoRapido: 1, lateral: 1 }, zonasSaque: { derecha: 1, reves: 1, medio: 1 }, zonasJuego: { derecha: 1, reves: 1, medio: 1 }, recepciones: {} };
const veces = (obsRival, propio) => {
  const az = crearAzar(77);
  const ia = crearDecisorIA(propio, perfilPlano, 'equilibrado', az);
  const cuenta = {};
  for (let i = 0; i < 3000; i++) {
    const sit = { propio, rival: medio, ctxPropio: { balance: crearBalance() }, ctxRival: { observaciones: obsRival } };
    const { tipo } = ia.elegirSaque(sit);
    cuenta[tipo] = (cuenta[tipo] ?? 0) + 1;
  }
  return cuenta;
};
const siempreTop = crearObservaciones();
for (let i = 0; i < 40; i++) registrarObservacion({ observaciones: siempreTop }, 'recepciones', 'top', 'reves');
const lector = { atributos: { lecturaTactica: 90, cabeza: 80, derecha: 50, reves: 50 }, estilo: 'allround' };
const ciego = { atributos: { lecturaTactica: 90, cabeza: 80, derecha: 50, reves: 50 }, estilo: 'allround' };
const sinLeer = veces(crearObservaciones(), lector);
const leyendo = veces(siempreTop, ciego);
verificar(leyendo.cortoAbajo > sinLeer.cortoAbajo * 1.15 && leyendo.largoRapido < sinLeer.largoRapido * 0.85, `contra quien recibe siempre con top saca más corto cortado (${sinLeer.cortoAbajo} → ${leyendo.cortoAbajo}) y menos largo rápido (${sinLeer.largoRapido} → ${leyendo.largoRapido})`);
const pocoLector = { atributos: { lecturaTactica: 5, cabeza: 5, derecha: 50, reves: 50 }, estilo: 'allround' };
const sinVer = veces(siempreTop, pocoLector); // 40 golpes vistos, pero con lectura nula hacen falta 14: los ve igual; el techo es lo que lo frena
verificar(Math.abs(sinVer.cortoAbajo - sinLeer.cortoAbajo) < Math.abs(leyendo.cortoAbajo - sinLeer.cortoAbajo), 'con poca lectura y poca cabeza el cambio es más chico (techo más bajo)');

// En partidos enteros: adaptarse no hunde a nadie ni rompe el partido, y los pesos se mueven dentro del techo.
let rotos = 0, ganaFuerte = 0;
const N = Math.min(PARTIDOS, 150);
for (let i = 0; i < N; i++) {
  const az = crearAzar(9000 + i);
  const fuerte = jugador(az, 75, 'allround');
  const debil = jugador(az, 55, 'allround');
  const r = jugarPartido({ jugadorA: fuerte, jugadorB: debil, azar: az, mejorDe: 5 });
  if (!r || r.sets.length < 3) rotos += 1;
  if (r.ganador === 0) ganaFuerte += 1;
}
verificar(rotos === 0, 'los partidos con adaptación se juegan enteros');
verificar(ganaFuerte / N > 0.9, `el jugador mucho mejor sigue ganando (${ganaFuerte} de ${N})`);

console.log(`\nerrores ${errores}`);
