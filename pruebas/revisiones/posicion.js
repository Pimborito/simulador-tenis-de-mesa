// Revisión del posicionamiento (v0.63.0, etapa C paso 1; v0.63.1: la posición pesa en los golpes).
// Mira: (1) las funciones de `engine/partido/posicion.js` (el estilo manda la distancia, la zona manda el lado, las piernas protegen el
// equilibrio, la recuperación vuelve al centro, nada se pasa de los rangos ni se modifica lo que se le pasa), (2) que en los partidos
// del usuario cada golpe lleve su posición y la del rival con valores válidos, que el rápido no la traiga, que dé lo mismo con la misma
// semilla y que los estilos se paren distinto de verdad.
// Uso: node pruebas/revisiones/posicion.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { posicionInicial, alRecibir, recuperar, posicionPublica, cercaniaDe, ajusteDePosicion, descubiertoPorZona } from '../../engine/partido/posicion.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { saleAntes } from '../../engine/partido/anticipacion.js';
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
for (let n = 0; n < 500; n++) { pos = alRecibir(pos, medio, pelota(['derecha', 'medio', 'reves'][n % 3], { velocidad: (n % 7) / 6, profundidad: ['corta', 'media', 'larga'][n % 3] }), (n % 10) / 9); if (n % 2) pos = recuperar(pos, medio, { riesgo: (n % 5) / 5 }); if (pos.distancia < 0 || pos.distancia > 1 || Math.abs(pos.lateral) > 1 || pos.equilibrio < 0 || pos.equilibrio > 1 || pos.fatiga < 0 || pos.fatiga > 1) fuera = true; }
verificar(!fuera, 'en 500 golpes seguidos nada se sale de los rangos');
verificar(JSON.stringify(posicionPublica({ distancia: 0.123456, lateral: -0.5, recorrido: 0.312, contramano: 0.456, equilibrio: 0.987, fatiga: 0.1234, aprieto: 1.256 })) === '{"distancia":0.12,"cercania":"cerca","lateral":-0.5,"recorrido":0.31,"contramano":0.46,"equilibrio":0.99,"fatiga":0.12,"aprieto":1.26}', 'la posición se publica redondeada, con su cercanía, su fatiga y su aprieto');

console.log('\n1b2. Golpes que dependen de la distancia (v0.63.3)');
const lejosYa = recuperar({ distancia: 0.9, lateral: 0.8, equilibrio: 0.6, fatiga: 0 }, medio, { riesgo: 0.15, tiempo: 0.3 });
const lejosSin = recuperar({ distancia: 0.9, lateral: 0.8, equilibrio: 0.6, fatiga: 0 }, medio, { riesgo: 0.15 });
verificar(lejosYa.equilibrio > lejosSin.equilibrio, 'tirar un globo le da tiempo para acomodarse');

console.log('\n1c. Fatiga, golpes forzados y pelota estirada (v0.63.2)');
const cansado = jugador(az0, 60); cansado.estado.cansancio = 80;
const fresco = jugador(az0, 60); fresco.estado.cansancio = 0;
verificar(posicionInicial(cansado).fatiga > posicionInicial(fresco).fatiga && posicionInicial(fresco).fatiga === 0, 'entra con más fatiga el que llega cansado de la semana, y el fresco entra en cero');
const sinResistencia = jugador(az0, 60, 'allround', 60); sinResistencia.atributos.resistencia = 10;
const conResistencia = jugador(az0, 60, 'allround', 60); conResistencia.atributos.resistencia = 95;
let pa = posicionInicial(sinResistencia), pb = posicionInicial(conResistencia);
for (let k = 0; k < 20; k++) { pa = recuperar(pa, sinResistencia, { riesgo: 0.4 }); pb = recuperar(pb, conResistencia, { riesgo: 0.4 }); }
verificar(pa.fatiga > pb.fatiga && pa.fatiga <= 1, `en un peloteo de 20 golpes se cansa más el de poca resistencia (${pa.fatiga.toFixed(2)} contra ${pb.fatiga.toFixed(2)})`);
const ata = jugador(az0, 60, 'atacante'), def = jugador(az0, 60, 'defensor');
let pc = posicionInicial(ata), pd = posicionInicial(def);
for (let k = 0; k < 20; k++) { pc = recuperar(pc, ata, { riesgo: 0.4 }); pd = recuperar(pd, def, { riesgo: 0.4 }); }
verificar(pd.fatiga < pc.fatiga, 'el defensor aguanta mejor el peloteo largo que el atacante');
verificar(recuperar(aDerecha, medio, { riesgo: 0.9 }).equilibrio < recuperar(aDerecha, medio, { riesgo: 0.2 }).equilibrio, 'un golpe forzado deja más desarmado que un toque');
const cansadoEnJuego = { ...aDerecha, fatiga: 0.9 }, frescoEnJuego = { ...aDerecha, fatiga: 0 };
verificar(recuperar(cansadoEnJuego, medio, { riesgo: 0.4 }).equilibrio < recuperar(frescoEnJuego, medio, { riesgo: 0.4 }).equilibrio && Math.abs(recuperar(cansadoEnJuego, medio, { riesgo: 0.4 }).lateral) > Math.abs(recuperar(frescoEnJuego, medio, { riesgo: 0.4 }).lateral), 'cansado se acomoda peor: menos equilibrio y más lejos del centro');
const lejos = { distancia: 0.9, lateral: 0, equilibrio: 1, fatiga: 0 };
verificar(alRecibir(lejos, medio, pelota('medio', { profundidad: 'corta' }), 0.3).equilibrio < alRecibir({ ...lejos, distancia: 0.45 }, medio, pelota('medio', { profundidad: 'corta' }), 0.3).equilibrio, 'una pelota que lo saca de su distancia (corta con el jugador lejos) lo agarra con menos equilibrio');

console.log('\n1b. Lo que pesa la posición y lo que se descubre');
const parada = { distancia: 0.5, recorrido: 0, equilibrio: 1 }, apurada = { distancia: 0.5, recorrido: 0, equilibrio: 0.3 };
verificar(ajusteDePosicion(parada, pelota('medio')) > ajusteDePosicion(apurada, pelota('medio')), 'pegar más parado ayuda y pegar apurado complica');
verificar(ajusteDePosicion({ distancia: 0.9, recorrido: 0, equilibrio: 0.8 }, pelota('medio', { profundidad: 'corta' })) < ajusteDePosicion({ distancia: 0.5, recorrido: 0, equilibrio: 0.8 }, pelota('medio', { profundidad: 'corta' })), 'una pelota corta complica más a quien está lejos de la mesa');
verificar(ajusteDePosicion({ distancia: 0.1, recorrido: 0, equilibrio: 0.8 }, pelota('medio', { profundidad: 'larga', velocidad: 0.8 })) < ajusteDePosicion({ distancia: 0.5, recorrido: 0, equilibrio: 0.8 }, pelota('medio', { profundidad: 'larga', velocidad: 0.8 })), 'una pelota larga y rápida complica más a quien está pegado a la mesa');
// v0.141.0: correr de costado.
const vuelve = (saleAntes) => alRecibir(recuperar(aDerecha, medio, { riesgo: 0.4 }, saleAntes), medio, pelota('reves'), 0.4), otraVez = alRecibir(recuperar(aDerecha, medio, { riesgo: 0.4 }), medio, pelota('derecha'), 0.4);
verificar(vuelve(0).recorrido > otraVez.recorrido + 0.3 && ajusteDePosicion(vuelve(0), pelota('reves')) < ajusteDePosicion(otraVez, pelota('derecha')) - 0.1, `abrirlo a la otra punta le cuesta mucho más que repetirle la misma (corre ${vuelve(0).recorrido.toFixed(2)} contra ${otraVez.recorrido.toFixed(2)})`);
verificar(vuelve(0.25).recorrido < vuelve(0).recorrido && alRecibir(recuperar(aDerecha, medio, { riesgo: 0.4 }, 0.25), medio, pelota('derecha'), 0.4).recorrido > otraVez.recorrido, 'si sale antes para el otro lado llega mejor, pero el contrapié lo agarra peor');
const lados = (abre, repite) => ({ ctx: { observaciones: { lados: { abre, repite } } } }), lee = (jugadorQueLee) => ({ jugador: jugadorQueLee, lectura: 1 });
const sabe = jugador(az0, 60), noSabe = jugador(az0, 60); Object.assign(sabe.atributos, { lecturaTactica: 95, cabeza: 95 }); Object.assign(noSabe.atributos, { lecturaTactica: 10, cabeza: 10 });
verificar(saleAntes(lados(0, 0), lee(sabe)) === 0 && saleAntes(lados(3, 9), lee(sabe)) === 0 && saleAntes(lados(14, 1), lee(sabe)) > saleAntes(lados(3, 1), lee(sabe)), 'sale antes solo contra quien lo abre seguido, y más cuanto más lo vio');
verificar(saleAntes(lados(14, 1), lee(sabe)) > saleAntes(lados(14, 1), lee(noSabe)), 'y el que lee mejor, más');
const centro = descubiertoPorZona({ lateral: 0 }), enDerecha = descubiertoPorZona({ lateral: 0.8 });
verificar(centro.medio === 0 && centro.derecha === centro.reves && centro.derecha > 0, 'con el rival al centro, el medio no lo descubre y las puntas lo descubren igual');
verificar(enDerecha.derecha === 0 && enDerecha.reves === 1 && enDerecha.medio > 0 && enDerecha.medio < 1, 'con el rival cargado a la derecha, el revés es lo más descubierto y la derecha nada');

console.log(`\n2. En los partidos (${PARTIDOS} partidos)`);
const valida = (q) => q && q.distancia >= 0 && q.distancia <= 1 && ['cerca', 'media', 'lejos'].includes(q.cercania) && Math.abs(q.lateral) <= 1 && q.equilibrio >= 0 && q.equilibrio <= 1 && q.fatiga >= 0 && q.fatiga <= 1;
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

console.log('\n3. La posición pesa pero no rompe el balance');
// (a) Centrado: en promedio, no mueve el balance.
{
  let n = 0, total = 0;
  for (let i = 0; i < 60; i++) {
    const az = crearAzar(9000 + i); const a = jugador(az, 50 + (i % 40), estilos[i % 3]), b = jugador(az, 60, estilos[(i + 1) % 3]);
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true });
    for (const p of r.puntos) for (let k = 1; k < p.golpes.length; k++) if (p.golpes[k - 1].pelota) { total += ajusteDePosicion(p.golpes[k].posicion, p.golpes[k - 1].pelota); n += 1; }
  }
  verificar(Math.abs(total / n) < 0.01, `el efecto de la posición está centrado: promedio ${(total / n).toFixed(4)} sobre ${n} golpes`);
}
// (b) Ninguna estrategia de zona domina. Se prueban contra un rival igual que se adapta: la IA común, mandar siempre a la zona más
// descubierta, alternar las puntas sin mirar al rival (el control: mismas zonas, sin leer la posición) y mandar siempre al medio.
let alterna = 0;
const mejorZona = (pos) => { const d = descubiertoPorZona(pos); return Object.keys(d).reduce((m, z) => (d[z] > d[m] ? z : m)); };
const estrategias = {
  comun: null,
  descubierta: (sit) => mejorZona(sit.posicionRival),
  alternaPuntas: () => (alterna++ % 2 ? 'derecha' : 'reves'),
  siempreMedio: () => 'medio',
};
const jugarConEstrategia = (semilla, zonaDe) => {
  const az = crearAzar(semilla);
  let gana = 0;
  const n = 2000; // con 300 la diferencia entre dos estrategias se movía 7 puntos solo por azar
  for (let i = 0; i < n; i++) {
    const a = jugador(az, 60), b = jugador(az, 60);
    a.perfilTactico = crearPerfilTactico(a, az); b.perfilTactico = crearPerfilTactico(b, az);
    const ia = crearDecisorIA(a, a.perfilTactico, 'equilibrado', az);
    const decisorA = { ...ia };
    if (zonaDe) for (const f of ['elegirSaque', 'elegirRecepcion', 'elegirTercera', 'elegirPeloteo']) decisorA[f] = (sit) => ({ ...ia[f](sit), zona: zonaDe(sit) });
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, decisorA, motorDePunto: 'detallado' });
    if (r.ganadorId === a.id || r.ganador === 'A' || r.ganadorIndice === 0) gana += 1;
  }
  return gana / n;
};
const r = Object.fromEntries(Object.entries(estrategias).map(([nombre, f]) => [nombre, jugarConEstrategia(777, f)]));
const pct = (x) => `${Math.round(x * 100)} %`;
console.log(`   (ganan: ${Object.entries(r).map(([n, x]) => `${n} ${pct(x)}`).join(' · ')})`);
verificar(r.descubierta <= 0.65, `mandar siempre la pelota a la zona más descubierta no domina (${pct(r.descubierta)} contra un rival igual)`);
verificar(r.descubierta >= r.alternaPuntas - 0.04, `y leer al rival no es peor que alternar las puntas a ciegas (${pct(r.descubierta)} contra ${pct(r.alternaPuntas)})`);
verificar(r.alternaPuntas <= 0.65 && r.siempreMedio <= 0.5, 'las puntas ganan más que el medio pero ninguna zona fija arrasa');

// (c) La IA lee la posición del rival (v0.63.4): quien tiene lectura táctica manda más la pelota al hueco que quien no la tiene.
// v0.141.0: en los partidos, el que tiene que cruzarse falla más que al que le repiten la punta.
{
  const falla = { cruza: [0, 0], repite: [0, 0] };
  for (let i = 0; i < 300; i++) {
    const az = crearAzar(12000 + i); const x = jugarPartido({ jugadorA: jugador(az, 60), jugadorB: jugador(az, 60), azar: az, motorDePunto: 'detallado', registrarPuntos: true });
    for (const { golpes: g } of x.puntos) for (let k = 3; k < g.length; k++) { const [antes, viene] = [g[k - 3].zona, g[k - 1].zona]; if (antes === 'medio' || viene === 'medio') continue; const c = falla[antes === viene ? 'repite' : 'cruza']; c[0] += 1; if (g[k].resultado === 'error') c[1] += 1; }
  }
  const [cruza, repite] = [falla.cruza, falla.repite].map(([n, mal]) => mal / n);
  verificar(cruza - repite > 0.05 && cruza - repite < 0.15, `de punta a punta falla más que en la misma punta (${pct(cruza)} contra ${pct(repite)})`);
}

console.log('\n3c. La IA aprovecha el hueco (v0.63.4)');
const frecuenciaDeHueco = (lectura, cabeza, estilo) => {
  const az = crearAzar(4242);
  let hueco = 0, total = 0, gana = 0;
  const n = 150;
  for (let i = 0; i < n; i++) {
    const a = jugador(az, 60, estilo), b = jugador(az, 60, estilo);
    a.atributos.lecturaTactica = lectura; a.atributos.cabeza = cabeza;
    a.perfilTactico = crearPerfilTactico(a, az); b.perfilTactico = crearPerfilTactico(b, az);
    const ia = crearDecisorIA(a, a.perfilTactico, 'equilibrado', az);
    const decisorA = { ...ia };
    for (const f of ['elegirSaque', 'elegirRecepcion', 'elegirTercera', 'elegirPeloteo']) decisorA[f] = (sit) => {
      const e = ia[f](sit);
      if (sit.posicionRival) { const d = descubiertoPorZona(sit.posicionRival); if (d[mejorZona(sit.posicionRival)] >= 0.15) { total += 1; if (e.zona === mejorZona(sit.posicionRival)) hueco += 1; } }
      return e;
    };
    const r = jugarPartido({ jugadorA: a, jugadorB: b, azar: az, decisorA, motorDePunto: 'detallado' });
    if (r.ganadorId === a.id || r.ganador === 'A' || r.ganadorIndice === 0) gana += 1;
  }
  return { hueco: hueco / total, gana: gana / n };
};
const ciego = frecuenciaDeHueco(10, 10, 'allround'), lector = frecuenciaDeHueco(95, 95, 'allround');
console.log(`   (al hueco: sin lectura ${pct(ciego.hueco)}, con lectura ${pct(lector.hueco)}; ganan ${pct(ciego.gana)} y ${pct(lector.gana)} contra un rival igual)`);
verificar(lector.hueco > ciego.hueco + 0.1, 'con mucha lectura táctica la IA manda más la pelota a la zona descubierta que con poca');
verificar(lector.gana <= 0.7, `leer el hueco ayuda pero no arrasa (${pct(lector.gana)} contra un rival igual)`);
const atacante = frecuenciaDeHueco(95, 95, 'atacante'), defensor = frecuenciaDeHueco(95, 95, 'defensor');
verificar(atacante.hueco > defensor.hueco, `el atacante busca más el hueco que el defensor (${pct(atacante.hueco)} contra ${pct(defensor.hueco)})`);

console.log(`\nerrores ${errores}`);
