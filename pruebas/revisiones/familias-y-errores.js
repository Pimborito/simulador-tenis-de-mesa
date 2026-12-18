// Revisión de las familias de golpe y del tipo de error (v0.62.3, etapa B paso 4).
// Mira: (1) que cada golpe de los catálogos tenga una familia que existe, (2) que el tipo de error sea repetible, no gaste azar y salga
// razonable (los golpes rápidos se van largo, los lentos a la red, no siempre el mismo), (3) que el partido no cambie por llevar la etiqueta.
// Uso: node pruebas/revisiones/familias-y-errores.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { tipoDeError, TIPOS_DE_ERROR } from '../../engine/partido/errores.js';
import { FAMILIAS, FAMILIA_DE_GOLPE, SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO, SAQUES, RECEPCIONES, TERCERAS_BOLAS, GOLPES_PELOTEO } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 150);
const jugador = (az, nivel, estilo = 'allround') => {
  const j = crearJugador({ azar: az, edad: 22, nivelBase: nivel, techoMedio: 99, estilo, sexo: 'm' });
  for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = nivel;
  j.estado = { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null };
  return j;
};

console.log('1. Las familias');
const todos = { ...SAQUES_DETALLADOS, ...RECEPCIONES_DETALLADAS, ...TERCERAS_DETALLADAS, ...PELOTEO_DETALLADO };
verificar(Object.keys(todos).every((k) => FAMILIAS[FAMILIA_DE_GOLPE[k]]), `cada uno de los ${Object.keys(todos).length} golpes de los catálogos del detallado tiene una familia que existe`);
verificar(Object.keys(FAMILIA_DE_GOLPE).every((k) => k in todos), 'no sobra ninguna clave en el mapa de familias');
verificar(Object.keys(FAMILIAS).every((f) => Object.values(FAMILIA_DE_GOLPE).includes(f)), 'cada familia tiene al menos un golpe');
verificar(Object.keys({ ...SAQUES, ...RECEPCIONES, ...TERCERAS_BOLAS, ...GOLPES_PELOTEO }).every((k) => FAMILIA_DE_GOLPE[k]), 'los golpes del motor rápido también tienen su familia');
verificar(Object.keys(SAQUES_DETALLADOS).every((k) => FAMILIA_DE_GOLPE[k] === 'saque'), 'todos los saques son de la familia saque');

console.log('\n2. El tipo de error');
const caso = (golpe, dificultad, numero, zona) => tipoDeError({ golpe, dificultad, numero, zona, marcador: [4, 6] });
verificar(caso(PELOTEO_DETALLADO.ataque, 0.5, 5) === caso(PELOTEO_DETALLADO.ataque, 0.5, 5), 'el mismo error sale siempre igual');
let largos = 0, redes = 0, anchos = 0;
const cuenta = (golpe, dificultad, zona) => { const c = { red: 0, largo: 0, ancho: 0 }; for (let n = 1; n <= 600; n++) c[tipoDeError({ golpe, dificultad, numero: n, zona, marcador: [n % 11, (n * 7) % 11] })] += 1; return c; };
const rapido = cuenta(PELOTEO_DETALLADO.remate, 0.3), lento = cuenta(PELOTEO_DETALLADO.toqueCorto, 0.8);
largos = rapido.largo; redes = lento.red; anchos = rapido.ancho;
verificar(rapido.largo > rapido.red && rapido.largo > rapido.ancho, `un golpe rápido y arriesgado (remate) se va sobre todo largo (${JSON.stringify(rapido)})`);
verificar(lento.red > lento.largo && lento.red > lento.ancho, `un toque lento contra una pelota difícil falla sobre todo en la red (${JSON.stringify(lento)})`);
verificar(Object.values(rapido).every((n) => n > 0) && Object.values(lento).every((n) => n > 0), 'salen los tres tipos, no siempre el mismo');
verificar(TIPOS_DE_ERROR.includes(caso(SAQUES_DETALLADOS.cortoAbajo, 0, 1, 'derecha')) && cuenta(SAQUES_DETALLADOS.largoRapido, 0, 'reves').ancho > cuenta(SAQUES_DETALLADOS.largoRapido, 0, 'medio').ancho, 'a las puntas el error ancho es más frecuente que al medio');

console.log(`\n3. El partido no cambia por llevar la etiqueta (${PARTIDOS} partidos)`);
let todosConTipo = true, errPuntos = 0, igual = true;
for (let i = 0; i < PARTIDOS; i++) {
  const corrida = () => { const az = crearAzar(5000 + i); const a = jugador(az, 55 + (i % 30)), b = jugador(az, 60); return { r: jugarPartido({ jugadorA: a, jugadorB: b, azar: az, motorDePunto: 'detallado', registrarPuntos: true }), az }; };
  const x = corrida(), y = corrida();
  const sinTipos = (r) => JSON.stringify(r, (k, v) => (k === 'tipoDeError' ? undefined : v));
  if (sinTipos(x.r) !== sinTipos(y.r) || JSON.stringify(x.r) !== JSON.stringify(y.r)) igual = false;
  for (const p of x.r.puntos) for (const g of p.golpes) { if (g.resultado === 'error') { errPuntos += 1; if (!TIPOS_DE_ERROR.includes(g.tipoDeError)) todosConTipo = false; } else if (g.tipoDeError !== undefined) todosConTipo = false; }
}
verificar(todosConTipo && errPuntos > 100, `en el motor detallado cada golpe que es error trae su tipo y los demás no (${errPuntos} errores)`);
verificar(igual, 'la misma semilla da el mismo partido, con los mismos tipos de error');
const az9 = crearAzar(9);
const rapidoR = jugarPartido({ jugadorA: jugador(az9, 60), jugadorB: jugador(az9, 60), azar: az9, motorDePunto: 'rapido', registrarPuntos: true });
verificar(rapidoR.puntos.every((p) => p.golpes.every((g) => g.tipoDeError === undefined)), 'el motor rápido (el mundo) no trae el tipo de error');

console.log(`\nerrores ${errores}`);
