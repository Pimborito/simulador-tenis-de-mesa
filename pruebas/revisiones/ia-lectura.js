// Revisión de la libreta de la IA (v0.61.0, etapa D paso 1) y de lo que la IA hace con ella (v0.61.1, paso 2).
// Paso 1: cada jugador anota lo que muestra (saques, recepciones, terceras y peloteos con su zona) y cómo le va (balance de puntos ganados y
// perdidos por golpe y por zona); anotar no gasta azar ni cambia ningún resultado.
// Uso: node pruebas/revisiones/ia-lectura.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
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

console.log('1. La libreta cierra con el partido');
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
  if (sumaCeldas(balA.golpes) >= sumaCeldas(balA.zonas)) zonasOk += 1;
}
verificar(coherentes === PARTIDOS, `en los ${PARTIDOS} partidos el total de cada libreta es la cantidad de puntos y lo ganado coincide con el marcador (${coherentes})`);
verificar(conTerceras === PARTIDOS, 'todos los partidos anotan terceras bolas');
verificar(conPeloteos > PARTIDOS * 0.9, `casi todos anotan peloteo (${conPeloteos})`);
verificar(zonasOk === PARTIDOS, 'las zonas se anotan como mucho una vez por golpe');

console.log(`\nerrores ${errores}`);
