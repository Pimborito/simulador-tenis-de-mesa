// Revisión de la presencia del entrenador (v0.45): a qué competencias de sus alumnos va (acción y viaje, que paga él), qué cambia
// cuando no está (el alumno cumple menos el plan, sin time-out ni coucheo) y el seguimiento en vivo de los partidos de los eventos
// importantes (uno por ronda, con un tope por evento). Mira también que la marca de ausencia no quede en la partida guardada y que
// sin decidir la presencia nada cambie.
// Uso: node pruebas/revisiones/presencia.js [semilla] [semanas]
// Qué tiene que dar: cada línea de verificación empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { opcionesDePresencia, decidirDesdeElBanco } from '../../engine/entrenador/presencia.js';
import { cumpleEfectivo, planInicialDelAlumno, planEnTimeOut, timeOutEnVivo } from '../../engine/entrenador/timeout.js';
import { coucheoEnVivo } from '../../engine/entrenador/coucheo.js';
import { PRESENCIA } from '../../data/entrenador.js';
import { crearAzar } from '../../engine/azar.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const SEMILLA = argumento(0, 5);
const SEMANAS = argumento(1, 104);

function nuevaPartida() {
  const partida = crearPartida({ semilla: SEMILLA, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
  retirarse(partida);
  iniciarComoAyudante(partida, partida.ofertasPendientes.entrenador[0].clubId);
  return partida;
}

console.log('1. Lo que se puede elegir');
{
  const partida = nuevaPartida();
  let conLiga = null;
  for (let i = 0; i < 60 && !conLiga; i++) {
    const op = opcionesDePresencia(partida.mundo);
    conLiga = op.find((o) => o.tipo === 'ligaEquipos') ? op : null;
    if (!conLiga) jugarSemanaEntrenador(partida, {});
  }
  verificar(conLiga !== null, 'hay semanas con la Liga de Equipos entre las opciones');
  verificar(conLiga.every((o) => PRESENCIA.conPartidos.includes(o.tipo) && o.clave.startsWith(`${o.tipo}:`)), 'solo hay eventos con partidos y cada uno tiene su clave');
  verificar(conLiga.find((o) => o.tipo === 'ligaEquipos').importante, 'la Liga es de las importantes');
}

console.log('2. Sin el entrenador en la competencia');
{
  const azar = crearAzar(3);
  const datos = { inicial: 'agresivo', siPierde: 'seguro', lectura: 50, cumple: 0.8 };
  const alumno = { planDelEntrenador: { ...datos }, estado: { estres: 50, animo: 50 } };
  const ausente = { planDelEntrenador: { ...datos, ausente: true }, estado: { estres: 50, animo: 50 } };
  const rival = { atributos: { derecha: 60, reves: 70 }, estilo: 'allround' };
  verificar(Math.abs(cumpleEfectivo(ausente.planDelEntrenador) - 0.8 * PRESENCIA.factorAusente) < 1e-9 && cumpleEfectivo(alumno.planDelEntrenador) === 0.8, 'ausente cumple el plan previo con el factor de la ausencia');
  let con = 0, sin = 0;
  for (let i = 0; i < 4000; i++) { if (planInicialDelAlumno(alumno, rival, azar)) con += 1; if (planInicialDelAlumno(ausente, rival, azar)) sin += 1; }
  verificar(Math.abs(con / 4000 - 0.8) < 0.03 && Math.abs(sin / 4000 - 0.8 * PRESENCIA.factorAusente) < 0.03, `el plan previo lo sigue ${(con / 40).toFixed(0)} % presente y ${(sin / 40).toFixed(0)} % ausente`);
  verificar(planEnTimeOut(ausente, rival, [0, 1], 0, azar) === null, 'ausente no hay time-out entre sets');
  verificar(timeOutEnVivo(ausente, 'seguro', 0, azar) === null && timeOutEnVivo(alumno, 'seguro', 0, azar) !== null, 'ausente no hay time-out en vivo (presente sí)');
  verificar(coucheoEnVivo(ausente, { tipo: 'calmar' }, azar) === null && coucheoEnVivo(alumno, { tipo: 'calmar' }, azar) !== null, 'ausente no hay coucheo (presente sí)');
}

console.log('3. Una semana de la partida: costo, marcas y seguimiento');
{
  const base = nuevaPartida();
  const conBanco = nuevaPartida();
  let sinDecidir = 0, conDecision = 0, gastos = 0, eventosVistos = 0, enVivo = 0, pausas = 0, topeMal = 0, rondaMal = 0, marcaQuedo = 0, ausentesVistos = 0;
  const vivosPorEvento = new Map();
  for (let s = 0; s < SEMANAS; s++) {
    // Sin decidir: no cuesta nada y no hay seguimiento.
    const a = jugarSemanaEntrenador(base, {});
    if (a.acciones.presencia.gasto === 0 && a.acciones.presencia.enVivo.length === 0 && a.acciones.presencia.eventos.length === 0) sinDecidir += 1;
    // Decidiendo: 'importantes' y el banco automático.
    const lleva = alumnosDelEntrenador(conBanco.mundo, conBanco.entrenador).length > 0;
    const opciones = opcionesDePresencia(conBanco.mundo).filter((o) => o.importante);
    let pausasAntes = 0;
    const r = jugarSemanaEntrenador(conBanco, { presencia: 'importantes', decidirEnVivo: (paso, ctx) => { const x = decidirDesdeElBanco(paso, ctx); if (x) pausasAntes += 1; return x; } });
    const p = r.acciones.presencia;
    eventosVistos += p.eventos.length;
    gastos += p.gasto;
    enVivo += p.enVivo.length;
    pausas += pausasAntes;
    if (lleva && p.eventos.length <= opciones.length && p.eventos.every((c) => opciones.some((o) => o.clave === c))) conDecision += 1; else if (!lleva) conDecision += 1;
    for (const v of p.enVivo) vivosPorEvento.set(`${s}|${v.evento}`, (vivosPorEvento.get(`${s}|${v.evento}`) ?? 0) + 1);
    const rondas = new Map();
    for (const v of p.enVivo) { const k = `${v.evento}|${v.ronda}`; if (v.ronda !== 'Serie') { rondas.set(k, (rondas.get(k) ?? 0) + 1); } }
    if ([...rondas.values()].some((n) => n > 1)) rondaMal += 1;
    for (const j of conBanco.mundo.jugadores) if (j.planDelEntrenador && 'ausente' in j.planDelEntrenador) marcaQuedo += 1;
    if (JSON.stringify(conBanco.mundo.jugadores).includes('"ausente"')) ausentesVistos += 1;
  }
  topeMal = [...vivosPorEvento.values()].filter((n) => n > PRESENCIA.enVivoPorEvento * 5).length; // la serie cuenta varios partidos
  verificar(sinDecidir === SEMANAS, `sin decidir nunca cuesta ni sigue partidos (${sinDecidir}/${SEMANAS} semanas)`);
  verificar(conDecision === SEMANAS, 'con "importantes" va solo a los importantes de esa semana');
  verificar(eventosVistos > 0 && gastos > 0, `fue a ${eventosVistos} eventos y pagó ${gastos} de viajes en ${SEMANAS} semanas`);
  verificar(enVivo > 0, `siguió ${enVivo} partidos en vivo (${pausas} time-outs o coucheos pedidos)`);
  verificar(rondaMal === 0 && topeMal === 0, 'nunca dos partidos de la misma ronda ni más del tope por evento');
  verificar(marcaQuedo === 0 && ausentesVistos === 0, 'la marca de ausencia no queda en la partida');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
