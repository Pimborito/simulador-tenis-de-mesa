// Revisión del motor de punto detallado (v0.62.0, etapa B paso 1): se usa solo en los partidos del usuario, y cada golpe bueno deja una pelota
// con estado coherente. En la v0.62.0 daba exactamente lo mismo que el motor rápido con la misma semilla; desde la v0.62.1 (golpes nuevos) esa
// paridad exacta ya no vale y el balance se compara con tolerancia en `golpes-ampliados.js`.
// Uso: node pruebas/revisiones/punto-detallado.js [partidos]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido, jugarPartidoDobles, jugarPartidoPorPasos } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { crearPelota, ZONAS_FINAS } from '../../engine/partido/pelota.js';
import { SAQUES, SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO } from '../../data/golpes.js';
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
const sinPelotas = (r) => JSON.stringify(r, (k, v) => (k === 'pelota' ? undefined : v));

console.log('1. Cuál motor juega cada partido');
const az2 = crearAzar(11);
const npcA = jugador(az2, 60, 'allround'), npcB = jugador(az2, 60, 'allround');
const rNpc = jugarPartido({ jugadorA: npcA, jugadorB: npcB, azar: az2, registrarPuntos: true });
verificar(rNpc.puntos.every((p) => p.golpes.every((g) => !('pelota' in g))), 'entre jugadores del mundo (sin esNpc === false) juega el rápido: sin pelota en los golpes');
const az3 = crearAzar(11);
const usuario = jugador(az3, 60, 'allround'); usuario.esNpc = false;
const rival = jugador(az3, 60, 'allround'); rival.esNpc = true;
const rUsu = jugarPartido({ jugadorA: usuario, jugadorB: rival, azar: az3, registrarPuntos: true });
verificar(rUsu.puntos.some((p) => p.golpes.some((g) => g.pelota)), 'cuando juega el usuario (esNpc === false) juega el detallado: los golpes traen pelota');
const az4 = crearAzar(11);
const u2 = jugador(az4, 60, 'allround'); u2.esNpc = false;
const r2 = jugador(az4, 60, 'allround');
const forzado = jugarPartido({ jugadorA: u2, jugadorB: r2, azar: az4, registrarPuntos: true, motorDePunto: 'rapido' });
verificar(forzado.puntos.every((p) => p.golpes.every((g) => !('pelota' in g))), 'se puede forzar el rápido con motorDePunto');

console.log('\n2. La pelota es coherente');
const catalogo = { saque: SAQUES_DETALLADOS, recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };
let golpesVistos = 0, malos = 0;
const visto = new Set();
for (const p of rUsu.puntos) for (const g of p.golpes) {
  if (g.resultado === 'error') { if (g.pelota) malos += 1; continue; }
  golpesVistos += 1;
  const def = catalogo[g.fase][g.golpe].pelota;
  const pe = g.pelota;
  visto.add(`${g.fase}:${g.golpe}`);
  const bien = pe && pe.efecto === def.efecto && pe.altura === def.altura && pe.profundidad === def.profundidad && pe.zona === g.zona
    && pe.intensidad >= 0 && pe.intensidad <= 1 && pe.velocidad >= 0 && pe.velocidad <= 1 && ZONAS_FINAS.includes(pe.zonaFina) && pe.calidad === Math.round(g.calidad * 100) / 100
    && (pe.efecto !== 'ninguno' || pe.intensidad === 0);
  if (!bien) malos += 1;
}
verificar(golpesVistos > 100 && malos === 0, `los ${golpesVistos} golpes de un partido tienen una pelota que coincide con su golpe, su zona y su calidad`);
const dura = crearPelota(SAQUES.cortoAbajo, 0.9, 'derecha'), floja = crearPelota(SAQUES.cortoAbajo, 0.2, 'derecha');
verificar(dura.velocidad > floja.velocidad && dura.intensidad > floja.intensidad, 'una pelota mejor sale con más efecto y más rápida');
verificar(crearPelota(SAQUES.largoRapido, 0.8, 'medio').zonaFina === 'codo' && crearPelota(SAQUES.largoRapido, 0.8, 'reves').zonaFina === 'anguloReves' && crearPelota(SAQUES.largoRapido, 0.3, 'reves').zonaFina === 'reves', 'zona fina: el medio es el codo y una pelota muy buena a las puntas sale en ángulo');

// El que devuelve recibe la pelota en la situación
const az5 = crearAzar(21);
const a5 = jugador(az5, 62, 'allround'), b5 = jugador(az5, 62, 'atacante');
a5.perfilTactico = crearPerfilTactico(a5, az5); b5.perfilTactico = crearPerfilTactico(b5, az5);
const visteSit = { recepcion: 0, tercera: 0, peloteo: 0, malas: 0 };
const espia = (ia, fase) => (sit) => { visteSit[fase] += 1; if (!sit.pelotaQueLlega || !sit.pelotaQueLlega.efecto) visteSit.malas += 1; return ia[fase === 'recepcion' ? 'elegirRecepcion' : fase === 'tercera' ? 'elegirTercera' : 'elegirPeloteo'](sit); };
const iaA = crearDecisorIA(a5, a5.perfilTactico, 'equilibrado', az5);
const decisorA = { ...iaA, elegirRecepcion: espia(iaA, 'recepcion'), elegirTercera: espia(iaA, 'tercera'), elegirPeloteo: espia(iaA, 'peloteo') };
jugarPartido({ jugadorA: a5, jugadorB: b5, azar: az5, decisorA, motorDePunto: 'detallado', mejorDe: 3 });
verificar(visteSit.recepcion > 0 && visteSit.tercera > 0 && visteSit.peloteo > 0 && visteSit.malas === 0, `cada decisor recibe la pelota que tiene que devolver (${visteSit.recepcion} recepciones, ${visteSit.tercera} terceras, ${visteSit.peloteo} peloteos)`);

console.log(`\nerrores ${errores}`);
