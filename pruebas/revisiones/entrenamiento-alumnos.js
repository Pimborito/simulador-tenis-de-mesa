// Revisión del entrenamiento de los alumnos del entrenador (v0.70.0): lo que cada alumno hizo y ganó en la semana, por la API (pantalla
// `entrenamientoDeAlumnos`). Lo central: el observador solo mira (el mundo y el azar quedan iguales con o sin él) y lo que muestra es lo que
// calculó `simularSemana` para cada alumno.
// Uso: node pruebas/revisiones/entrenamiento-alumnos.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { avanzarSemanaMundo } from '../../engine/mundo.js';
import { observarEntrenamientoDeAlumnos } from '../../engine/entrenador/entrenamientoDeAlumnos.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };

function nueva() {
  const p = crearPartida({ semilla: argumento(0, 5), arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  for (let i = 0; i < 3; i++) jugarSemanaEntrenador(p, {});
  p.economia.saldo = 5e7;
  return p;
}

console.log('1. Qué entrenó cada alumno');
{
  const p = nueva();
  const antes = alumnosDelEntrenador(p.mundo, p.entrenador).map((a) => a.id);
  jugarSemanaEntrenador(p, {});
  const u = p.ultimaSemana.alumnos;
  verificar(u.anio > 0 && u.semana > 0 && antes.length >= 2, `figura la semana y los ${antes.length} alumnos de la semana`);
  verificar(antes.every((id) => u.porAlumno[id]), 'cada alumno tiene su resumen');
  verificar(antes.every((id) => { const d = u.porAlumno[id]; return d.sesiones === Object.values(d.porTipo).reduce((s, n) => s + n, 0) && d.sesiones === Object.values(d.estadosDelDia).reduce((s, n) => s + n, 0); }), 'las sesiones cuadran con los tipos y con los estados del día');
  verificar(antes.some((id) => u.porAlumno[id].sesiones > 0 && Object.keys(u.porAlumno[id].ganancias).length > 0), 'quien entrena tiene ganancias por atributo');
}

console.log('\n2. Mirar no cambia nada');
{
  const a = nueva(); const b = nueva();
  const ids = alumnosDelEntrenador(a.mundo, a.entrenador).map((x) => x.id);
  const opciones = { tecnico: null };
  avanzarSemanaMundo(a.mundo, a.azar, opciones);
  avanzarSemanaMundo(b.mundo, b.azar, { ...opciones, alEntrenarUnJugador: observarEntrenamientoDeAlumnos(ids).alEntrenar });
  verificar(JSON.stringify(a.mundo) === JSON.stringify(b.mundo), 'el mundo queda igual con y sin observador');
  verificar(a.azar.entero(1, 1e9) === b.azar.entero(1, 1e9), 'el azar queda en el mismo punto');
}

console.log('\n3. Lesión y omitidas');
{
  const p = nueva();
  const [a1] = alumnosDelEntrenador(p.mundo, p.entrenador);
  a1.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  jugarSemanaEntrenador(p, {});
  const d = p.ultimaSemana.alumnos.porAlumno[a1.id];
  verificar(d && ((d.omitidas.lesion ?? 0) > 0 || d.sesiones === 0), 'un alumno lesionado figura con sus franjas omitidas por lesión');
}

console.log('\n4. Pantalla, guardado y partidas viejas');
{
  const p = nueva();
  jugarSemanaEntrenador(p, {});
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.ultimaSemana.alumnos) === JSON.stringify(p.ultimaSemana.alumnos), 'guardada y cargada, muestra lo mismo');
  const v = crearJuego({ partida: cargada, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeAlumnos' });
  const d = v.datos;
  const ids = alumnosDelEntrenador(cargada.mundo, cargada.entrenador).map((x) => x.id);
  verificar(v.ok && d.alumnos.length === ids.length && d.alumnos.every((x) => x.nombre && x.datos), 'la pantalla trae a cada alumno con su nombre');
  const x = d.alumnos.find((y) => y.ganancias?.length);
  verificar(x && x.ganancias.every((g, i, l) => g.nombre && g.valor > 0 && (i === 0 || l[i - 1].valor >= g.valor)) && x.porTipo.every((t) => t.tipoTexto), 'trae ganancias con nombre, de mayor a menor, y los tipos con su texto');
  verificar(d.resumen.conDatos === d.alumnos.length, 'el resumen cuenta a los que tienen datos');
  cargada.ultimaSemana.alumnos.porAlumno = {};
  const w = crearJuego({ partida: cargada, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeAlumnos' }).datos;
  verificar(w.alumnos.length > 0 && w.alumnos.every((y) => y.datos === false), 'un alumno que no pasó por el entrenamiento figura sin datos');
  const vieja = nueva(); vieja.ultimaSemana = { anio: 2026, semana: 3, frenos: [] };
  const z = crearJuego({ partida: vieja, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeAlumnos' });
  verificar(z.ok && z.datos.semana === null && z.datos.alumnos.length === 0, 'una partida anterior (sin ese dato) la muestra vacía');
  const j = crearPartida({ semilla: 5, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  verificar(!crearJuego({ partida: j, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeAlumnos' }).ok, 'el jugador no la tiene (es del entrenador)');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
