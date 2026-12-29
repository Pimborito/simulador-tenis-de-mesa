// Los 9 atributos del entrenador (v0.162.0). Mira: que cada uno pese en lo suyo (v0.163.0), que al arrancar el nivel sea el mismo que antes, que suban con lo que hace, que la
// migración de un guardado viejo no le mueva el nivel y los tres pasados de ayudante. Uso: node pruebas/revisiones/atributos-del-entrenador.js
// Tiene que dar todo `ok` y `errores 0`.

import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { crearJuego } from '../../api/juego.js';
import { DE_AYUDANTE } from '../../data/carrera.js';
import { nivelBase, nivelSegunAtributos, atributoDelEntrenador, aprenderDeLaSemana, efectoDelAtributo, nivelPorCategoria, conSuTrato } from '../../engine/entrenador/atributosDelEntrenador.js';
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

// v0.164.0: la capacitación con tema y la pasantía.
const semanaDe = (tipo) => EVENTOS_CALENDARIO.filter((x) => x.tipo === tipo).map((x) => x.semana);
verificar(semanaDe('capacitacion').length === 3, 'hay tres capacitaciones por año');
juego._partida().economia.saldo = 20000000;
const coach = () => juego._partida().entrenador;
const avanzar = () => { for (const tipo of ['continuar', 'responderTodos']) { const r = juego.enviar({ tipo }); if (!r.ok) throw new Error(`${tipo}: ${r.motivo}`); } };
juego._partida().mundo.semana = semanaDe('capacitacion')[0];
const ojoAntes = atributoDelEntrenador(coach(), 'ojo');
juego.enviar({ tipo: 'decidir', decision: { capacitacion: 'ojo' } });
avanzar();
verificar(atributoDelEntrenador(coach(), 'ojo') > ojoAntes + 0.8, `la capacitación sube el tema elegido (${(atributoDelEntrenador(coach(), 'ojo') - ojoAntes).toFixed(1)})`);
const bancoAntes = atributoDelEntrenador(coach(), 'banco');
const ida = juego.enviar({ tipo: 'pasantia', temas: ['banco'] });
verificar(ida.ok, `puede pedir la pasantía (${ida.motivo ?? ''})`);
avanzar();
const suProfe = () => juego._partida().mundo.clubes.flatMap((c) => c.profes).find((p) => p.id === coach().profeId);
verificar(coach().pasantia?.semanas === 3 && !suProfe().nivelPorCategoria, 'está afuera y entrenan con un suplente');
for (let i = 0; i < 3; i++) avanzar();
verificar(!coach().pasantia && atributoDelEntrenador(coach(), 'banco') > bancoAntes + 3 && Boolean(suProfe().nivelPorCategoria), `vuelve con el salto (${(atributoDelEntrenador(coach(), 'banco') - bancoAntes).toFixed(1)})`);
verificar(!juego.enviar({ tipo: 'pasantia', temas: ['banco'] }).ok || juego._partida().mundo.anio !== coach().ultimaPasantia, 'una por año');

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

console.log(`errores ${errores}`);
process.exitCode = errores ? 1 : 0;
