// Revisión de las formas de jugar un partido (v0.167.0): simulado, verlo jugar, hasta lo importante, "el que viene lo juego yo" y los momentos que definen.
// Uso: node pruebas/revisiones/formas-de-jugar.js
// Qué tiene que dar: todo "ok" y al final "errores 0".

import { momentoDe } from '../../engine/partido/momentos.js';
import { enElAbierto, empezar, seguir, guardarYRetomar, contestar, copia } from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };

console.log('1. Los momentos');
const m = (marcador, sets, mejorDe = 5) => momentoDe({ marcador, setsGanados: sets }, 0, mejorDe);
verificar(m([0, 0], [0, 1]) === null && m([9, 9], [1, 1]) === null, 'con nadie a un set no hay momento, ni parejo');
verificar(m([0, 0], [0, 2]) === 'rivalAUnSet' && m([10, 3], [1, 2]) === 'rivalAUnSet', 'con el rival a un set, todo ese set');
verificar(m([0, 0], [2, 0]) === null && m([8, 8], [2, 0]) === 'parejoAlFinal' && m([9, 7], [2, 1]) === 'parejoAlFinal', 'con el usuario a un set, solo parejo al final');
verificar(m([10, 6], [2, 0]) === null && m([8, 7], [2, 0]) === null && m([8, 8], [0, 2]) === 'parejoAlFinal', 'ni 10-6 ni 8-7; 8-8 con el rival a un set es el parejo');
verificar(m([0, 0], [0, 1], 3) === 'rivalAUnSet' && m([0, 0], [0, 2], 7) === null && m([0, 0], [0, 3], 7) === 'rivalAUnSet', 'también al mejor de 3 y de 7');

const ABIERTO = { clave: 'abiertoRepublica', categorias: ['tc'] };
/** Juega la semana del Abierto con esa forma. `responder(f)`: la clave para cada freno en vivo. */
async function semana(intervencion, { semilla, responder = (f) => (f.datos.decision.tipo === 'plan' ? 'plan:equilibrado' : f.datos.decision.tipo === 'entrar' ? 'entrar:no' : f.opciones[0].clave), ajustes = {} } = {}) {
  const juego = await empezar(enElAbierto({ semilla }), { verificar, ajustes: { doblesEnVivo: false, intervencion, ...ajustes }, inscripcion: ABIERTO });
  let { estado } = await juego.enviar({ tipo: 'continuar' });
  const vistos = []; const puntos = []; const terminados = [];
  while (estado.freno) {
    const f = estado.freno; const enVivo = f.tipo === 'partidoEnVivo';
    if (enVivo) { vistos.push(f); puntos.push(...f.datos.partido.puntosNuevos.map((x) => ({ ...x, partido: f.datos.partido.numero }))); }
    const r = await juego.enviar({ tipo: 'responder', freno: f.id, clave: enVivo ? responder(f) : 'porDefecto' });
    if (!r.ok) { verificar(false, `falló al contestar: ${r.motivo}`); break; }
    if (r.partidoTerminado) { terminados.push(r.partidoTerminado); puntos.push(...r.partidoTerminado.puntosNuevos.map((x) => ({ ...x, partido: r.partidoTerminado.numero }))); }
    estado = r.estado;
  }
  return { vistos, puntos, terminados };
}
const marcadores = (r) => JSON.stringify(r.terminados.map((t) => [t.rival.nombre, t.sets]));
const tipos = (r) => [...new Set(r.vistos.map((f) => f.datos.decision.tipo).filter((t) => t !== 'minuto' && t !== 'abandono'))].sort().join(',');

// Una semilla en la que haya algún momento que defina.
let semilla = 3; let mirando;
for (; semilla < 40; semilla++) { mirando = await semana('mirar', { semilla }); if (mirando.puntos.filter((p) => p.momento).length >= 2) break; }
console.log(`2. Verlo jugar (semilla ${semilla})`);
verificar(mirando.terminados.length > 0 && tipos(mirando) === 'mirar,plan', `frena en el plan y al terminar de mirar (${tipos(mirando)}; ${mirando.terminados.length} partidos, ${mirando.puntos.length} puntos)`);
verificar(mirando.vistos.filter((f) => f.datos.decision.tipo === 'mirar').length === mirando.terminados.length, 'cada partido queda abierto hasta que se termina de ver');
const conElPlan = await semana('plan', { semilla });
const trayecto = (r, largo) => JSON.stringify(r.puntos.slice(0, largo).map((p) => [p.numero, p.marcador, p.golpes.map((g) => g.golpe)]));
const primerAjuste = mirando.puntos.findIndex((p) => p.consejoDelSet?.saque);
verificar(trayecto(conElPlan, primerAjuste < 0 ? Infinity : primerAjuste + 1) === trayecto(mirando, primerAjuste < 0 ? Infinity : primerAjuste + 1), 'hasta que el profe corrige algo, sale igual que eligiendo solo el plan');
const marcadas = mirando.puntos.filter((p) => p.momento);
verificar(marcadas.length > 0 && marcadas.every((p) => ['rivalAUnSet', 'parejoAlFinal'].includes(p.momento)), `los puntos donde frena al saltear vienen marcados (${marcadas.length})`);
verificar(new Set(marcadas.map((p) => `${p.partido}:${p.set}:${p.momento}`)).size === marcadas.length, 'cada momento se marca una vez por set');

console.log('2b. El profe entre sets y el rival que se dibuja');
const rival = mirando.vistos[0].datos.partido.rival;
verificar(['m', 'f'].includes(rival.sexo) && rival.edad > 5 && rival.aspecto && 'barba' in rival.aspecto && 'clubId' in rival && 'identidadDelClub' in rival, `el rival trae sexo, edad, aspecto y club (${rival.nombre}, ${rival.edad}, ${rival.club})`);
const conConsejo = mirando.puntos.filter((p) => p.consejoDelSet);
const setsJugados = mirando.terminados.reduce((n, t) => n + t.sets.length, 0);
verificar(conConsejo.length === setsJugados - mirando.terminados.length, `habla al cerrar cada set menos el último de cada partido (${conConsejo.length} de ${setsJugados} sets)`);
verificar(conConsejo.every((p) => p.consejoDelSet.texto && Math.max(...p.marcador) >= 11), 'siempre con texto y en el punto que cierra el set');
verificar(!conElPlan.puntos.some((p) => p.consejoDelSet), 'sin mirar, los puntos no lo traen');
// Cuánto le hace caso: las recepciones de ese saque en los sets que siguen a un ajuste, mirando y con solo el plan.
const caso = { mirar: [0, 0], plan: [0, 0] };
const contar = (r, consejos, cuenta) => {
  let delSet = null; let partido = null;
  for (const p of r.puntos) {
    if (p.partido !== partido) { partido = p.partido; delSet = null; }
    const [saque, recepcion] = p.golpes;
    if (!p.sacaElUsuario && saque.golpe === delSet?.saque && recepcion) { cuenta[1] += 1; cuenta[0] += Number(recepcion.golpe === delSet.recepcion.clave); }
    const dicho = consejos.get(`${p.partido}:${p.set}`);
    if (Math.max(...p.marcador) >= 11 && dicho?.numero === p.numero && dicho.consejo.saque) delSet = dicho.consejo;
  }
};
for (let s = 3; s < 15; s++) {
  const m2 = await semana('mirar', { semilla: s });
  const consejos = new Map(m2.puntos.filter((p) => p.consejoDelSet).map((p) => [`${p.partido}:${p.set}`, { numero: p.numero, consejo: p.consejoDelSet }]));
  contar(m2, consejos, caso.mirar);
  contar(await semana('plan', { semilla: s }), consejos, caso.plan);
}
const parte = ([si, total]) => si / Math.max(1, total);
verificar(caso.mirar[1] > 20 && parte(caso.mirar) > 0.5 && parte(caso.mirar) > parte(caso.plan) + 0.2, `mirando le hace caso la mayoría de las veces (${Math.round(100 * parte(caso.mirar))} % de ${caso.mirar[1]}; sin el consejo, ${Math.round(100 * parte(caso.plan))} %)`);

console.log('3. Simulado');
const simulado = await semana('simulado', { semilla });
verificar(simulado.vistos.length === 0, 'no frena en ningún partido');
const porTipo = await semana('todo', { semilla, ajustes: { porTipoDePartido: { nacionales: { intervencion: 'simulado' } } } });
verificar(porTipo.vistos.length === 0, 'también se elige para un solo tipo de partido');

console.log('4. Hasta lo importante');
const siguiendo = await semana('hastaLoImportante', { semilla });
const ofertas = siguiendo.vistos.filter((f) => f.datos.decision.tipo === 'entrar');
verificar(ofertas.length > 0 && tipos(siguiendo) === 'entrar,mirar,plan', `diciendo que siga, solo pregunta si entra (${ofertas.length} veces)`);
verificar(ofertas.every((f) => { const s = f.datos.decision.situacion; return momentoDe({ marcador: s.marcador, setsGanados: s.sets }, 0, f.datos.partido.mejorDe) !== null; }), 'siempre en un momento que define');
verificar(new Set(ofertas.map((f) => `${f.datos.partido.numero}:${f.datos.decision.situacion.set}:${f.datos.decision.situacion.momento}`)).size === ofertas.length, 'una vez por momento y por set');
verificar(marcadores(siguiendo) === marcadores(mirando), 'sin entrar sale igual que mirando');
const entrando = await semana('hastaLoImportante', { semilla, responder: (f) => (f.datos.decision.tipo === 'entrar' ? 'entrar:si' : f.datos.decision.tipo === 'plan' ? 'plan:equilibrado' : contestar(f)) });
const primera = entrando.vistos.findIndex((f) => f.datos.decision.tipo === 'entrar');
const suPartido = entrando.vistos[primera].datos.partido.numero;
const despues = entrando.vistos.slice(primera + 1).filter((f) => f.datos.partido.numero === suPartido);
verificar(despues.filter((f) => ['saque', 'recepcion', 'tercera', 'peloteo'].includes(f.datos.decision.tipo)).length > 3 && !despues.some((f) => ['entrar', 'mirar'].includes(f.datos.decision.tipo) && f.datos.decision.tipo === 'entrar'), `al entrar decide cada golpe y no se le vuelve a preguntar (${despues.length} decisiones)`);
const antes = (r, hasta) => JSON.stringify(r.puntos.filter((p) => p.partido === suPartido && p.numero <= hasta).map((p) => [p.numero, p.marcador, p.golpes.map((g) => g.golpe)]));
const vistosAlEntrar = entrando.vistos[primera].datos.partido.jugarDesde?.hasta ?? 0;
verificar(vistosAlEntrar > 0 && antes(entrando, vistosAlEntrar) === antes(siguiendo, vistosAlEntrar), `lo simulado antes de entrar es lo mismo (${vistosAlEntrar} puntos)`);

console.log('5. El que viene lo juego yo');
let pedido = null; const rechazos = [];
async function pidiendo(forma) {
  const juego = await empezar(enElAbierto({ semilla }), { verificar, ajustes: { doblesEnVivo: false, intervencion: forma }, inscripcion: ABIERTO });
  let { estado } = await juego.enviar({ tipo: 'continuar' });
  while (estado.freno.tipo !== 'partidoEnVivo') estado = (await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' })).estado;
  estado = (await juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'plan:equilibrado' })).estado;
  const primero = estado.freno; const { jugarDesde } = primero.datos.partido; const lote = primero.datos.partido.puntosNuevos;
  for (const mala of [`jugar:0`, `jugar:${jugarDesde.hasta + 1}`, 'jugar:x']) rechazos.push((await juego.enviar({ tipo: 'responder', freno: primero.id, clave: mala })).ok);
  const elegido = Math.min(5, jugarDesde.hasta);
  const r = await juego.enviar({ tipo: 'responder', freno: primero.id, clave: `jugar:${elegido}` });
  return { r, lote, elegido, jugarDesde, juego };
}
pedido = await pidiendo('mirar');
const f = pedido.r.estado.freno;
verificar(rechazos.every((ok) => !ok), 'un punto que no vio o que no existe se rechaza');
verificar(pedido.r.ok && ['saque', 'recepcion', 'tercera', 'peloteo'].includes(f.datos.decision.tipo) && f.datos.partido.puntosNuevos.length === 0, `frena en ese punto para que lo juegue (punto ${pedido.elegido}, ${f?.datos.decision.tipo})`);
let estado = pedido.r.estado; const despuesDelPedido = [];
while (estado.freno && estado.freno.tipo === 'partidoEnVivo' && !['mirar', 'minuto'].includes(estado.freno.datos.decision.tipo)) {
  const r = await pedido.juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: contestar(estado.freno) });
  estado = r.estado; despuesDelPedido.push(...(estado.freno?.datos.partido.puntosNuevos ?? []));
}
verificar(despuesDelPedido.length > 0 && despuesDelPedido[0].numero === pedido.elegido, 'jugado ese punto, sigue solo desde ahí');
verificar(estado.freno.datos.partido.jugarDesde?.desde === pedido.elegido + 1, 'después puede pedir otro, pero no el que ya jugó');
const sinVer = await empezar(enElAbierto({ semilla }), { verificar, ajustes: { doblesEnVivo: false, intervencion: 'todo' }, inscripcion: ABIERTO });
let entero = (await sinVer.enviar({ tipo: 'continuar' })).estado;
while (entero.freno.tipo !== 'partidoEnVivo') entero = (await sinVer.enviar({ tipo: 'responder', freno: entero.freno.id, clave: 'porDefecto' })).estado;
const enTodo = entero.freno;
verificar(enTodo.datos.partido.jugarDesde === null && !(await sinVer.enviar({ tipo: 'responder', freno: enTodo.id, clave: 'jugar:1' })).ok, 'jugándolo entero no hay nada que pedir');

console.log('6. Guardar a la mitad');
const jugar = () => true;
await guardarYRetomar('mirando', enElAbierto({ semilla }), { verificar, jugar, inscripcion: ABIERTO, ajustes: { doblesEnVivo: false, intervencion: 'mirar' }, donde: (f) => f.datos?.decision.tipo === 'mirar' });
await guardarYRetomar('preguntando si entra', enElAbierto({ semilla }), { verificar, jugar, inscripcion: ABIERTO, ajustes: { doblesEnVivo: false, intervencion: 'hastaLoImportante' }, donde: (f) => f.datos?.decision.tipo === 'entrar' });
await guardarYRetomar('después de entrar', enElAbierto({ semilla }), { verificar, jugar, inscripcion: ABIERTO, ajustes: { doblesEnVivo: false, intervencion: 'hastaLoImportante' }, donde: (f, v) => v.some((x) => x.datos.decision.tipo === 'entrar') && ['saque', 'recepcion'].includes(f.datos?.decision.tipo) });

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
