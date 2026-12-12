// Prueba de vidas seguidas (v0.31): una sola partida que pasa por varias vidas con los decisores automáticos: jugador,
// entrenador (con club propio si puede), retiro y renacer (alternando persona nueva y heredero) sin cortar el mundo.
// Mide la velocidad por semana, el tamaño del guardado y la estabilidad (sin excepciones, sin jugadores sueltos de clubes
// cerrados, el guardado cargado sigue igual) a lo largo de más de cien años de juego. Tarda: unos 25 s por año de juego.
//
// Uso: node pruebas/vidasSeguidas.js [vidas] [semilla] [fundar|comprar]
// Qué tiene que dar: ninguna excepción; cada vida cierra con retiro; el guardado no crece sin freno (partida.vidas son resúmenes);
// la velocidad por semana no se degrada; al final "vidas N" y "errores 0".

import { crearPartida } from '../engine/carrera/partida.js';
import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos, decidirRenacer } from '../engine/carrera/decisorAutomatico.js';
import { abrirUnClub } from '../engine/club/decisorAutomatico.js';
import { empaquetar, desempaquetar } from '../guardado/formato.js';
import { SEMANAS_POR_ANIO } from '../engine/mundo.js';

const cantidad = Number(process.argv[2] ?? 3);
const semilla = Number(process.argv[3] ?? 21);
const modoClub = process.argv[4];
let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };

const partida = crearPartida({ semilla, arranque: 'deGrande', familia: 'media' });
const inicio = Date.now();
let desde = Date.now();
let semanasDesde = 0;
let aniosDeJuego = 0;
const filas = [];
let abrioClub = false;

while (partida.vidas.length < cantidad || partida.etapa === 'retirado') {
  if (partida.etapa === 'retirado') {
    const v = partida.vidas.at(-1);
    console.log(`\n--- vida ${partida.vidas.length} terminada: ${v.nombre}, ${v.retiro.edad} años (${v.retiro.motivo}), puntaje ${v.puntaje}, títulos ${JSON.stringify(v.titulos)}, formados ${v.entrenador?.alumnosFormados}, patrimonio real ${Math.round(v.retiro.patrimonioReal / 1000)}k`);
    if (v.retiro.motivo === 'quiebra') {
      const miles = (n) => `${Math.round(n / 1000)}k`;
      console.log('  economía de los últimos años:');
      for (const a of partida.economia.anios.slice(-6)) console.log(`   ${a.anio} saldo ${miles(a.saldo)} ingresos ${JSON.stringify(Object.fromEntries(Object.entries(a.ingresos).map(([k, m]) => [k, miles(m)])))} gastos ${JSON.stringify(Object.fromEntries(Object.entries(a.gastos).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, m]) => [k, miles(m)])))}`);
      console.log('  clubes propios:', JSON.stringify(partida.entrenador?.clubesPropios ?? []).slice(0, 400), '| cierre del jugador:', JSON.stringify(partida.carrera.cierre), '| préstamos', JSON.stringify(partida.economia.prestamos).slice(0, 300));
    }
    if (partida.vidas.length >= cantidad) break;
    const r = decidirRenacer(partida);
    verificar(r.ok, `renace (${partida.vidas.length % 2 === 1 ? 'heredero' : 'nuevo'}): ${r.usuario?.nombre}, ${r.usuario?.edad} años`);
    abrioClub = false;
    continue;
  }
  if (modoClub && !abrioClub && partida.etapa === 'entrenador' && partida.entrenador.rol === 'principal' && !partida.club) {
    if (abrirUnClub(partida, modoClub)) abrioClub = true;
  }
  const anio = partida.mundo.anio;
  const r = jugarSemana(partida, decisionesDeLaSemana(partida));
  responderFrenos(partida, r.frenos);
  semanasDesde += 1;
  if (partida.mundo.anio !== anio) {
    aniosDeJuego += 1;
    const ms = (Date.now() - desde) / semanasDesde;
    const activos = partida.mundo.clubes.filter((c) => !c.cerrado).length;
    filas.push({ anio: partida.mundo.anio, ms });
    if (aniosDeJuego % 5 === 0) {
      const mb = (empaquetar(partida).length / 1048576).toFixed(1);
      console.log(`${partida.mundo.anio} (${aniosDeJuego} años) vida ${partida.vidas.length + 1} ${partida.etapa} ${partida.usuario.edad}a | ${ms.toFixed(0)} ms/semana | guardado ${mb} MB | jugadores ${partida.mundo.jugadores.length} clubes ${activos}`);
      desde = Date.now(); semanasDesde = 0;
    }
  }
}

console.log('\nResumen');
const mundo = partida.mundo;
const sueltos = mundo.jugadores.filter((j) => !j.retirado && j.clubId && mundo.clubes.find((c) => c.id === j.clubId)?.cerrado);
verificar(sueltos.length === 0, 'ningún jugador activo en un club cerrado');
verificar(partida.vidas.length === cantidad && partida.vidas.every((v) => v.retiro && Number.isFinite(v.puntaje)), `${cantidad} vidas terminadas con retiro y puntaje`);
const texto = empaquetar(partida);
const copia = desempaquetar(texto);
verificar(JSON.stringify(copia.vidas) === JSON.stringify(partida.vidas) && copia.etapa === 'retirado', 'el guardado final se carga y conserva las vidas');
const primeras = filas.slice(0, 10).reduce((s, f) => s + f.ms, 0) / Math.min(10, filas.length);
const ultimas = filas.slice(-10).reduce((s, f) => s + f.ms, 0) / Math.min(10, filas.length);
verificar(ultimas < primeras * 1.6, `la velocidad no se degrada (primeros años ${primeras.toFixed(0)} ms/semana, últimos ${ultimas.toFixed(0)})`);
console.log(`vidas ${partida.vidas.length}; ${aniosDeJuego} años de juego en ${((Date.now() - inicio) / 60000).toFixed(1)} minutos; guardado ${(texto.length / 1048576).toFixed(1)} MB`);
console.log(`errores ${errores}`);
process.exit(errores ? 1 : 0);
