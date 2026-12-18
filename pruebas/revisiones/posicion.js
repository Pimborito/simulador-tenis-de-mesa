// Revisión del posicionamiento (v0.63.0, etapa C paso 1).
// Mira: (1) las funciones de `engine/partido/posicion.js` (el estilo manda la distancia, la zona manda el lado, las piernas protegen el
// equilibrio, la recuperación vuelve al centro, nada se pasa de los rangos ni se modifica lo que se le pasa), (2) que en los partidos
// del usuario cada golpe lleve su posición y la del rival con valores válidos, que el rápido no la traiga, que dé lo mismo con la misma
// semilla y que los estilos se paren distinto de verdad.
// Uso: node pruebas/revisiones/posicion.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { posicionInicial, alRecibir, recuperar, posicionPublica, cercaniaDe } from '../../engine/partido/posicion.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 150);
const jugador = (az, nivel, estilo = 'allround', piernas = nivel) => {
  const j = crearJugador({ azar: az, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.atributos.piernas = piernas;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
};
const az0 = crearAzar(1);
const pelota = (zona, extra = {}) => ({ zona, profundidad: 'media', velocidad: 0.5, ...extra });

console.log('1. Las funciones');
const at = posicionInicial(jugador(az0, 60, 'atacante')), ar = posicionInicial(jugador(az0, 60, 'allround')), de = posicionInicial(jugador(az0, 60, 'defensor'));
verificar(at.distancia < ar.distancia && ar.distancia < de.distancia, `el atacante se para cerca, el all-round al medio y el defensor lejos (${at.distancia}, ${ar.distancia}, ${de.distancia})`);
verificar(cercaniaDe(at.distancia) === 'cerca' && cercaniaDe(ar.distancia) === 'media' && cercaniaDe(de.distancia) === 'lejos', 'las etiquetas cerca, media y lejos coinciden con cada estilo');
verificar(at.lateral === 0 && at.equilibrio === 1, 'al empezar está al centro y bien parado');
const medio = jugador(az0, 60);
verificar(alRecibir(at, medio, pelota('derecha'), 0.3).lateral > 0 && alRecibir(at, medio, pelota('reves'), 0.3).lateral < 0 && alRecibir(at, medio, pelota('medio'), 0.3).lateral === 0, 'corre hacia el lado al que va la pelota (derecha positivo, revés negativo, medio al centro)');
const aDerecha = alRecibir(at, medio, pelota('derecha'), 0.3), alReves = alRecibir(aDerecha, medio, pelota('reves'), 0.3);
verificar(alReves.equilibrio < aDerecha.equilibrio, `correr de una punta a la otra cuesta más equilibrio que salir del centro (${alReves.equilibrio} contra ${aDerecha.equilibrio})`);
const flojo = jugador(az0, 60, 'allround', 20), parado = jugador(az0, 60, 'allround', 95);
verificar(alRecibir(aDerecha, parado, pelota('reves'), 0.3).equilibrio > alRecibir(aDerecha, flojo, pelota('reves'), 0.3).equilibrio, 'con mejores piernas llega más parado a la misma pelota');
verificar(alRecibir(at, medio, pelota('medio'), 0.9).equilibrio < alRecibir(at, medio, pelota('medio'), 0.3).equilibrio, 'una pelota más difícil lo deja menos parado');
verificar(alRecibir(at, medio, pelota('medio', { profundidad: 'corta' }), 0.4).distancia < alRecibir(at, medio, pelota('medio', { profundidad: 'larga', velocidad: 0.8 }), 0.4).distancia, 'una pelota corta lo acerca a la mesa y una larga y rápida lo aleja');
const antes = { ...aDerecha }, despues = recuperar(aDerecha, medio);
verificar(JSON.stringify(aDerecha) === JSON.stringify(antes), 'no modifica lo que se le pasa');
verificar(Math.abs(despues.lateral) < Math.abs(aDerecha.lateral) && despues.equilibrio >= aDerecha.equilibrio, 'después de pegar vuelve hacia el centro y recupera el equilibrio');
verificar(recuperar(aDerecha, parado).lateral < recuperar(aDerecha, flojo).lateral, 'con mejores piernas se recupera más rápido');
let fuera = false, pos = at;
for (let n = 0; n < 500; n++) { pos = alRecibir(pos, medio, pelota(['derecha', 'medio', 'reves'][n % 3], { velocidad: (n % 7) / 6, profundidad: ['corta', 'media', 'larga'][n % 3] }), (n % 10) / 9); if (n % 2) pos = recuperar(pos, medio); if (pos.distancia < 0 || pos.distancia > 1 || Math.abs(pos.lateral) > 1 || pos.equilibrio < 0 || pos.equilibrio > 1) fuera = true; }
verificar(!fuera, 'en 500 golpes seguidos nada se sale de los rangos');
verificar(JSON.stringify(posicionPublica({ distancia: 0.123456, lateral: -0.5, equilibrio: 0.987 })) === '{"distancia":0.12,"cercania":"cerca","lateral":-0.5,"equilibrio":0.99}', 'la posición se publica redondeada y con su cercanía');

console.log(`\n2. En los partidos (${PARTIDOS} partidos)`);
const valida = (q) => q && q.distancia >= 0 && q.distancia <= 1 && ['cerca', 'media', 'lejos'].includes(q.cercania) && Math.abs(q.lateral) <= 1 && q.equilibrio >= 0 && q.equilibrio <= 1;
const estilos = ['atacante', 'allround', 'defensor'];
const suma = { atacante: [0, 0], allround: [0, 0], defensor: [0, 0] };
let todas = true, igual = true, golpes = 0;
for (let i = 0; i < PARTIDOS; i++) {
  const corrida = () => { const az = crearAzar(6000 + i); const a = jugador(az, 60, estilos[i % 3]), b = jugador(az, 60, estilos[(i + 1) % 3]); return jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true }); };
  const x = corrida();
  if (JSON.stringify(x) !== JSON.stringify(corrida())) igual = false;
  for (const p of x.puntos) for (const g of p.golpes) {
    golpes += 1;
    if (!valida(g.posicion) || !valida(g.posicionRival)) todas = false;
  }
}
verificar(todas && golpes > 5000, `cada golpe (también los errores) trae la posición del que pega y la del rival, con valores válidos (${golpes} golpes)`);
verificar(igual, 'la misma semilla da el mismo partido, con las mismas posiciones');
// Por estilo: partidos de a pares de un mismo estilo contra un all-round, midiendo al jugador A (el que pega en los golpes de índice par: quien 0 saca primero)
for (const est of estilos) {
  let sumaD = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const az = crearAzar(8000 + i); const a = jugador(az, 60, est), b = jugador(az, 60, 'allround');
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true });
    for (const p of r.puntos) for (const g of p.golpes) if (g.fase !== 'saque' && (g.quien === 0 ? p.sacador : 1 - p.sacador) === 0) { sumaD += g.posicion.distancia; n += 1; }
  }
  suma[est] = n ? sumaD / n : NaN;
}
verificar(suma.atacante < suma.allround && suma.allround < suma.defensor, `al golpear, el atacante está más cerca de la mesa que el all-round y este más que el defensor (${['atacante', 'allround', 'defensor'].map((e) => `${e} ${Number(suma[e]).toFixed(2)}`).join(' · ')})`);
const az9 = crearAzar(9);
const rapido = jugarPartido({ jugadorA: jugador(az9, 60), jugadorB: jugador(az9, 60), azar: az9, motorDePunto: 'rapido', registrarPuntos: true });
verificar(rapido.puntos.every((p) => p.golpes.every((g) => g.posicion === undefined && g.posicionRival === undefined)), 'el motor rápido (el mundo) no tiene posición');

console.log(`\nerrores ${errores}`);
