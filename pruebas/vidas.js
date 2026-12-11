// Prueba de vidas (v0.25): partidas completas del usuario con el decisor automático (engine/carrera/decisorAutomatico.js),
// una o más por arranque, para ver hasta dónde llega cada uno: nivel, división, rankings, títulos, clubes, lesiones,
// rivales y cómo termina la etapa de jugador. El mundo entero avanza con cada vida, así que tarda lo mismo que
// pruebas/carreras.js por año (unos 25 s por año y vida en la computadora).
//
// Uso: node pruebas/vidas.js [años] [vidas por arranque] [semilla] [arranques separados por coma]
// Qué tiene que dar: ninguna excepción; de chico llega más alto que de grande; la relación con el profe se mueve; hay
// cambios de club, pedidos aceptados (más con la edad) y la etapa de jugador se cierra por retiro, lesión u oferta.

import { crearPartida } from '../engine/carrera/partida.js';
import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../engine/carrera/decisorAutomatico.js';
import { resumenDeLegado } from '../engine/carrera/legado.js';
import { nivelGeneral } from '../engine/jugador.js';
import { SEMANAS_POR_ANIO } from '../engine/mundo.js';

const anios = Number(process.argv[2] ?? 3);
const vidas = Number(process.argv[3] ?? 1);
const semilla = Number(process.argv[4] ?? 11);
const arranques = (process.argv[5] ?? 'deChico,deAdolescente,deGrande').split(',');

for (const arranque of arranques) {
  for (let v = 0; v < vidas; v++) {
    const inicio = Date.now();
    const partida = crearPartida({ semilla: semilla + v * 101, arranque });
    const { usuario } = partida;
    const pedidos = { semanas: 0, aceptados: 0, porEdad: {} };
    const decisiones = [];
    const frenosVistos = {};
    let semanas = 0;
    for (; semanas < anios * SEMANAS_POR_ANIO && partida.etapa === 'jugador'; semanas++) {
      const d = decisionesDeLaSemana(partida);
      const r = jugarSemana(partida, d);
      if (r.pedido) {
        pedidos.semanas += 1;
        if (r.pedido.aceptado) pedidos.aceptados += 1;
        const e = (pedidos.porEdad[usuario.edad] ??= [0, 0]);
        e[0] += 1;
        if (r.pedido.aceptado) e[1] += 1;
      }
      for (const f of r.frenos) frenosVistos[f.tipo] = (frenosVistos[f.tipo] ?? 0) + 1;
      decisiones.push(...responderFrenos(partida, r.frenos).map((h) => `${partida.mundo.anio}:${h}`));
    }
    const legado = partida.legado ?? resumenDeLegado(partida);
    console.log(`\n=== ${arranque} (vida ${v + 1}, semilla ${semilla + v * 101}) — ${usuario.nombre}, ${usuario.sexo === 'f' ? 'dama' : 'caballero'}, ${usuario.estilo}, talento ${usuario.talento}`);
    console.log(`  ${semanas} semanas en ${((Date.now() - inicio) / 1000).toFixed(0)} s; etapa: ${partida.etapa}${partida.carrera.cierre ? ` (cierre: ${partida.carrera.cierre.motivo} a los ${partida.carrera.cierre.edad})` : ''}`);
    console.log('  año  edad club            nivel div      FeTeMBA Nac. Mundo partidos rel. ocupación');
    for (const a of partida.carrera.anios) {
      console.log(`  ${a.anio} ${String(a.edad).padStart(4)} ${String(a.clubId).padEnd(15)} ${a.nivel.toFixed(1).padStart(5)} ${String(a.division).padEnd(8)} ${String(a.puestoFetemba ?? '-').padStart(7)} ${String(a.puestoNacional ?? '-').padStart(4)} ${String(a.puestoMundial ?? '-').padStart(5)} ${String(a.partidos).padStart(8)} ${String(a.relacionProfe).padStart(4)} ${a.ocupacion}`);
    }
    console.log('  nivel hoy', nivelGeneral(usuario).toFixed(1), '| mejores', JSON.stringify(legado.mejores));
    console.log('  títulos', JSON.stringify(legado.titulos), '| medallas', JSON.stringify(legado.medallasInternacionales));
    console.log('  partidos', legado.partidos, 'ganados', legado.ganados, '| lesiones', legado.lesiones, '| clubes', legado.clubes.join(' > '));
    console.log('  pedidos al profe: aceptados', `${pedidos.aceptados}/${pedidos.semanas}`, 'por edad', JSON.stringify(Object.fromEntries(Object.entries(pedidos.porEdad).map(([e, [n, s]]) => [e, `${s}/${n}`]))));
    console.log('  rivales', legado.rivales.map((r) => `${r.nombre} ${r.ganados}-${r.partidos - r.ganados}`).join(', ') || '-');
    console.log('  frenos', JSON.stringify(frenosVistos));
    console.log('  decisiones', decisiones.join(' ') || '-');
    if (partida.entrenador) console.log('  perfil de entrenador', JSON.stringify({ ...partida.entrenador, reputacion: undefined }));
  }
}
