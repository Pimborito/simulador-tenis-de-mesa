// Revisión de las acciones de la semana del entrenador (v0.68.0): cada cosa que pidió queda anotada con lo que pasó (hecha,
// sin tiempo, sin plata, alumno muy chico o no disponible) y sale por la API (pantalla `accionesDeLaSemana`).
// Uso: node pruebas/revisiones/acciones-entrenador.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { candidatosDeLaSemana } from '../../engine/entrenador/scouting.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { aceptarSeleccion } from '../../engine/entrenador/seleccionTecnica.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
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
const estado = (p, tipo, id = null) => p.ultimaSemana.acciones.efectivas.find((e) => e.tipo === tipo && e.alumnoId === id)?.estado;

console.log('1. Lo hecho');
{
  const p = nueva();
  const [a1, a2] = alumnosDelEntrenador(p.mundo, p.entrenador);
  const antes = { anio: p.mundo.anio, semana: p.mundo.semana };
  jugarSemanaEntrenador(p, { charlas: [a1.id], psicologo: [a2.id] });
  const u = p.ultimaSemana.acciones;
  verificar(estado(p, 'charla', a1.id) === 'hecha' && estado(p, 'psicologo', a2.id) === 'hecha', 'la charla y el psicólogo figuran hechos');
  verificar(u.tiempo.libre === 8 && u.tiempo.usadas === 2, `el tiempo gastado figura (${u.tiempo.usadas} de ${u.tiempo.libre})`);
  verificar(u.anio === antes.anio && u.semana === antes.semana, 'figura la semana en que se jugó (no la siguiente)');
}

console.log('2. Lo que no se pudo');
{
  const p = nueva();
  const cand = candidatosDeLaSemana(p.mundo, p.entrenador).slice(0, 6).map((j) => j.id);
  jugarSemanaEntrenador(p, { scouting: cand, charlas: ['no-existe'] });
  const e = p.ultimaSemana.acciones.efectivas;
  verificar(e.filter((x) => x.tipo === 'scouting' && x.estado === 'hecha').length === 4 && e.filter((x) => x.tipo === 'scouting' && x.estado === 'sinTiempo').length === cand.length - 4, `scouting: 4 hechas y el resto sin tiempo (de ${cand.length})`);
  verificar(estado(p, 'charla', 'no-existe') === 'noDisponible', 'un alumno que no es suyo figura no disponible');
  const q = nueva();
  const [b1] = alumnosDelEntrenador(q.mundo, q.entrenador);
  b1.edad = 5;
  jugarSemanaEntrenador(q, { kinesiologia: [b1.id], videos: [b1.id] });
  verificar(estado(q, 'kinesiologia', b1.id) === 'sinEdad' && estado(q, 'video', b1.id) === 'sinEdad', 'un alumno muy chico figura sin edad');
}

console.log('3. Sin plata');
{
  const p = nueva();
  const [a1] = alumnosDelEntrenador(p.mundo, p.entrenador);
  p.economia.saldo = 0;
  const r = jugarSemanaEntrenador(p, { psicologo: [a1.id] });
  const hecho = estado(p, 'psicologo', a1.id);
  verificar(hecho === 'sinPlata' ? r.acciones.psicologo === 0 : hecho === 'hecha', `sin saldo figura "${hecho}" y coincide con lo que hizo el motor`);
}

console.log('4. Pantalla, guardado y partidas viejas');
{
  const p = nueva();
  const [a1] = alumnosDelEntrenador(p.mundo, p.entrenador);
  jugarSemanaEntrenador(p, { charlas: [a1.id], videos: ['x'] });
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.ultimaSemana.acciones) === JSON.stringify(p.ultimaSemana.acciones), 'guardada y cargada, muestra lo mismo');
  const v = crearJuego({ partida: cargada, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'accionesDeLaSemana' });
  const d = v.datos;
  verificar(v.ok && d.acciones.length === 2 && d.resumen.pedidas === 2 && d.resumen.hechas === 1 && d.resumen.noHechas === 1, 'la pantalla cuenta lo pedido y lo hecho');
  verificar(d.acciones[0].alumno === a1.nombre && d.acciones[0].estadoTexto === 'Hecha' && d.acciones[1].estado === 'noDisponible' && d.acciones[1].alumno === null, 'trae el nombre del alumno y el texto de cada estado');
  verificar(d.tiempo.quedan === d.tiempo.libre - d.tiempo.usadas, 'el tiempo que queda cierra');
  const vieja = nueva(); vieja.ultimaSemana = { anio: 2026, semana: 3, frenos: [] };
  const w = crearJuego({ partida: vieja, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'accionesDeLaSemana' });
  verificar(w.ok && w.datos.semana === null && w.datos.acciones.length === 0, 'una partida anterior (sin ese dato) la muestra vacía');
  const j = crearPartida({ semilla: 5, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  verificar(!crearJuego({ partida: j, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'accionesDeLaSemana' }).ok, 'el jugador no la tiene (es del entrenador)');
}

console.log('5. El contador antes de jugar la semana coincide con lo que gasta el motor (v0.98.1)');
{
  const p = nueva();
  iniciarComoPrincipal(p, p.entrenador.clubId);
  p.entrenador.formacion.nivel = 3;
  p.entrenador.prestigio = 60;
  p.entrenador.semanasEnElRol = 200;
  p.ofertasPendientes.seleccion = { categoria: 'mayores' };
  aceptarSeleccion(p);
  const distintas = [], vistas = new Set();
  let demas = 0;
  for (let i = 0; i < 40; i++) {
    p.economia.saldo = 5e8;
    if (i === 6) abrirUnClub(p, 'fundar');
    if (p.club) { p.club.caja.saldo = 5e8; p.club.administrador = i % 5 === 0; }
    const alumnos = alumnosDelEntrenador(p.mundo, p.entrenador);
    const d = decisionesDelEntrenador(p);
    // De todo un poco, y algunas semanas más de lo que entra.
    if (i % 3 === 0) Object.assign(d, { charlas: alumnos.slice(0, 4).map((a) => a.id), scouting: candidatosDeLaSemana(p.mundo, p.entrenador).slice(0, 2).map((j) => j.id) });
    if (p.club && i % 4 === 0) d.club = { ...d.club, cuotaFactor: 1 + (i % 8) / 40, publicar: 1 };
    const t = tiempoDeLaSemana(p, d);
    for (const x of t.detalle) vistas.add(x.clave);
    if (t.noEntran) demas += 1;
    jugarSemanaEntrenador(p, d);
    const real = p.ultimaSemana.acciones.tiempo.usadas;
    if (real !== t.usadas) distintas.push(`semana ${i}: contaba ${t.usadas}, gastó ${real} (${t.detalle.map((x) => `${x.clave} ${x.acciones}`).join(', ')})`);
  }
  verificar(distintas.length === 0, `40 semanas de principal con club y Selección: ${distintas.length} distintas ${distintas.slice(0, 5).join(' | ')}`);
  verificar(['club', 'seleccion', 'presencia', 'charlas', 'scouting', 'reventa', 'organizarTmt'].every((x) => vistas.has(x)) && demas > 0, `aparecen todas las áreas (${[...vistas].join(', ')}) y en ${demas} semanas se pidió de más`);
}
{
  const p = nueva();
  const [a1] = alumnosDelEntrenador(p.mundo, p.entrenador);
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'inicio' }).datos.acciones;
  juego.enviar({ tipo: 'decidir', decision: { charlas: [a1.id], publicar: 2, reventa: true, scouting: candidatosDeLaSemana(p.mundo, p.entrenador).slice(0, 1).map((j) => j.id) } });
  const v = ver();
  verificar(v.total === 8 && v.usadas === 6 && v.quedan === 2 && v.noEntran === 0 && v.detalle.every((x) => x.texto), `el ayudante ve ${v.usadas} de ${v.total}: ${v.detalle.map((x) => `${x.texto} ${x.acciones}`).join(', ')}`);
  juego.enviar({ tipo: 'decidir', decision: { scouting: candidatosDeLaSemana(p.mundo, p.entrenador).slice(0, 3).map((j) => j.id) } });
  verificar(ver().quedan === 0 && ver().noEntran === 2, 'si pide de más, dice cuántas no entran');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
