// Prueba de vidas (v0.25): partidas completas del usuario con el decisor automático (engine/carrera/decisorAutomatico.js),
// una o más por arranque, para ver hasta dónde llega cada uno: nivel, división, rankings, títulos, clubes, lesiones,
// rivales y cómo termina la etapa de jugador. El mundo entero avanza con cada vida, así que tarda lo mismo que
// pruebas/carreras.js por año (unos 25 s por año y vida en la computadora).
//
// Uso: node pruebas/vidas.js [años] [vidas por arranque] [semilla] [arranques separados por coma] [años de entrenador] [familia] [fundar|comprar]
// Con el último argumento, el entrenador abre un club propio apenas cumple los requisitos y lo maneja con el decisor del club.
// La familia (apretada, media o pudiente; si falta, se sortea) cambia la plata: la tabla de la economía muestra por año
// lo que entró, lo que salió, el saldo y lo que se le bloqueó por no tener plata.
// Con años de entrenador (v0.26), si la vida sigue de jugador al terminar los años se retira y juega la etapa entrenador
// con el decisor automático (engine/entrenador/): ayudante, cursos, alumnos, scouting y ofertas de principal.
// Qué tiene que dar: ninguna excepción; de chico llega más alto que de grande; la relación con el profe se mueve; hay
// cambios de club, pedidos aceptados (más con la edad) y la etapa de jugador se cierra por retiro, lesión u oferta.

import { crearPartida } from '../engine/carrera/partida.js';
import { jugarSemana } from '../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../engine/carrera/decisorAutomatico.js';
import { resumenDeLegado } from '../engine/carrera/legado.js';
import { retirarse } from '../engine/carrera/partida.js';
import { alumnosDelEntrenador } from '../engine/entrenador/profeDelUsuario.js';
import { resumenDelEntrenador } from '../engine/entrenador/prestigio.js';
import { nivelGeneral } from '../engine/jugador.js';
import { abrirUnClub } from '../engine/club/decisorAutomatico.js';
import { sociosDelClub } from '../engine/club/socios.js';
import { SEMANAS_POR_ANIO } from '../engine/mundo.js';

const anios = Number(process.argv[2] ?? 3);
const vidas = Number(process.argv[3] ?? 1);
const semilla = Number(process.argv[4] ?? 11);
const arranques = (process.argv[5] ?? 'deChico,deAdolescente,deGrande').split(',');
const aniosDeEntrenador = Number(process.argv[6] ?? 0);
const familia = process.argv[7];
const modoClub = process.argv[8]; // 'fundar' o 'comprar': en cuanto puede, el entrenador abre un club propio (v0.29)
const suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const miles = (n) => `${Math.round(n / 1000)}k`;

for (const arranque of arranques) {
  for (let v = 0; v < vidas; v++) {
    const inicio = Date.now();
    const partida = crearPartida({ semilla: semilla + v * 101, arranque, familia });
    const { usuario } = partida;
    const pedidos = { semanas: 0, aceptados: 0, porEdad: {} };
    const decisiones = [];
    const frenosVistos = {};
    const bloqueados = {};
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
      for (const f of r.frenos) {
        frenosVistos[f.tipo] = (frenosVistos[f.tipo] ?? 0) + 1;
        for (const b of f.bloqueos ?? []) bloqueados[b.concepto] = (bloqueados[b.concepto] ?? 0) + 1;
      }
      decisiones.push(...responderFrenos(partida, r.frenos).map((h) => `${partida.mundo.anio}:${h}`));
    }
    if (aniosDeEntrenador > 0 && partida.etapa === 'jugador') retirarse(partida);
    const entrenadores = etapaEntrenador(partida, aniosDeEntrenador, frenosVistos, decisiones);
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
    console.log(`  --- economía (${partida.economia.familia.tipo}; índice ${partida.economia.indice.toFixed(2)}; saldo ${miles(partida.economia.saldo)}; pico de deuda ${miles(partida.economia.picoDeDeuda)}; préstamos ${partida.economia.prestamos.length})`);
    console.log('  año   entró    salió   saldo  principales entradas / salidas');
    for (const a of partida.economia.anios) {
      const top = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([c, m]) => `${c} ${miles(m)}`).join(', ');
      console.log(`  ${a.anio} ${miles(suma(a.ingresos)).padStart(7)} ${miles(suma(a.gastos)).padStart(7)} ${miles(a.saldo).padStart(7)}  ${top(a.ingresos)} / ${top(a.gastos)}`);
    }
    console.log('  bloqueado por falta de plata', JSON.stringify(bloqueados));
    console.log('  pedidos al profe: aceptados', `${pedidos.aceptados}/${pedidos.semanas}`, 'por edad', JSON.stringify(Object.fromEntries(Object.entries(pedidos.porEdad).map(([e, [n, s]]) => [e, `${s}/${n}`]))));
    console.log('  rivales', legado.rivales.map((r) => `${r.nombre} ${r.ganados}-${r.partidos - r.ganados}`).join(', ') || '-');
    console.log('  frenos', JSON.stringify(frenosVistos));
    console.log('  decisiones', decisiones.join(' ') || '-');
    if (entrenadores) {
      console.log('  --- etapa entrenador');
      console.log('  año  edad rol        club            alumnos nivel medio formados prestigio curso practica pedidos club');
      for (const f of entrenadores.anios) console.log(`  ${f.anio} ${String(f.edad).padStart(4)} ${String(f.rol).padEnd(10)} ${String(f.club).padEnd(15)} ${String(f.alumnos).padStart(7)} ${f.nivelMedio.toFixed(1).padStart(10)} ${String(f.formados).padStart(8)} ${f.prestigio.toFixed(1).padStart(9)} ${String(f.curso).padStart(5)} ${String(f.practica).padStart(8)} ${f.pedidos} ${f.propio}`);
      console.log('  resumen', JSON.stringify(resumenDelEntrenador(partida)));
      console.log('  decisiones del entrenador', decisiones.filter((d) => /ayudante|principal/.test(d)).join(' ') || '-');
    }
    console.log('  frenos totales', JSON.stringify(frenosVistos));
  }
}

/** Juega la etapa entrenador con el decisor automático. @returns {{ anios: Array }|null} */
function etapaEntrenador(partida, anios, frenosVistos, decisiones) {
  if (partida.etapa !== 'entrenador' || anios <= 0) return null;
  const filas = [];
  let pedidos = 0;
  let abrioClub = false;
  const foto = () => {
    const { entrenador, mundo } = partida;
    const alumnos = alumnosDelEntrenador(mundo, entrenador);
    filas.push({
      anio: mundo.anio, edad: partida.usuario.edad, rol: entrenador.rol ?? 'sin club', club: entrenador.clubId ?? '-', alumnos: alumnos.length,
      nivelMedio: alumnos.length ? alumnos.reduce((s, a) => s + nivelGeneral(a), 0) / alumnos.length : 0,
      propio: partida.club ? `${partida.club.origen} ${sociosDelClub(mundo, partida.club.clubId).length} socios, caja ${Math.round(partida.club.caja.saldo / 1000)}k` : '-',
      formados: entrenador.alumnosFormados, prestigio: entrenador.prestigio, curso: entrenador.formacion.nivel, practica: entrenador.practica, pedidos,
    });
  };
  for (let s = 0; s < anios * SEMANAS_POR_ANIO && partida.etapa === 'entrenador'; s++) {
    const anio = partida.mundo.anio;
    if (modoClub && !partida.club && !abrioClub && partida.entrenador.rol === 'principal') {
      const hecho = abrirUnClub(partida, modoClub);
      if (hecho) { abrioClub = true; decisiones.push(`${partida.mundo.anio}:${hecho}`); }
    }
    const r = jugarSemana(partida, decisionesDeLaSemana(partida));
    for (const f of r.frenos) {
      frenosVistos[f.tipo] = (frenosVistos[f.tipo] ?? 0) + 1;
      if (f.tipo === 'pedidoDeAlumno') pedidos += f.pedidos.length;
    }
    decisiones.push(...responderFrenos(partida, r.frenos).map((h) => `${partida.mundo.anio}:${h}`));
    if (partida.mundo.anio !== anio) foto();
  }
  return { anios: filas };
}
