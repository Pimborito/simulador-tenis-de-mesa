// Los 9 atributos del entrenador (v0.162.0). Mira: que cada uno pese en lo suyo (v0.163.0), que al arrancar el nivel sea el mismo que antes, que suban con lo que hace, que la
// migración de un guardado viejo no le mueva el nivel y los tres pasados de ayudante. Uso: node pruebas/revisiones/atributos-del-entrenador.js
// Tiene que dar todo `ok` y `errores 0`.

import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { crearJuego } from '../../api/juego.js';
import { DE_AYUDANTE } from '../../data/carrera.js';
import { nivelBase, nivelSegunAtributos, atributoDelEntrenador, aprenderDeLaSemana, efectoDelAtributo, nivelPorCategoria, conSuTrato, aprender, topeDelAtributo } from '../../engine/entrenador/atributosDelEntrenador.js';
import { TIPO_NATURAL_POR_PASADO, TOPES_POR_TIPO } from '../../data/atributosDeEntrenador.js';
import { MIGRACIONES } from '../../guardado/migraciones.js';

let errores = 0;
const verificar = (ok, que) => { console.log(`${ok ? 'ok ' : 'MAL'} ${que}`); if (!ok) errores += 1; };
const juego = crearJuego();
const mandar = async (mensaje) => { const r = await juego.enviar(mensaje); if (!r.ok) throw new Error(`${mensaje.tipo}: ${r.motivo}`); return r; };

for (const pasado of Object.keys(DE_AYUDANTE.pasados)) {
  await mandar({ tipo: 'nuevaPartida', semilla: 7, arranque: DE_AYUDANTE.arranque, pasado, edad: 30 });
  const partida = juego._partida();
  const { entrenador } = partida;
  const valores = Object.keys(entrenador.atributos).map((k) => atributoDelEntrenador(entrenador, k));
  console.log(`   ${pasado}: ${Object.entries(entrenador.atributos).map(([k]) => `${k} ${Math.round(atributoDelEntrenador(entrenador, k))}`).join(', ')}`);
  verificar(valores.length === 9 && Math.abs(nivelSegunAtributos(entrenador) - Math.round(nivelBase(entrenador))) <= 1, `${pasado}: 9 atributos y el nivel arranca en el de siempre (${nivelSegunAtributos(entrenador)})`);
  verificar(Math.max(...valores) - Math.min(...valores) >= 3, `${pasado}: no arrancan todos iguales`);
}

const partida = juego._partida();
const { entrenador } = partida;
const contestar = () => mandar({ tipo: 'responderTodos' });
for (let i = 0; i < 40; i++) {
  await contestar();
  const ids = juego._partida().mundo.jugadores.filter((j) => j.profeId === entrenador.profeId).map((j) => j.id);
  await mandar({ tipo: 'decidir', decision: { charlas: ids, videos: ids } });
  await mandar({ tipo: 'continuar' });
}
await contestar();
const despues = juego._partida().entrenador;
const ganado = Object.fromEntries(Object.entries(despues.atributos).map(([k, v]) => [k, Math.round(v.ganado * 10) / 10]));
console.log(`   aprendido en 40 semanas: ${JSON.stringify(ganado)}`);
verificar(ganado.cabeza > 1 && ganado.trato > 1 && ganado.lectura > 1, 'las charlas y los videos suben Cabeza, Trato y Lectura');
verificar(ganado.gestion === 0 && ganado.ojo === 0, 'lo que no hace no sube');
const banco = despues.atributos.banco.ganado;
aprenderDeLaSemana(despues, { alumnos: [], plan: null, efectivas: [], presencias: 2, coucheos: 1, seleccion: { convocatorias: [], alineaciones: [], mirados: [] } });
verificar(despues.atributos.banco.ganado > banco, 'ir a los torneos sube Banco');
const ficha = await mandar({ tipo: 'ver', pantalla: 'atributosDelEntrenador' });
const datos = ficha.datos ?? ficha.pantalla;
verificar(datos.grupos.flatMap((g) => g.atributos).length === 9 && datos.nivel === nivelSegunAtributos(despues), 'la pantalla trae los 9 y el nivel');

const vieja = { usuario: structuredClone(juego._partida().usuario), entrenador: structuredClone(despues) };
delete vieja.entrenador.atributos;
const antes = Math.round(nivelBase(vieja.entrenador));
MIGRACIONES[30](vieja);
verificar(Math.abs(nivelSegunAtributos(vieja.entrenador) - antes) <= 1, `un guardado viejo queda con el mismo nivel (${antes} y ${nivelSegunAtributos(vieja.entrenador)})`);

// v0.163.0: cada uno pesa en lo suyo.
const e = despues;
const con = (clave, puntos) => ({ ...e, atributos: { ...e.atributos, [clave]: { ...e.atributos[clave], ganado: e.atributos[clave].ganado + puntos } } });
verificar(nivelPorCategoria(con('tecnica', 20)).tecnico > nivelPorCategoria(e).tecnico && nivelPorCategoria(con('tecnica', 20)).fisico === nivelPorCategoria(e).fisico, 'Técnica sube lo que enseña de golpes y no de físico');
for (const clave of ['banco', 'planificacion', 'gestion']) verificar(efectoDelAtributo(con(clave, 30), clave) > efectoDelAtributo(con(clave, -30), clave), `${clave} pesa`);
verificar(conSuTrato(con('trato', 30), 1) > 1 && conSuTrato(con('trato', 30), -1) > -1, 'con buen Trato la relación sube más y baja menos');
const alumnos = juego._partida().mundo.jugadores.filter((j) => j.profeId === e.profeId);
const profe = juego._partida().mundo.clubes.flatMap((c) => c.profes).find((p) => p.id === e.profeId);
verificar(Boolean(profe.nivelPorCategoria) && alumnos.every((a) => a.estado.planificado && a.planDelEntrenador.cumpleEnElBanco > 0), 'el profe y los alumnos lo llevan puesto');

// v0.164.0: la capacitación con tema.
const semanaDe = (tipo) => EVENTOS_CALENDARIO.filter((x) => x.tipo === tipo).map((x) => x.semana);
verificar(semanaDe('capacitacion').length === 3, 'hay tres capacitaciones por año');
juego._partida().economia.saldo = 20000000;
const coach = () => juego._partida().entrenador;
const avanzar = () => { for (const tipo of ['continuar', 'responderTodos']) { const r = juego.enviar({ tipo }); if (!r.ok) throw new Error(`${tipo}: ${r.motivo}`); } };
juego._partida().mundo.semana = semanaDe('capacitacion')[0];
const ojoAntes = atributoDelEntrenador(coach(), 'ojo');
juego.enviar({ tipo: 'decidir', decision: { capacitacion: 'ojo' } });
const puesto = () => juego.enviar({ tipo: 'ver', pantalla: 'cursos' }).datos.decisionesPuestas;
verificar(puesto().temaDeLaCapacitacion === 'ojo', 'la pantalla de cursos dice en qué tema se anotó');
avanzar();
verificar(atributoDelEntrenador(coach(), 'ojo') > ojoAntes + 0.8, `la capacitación sube el tema elegido (${(atributoDelEntrenador(coach(), 'ojo') - ojoAntes).toFixed(1)})`);
// v0.172.0: el freno por lo aprendido, sin pasantías.
const fresco = () => ({ ...structuredClone(coach()), atributos: Object.fromEntries(Object.keys(coach().atributos).map((k) => [k, { inicio: 0, ganado: 0 }])) });
const [solo, repartido] = [fresco(), fresco()];
for (const k of Object.keys(repartido.atributos)) if (k !== 'banco') repartido.atributos[k].ganado = 20;
aprender(solo, 'banco', 100); aprender(repartido, 'banco', 100);
verificar(repartido.atributos.banco.ganado < solo.atributos.banco.ganado * 0.6, `cuanto más lleva aprendido, menos sube (${solo.atributos.banco.ganado.toFixed(1)} contra ${repartido.atributos.banco.ganado.toFixed(1)})`);
verificar(!juego.enviar({ tipo: 'pasantia', temas: ['banco'] }).ok && !('pasantia' in juego.enviar({ tipo: 'ver', pantalla: 'atributosDelEntrenador' }).datos), 'ya no hay pasantías');

juego._partida().mundo.semana = semanaDe('capacitacion')[1] - 1;
{
  let r = juego.enviar({ tipo: 'continuar' });
  let freno = null;
  for (let i = 0; i < 20 && r.estado?.freno; i++) {
    if (r.estado.freno.tipo === 'cursoDisponible') { freno = r.estado.freno; break; }
    r = juego.enviar({ tipo: 'responder', id: r.estado.freno.id, opcion: r.estado.freno.porDefecto });
    if (!r.ok) { console.log(r.motivo); break; }
  }
  verificar(freno?.opciones.length === 10, 'el aviso de la capacitación deja elegir el tema');
}

// v0.166.0: los tipos de entrenador y sus topes.
const frenosDe = () => juego.enviar({ tipo: 'estado' }).estado;
const nueva = (pasado, extra = {}) => juego.enviar({ tipo: 'nuevaPartida', semilla: 11, arranque: DE_AYUDANTE.arranque, pasado, edad: 30, ...extra });
for (const pasado of Object.keys(DE_AYUDANTE.pasados)) {
  const r = nueva(pasado);
  const freno = r.estado.freno;
  verificar(freno?.tipo === 'tipoDeEntrenador' && freno.datos.natural === TIPO_NATURAL_POR_PASADO[pasado] && freno.porDefecto === `tipo:${freno.datos.natural}`, `${pasado}: pregunta el tipo, con el natural de su pasado (${freno?.datos?.natural})`);
  const tipos = freno.datos.tipos;
  verificar(tipos.every((t) => t.atributos.length === 3 && t.atributos.every((a) => a.nombre && Number.isInteger(a.valor))) && new Set(tipos.flatMap((t) => t.atributos.map((a) => a.clave))).size === 9, `${pasado}: cada tipo trae sus tres atributos con lo que tiene hoy`);
}
nueva('comedor', { tipoDeEntrenador: 'formador' });
{
  const e = coach();
  verificar(e.tipo === 'formador' && frenosDe().freno?.tipo !== 'tipoDeEntrenador', 'elegido al crear, no lo vuelve a preguntar');
  verificar(topeDelAtributo(e, 'tecnica') === TOPES_POR_TIPO.elegido && topeDelAtributo(e, 'trato') === TOPES_POR_TIPO.resto, 'sin ser el natural llega a 93 en su grupo y 85 en el resto');
  for (let i = 0; i < 5000; i++) for (const clave of Object.keys(e.atributos)) aprender(e, clave, 3);
  const de = (clave) => atributoDelEntrenador(e, clave);
  console.log(`   estudiando todo: nivel ${nivelSegunAtributos(e)} | ${Object.keys(e.atributos).map((k) => `${k} ${Math.round(de(k))}`).join(', ')}`);
  verificar(Object.keys(e.atributos).every((k) => de(k) <= topeDelAtributo(e, k) + 0.001) && de('tecnica') > 91 && de('trato') > 83, 'nada pasa del tope y los alcanza');
}
nueva('granTorneo', { tipoDeEntrenador: 'estratega' });
verificar(topeDelAtributo(coach(), 'banco') === TOPES_POR_TIPO.natural, 'el natural llega a 97');
{
  // Uno de antes de los tipos, ya arriba del tope: elige y no pierde nada.
  nueva('comedor');
  const e = coach();
  e.atributos.tecnica.ganado = 99 - nivelBase(e) - e.atributos.tecnica.inicio;
  juego.enviar({ tipo: 'responderTodos' });
  verificar(e.tipo === 'conductor' && Math.round(atributoDelEntrenador(e, 'tecnica')) === 99, 'lo que ya estaba arriba del tope no se pierde');
  const antes = atributoDelEntrenador(e, 'tecnica');
  aprender(e, 'tecnica', 50);
  verificar(atributoDelEntrenador(e, 'tecnica') === antes, 'y no sube más');
}
{
  // De jugador a entrenador: se pregunta al retirarse, antes de elegir club.
  juego.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deGrande', edad: 30 });
  const r = juego.enviar({ tipo: 'accion', id: 'retirarse' });
  verificar(r.ok && r.estado.freno?.tipo === 'tipoDeEntrenador', `al retirarse pregunta el tipo (${r.motivo ?? r.estado.freno?.datos?.natural})`);
  juego.enviar({ tipo: 'responderTodos' });
  verificar(Boolean(coach().tipo && coach().rol), 'contestado, sigue con el club');
}

console.log(`errores ${errores}`);
process.exitCode = errores ? 1 : 0;
