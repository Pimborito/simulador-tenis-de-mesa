// Revisión de los dobles y el mixto en vivo (v0.86.0): engine/partido/partido.js (jugarPartidoDoblesPorPasos), api/enVivo.js y api/decisionesEnVivo.js.
// Uso: node pruebas/revisiones/dobles-en-vivo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que por pasos salga el mismo partido que de corrido, que el usuario decida solo sus golpes, que
// el orden y el saque cruzado sean los del reglamento, que se jueguen en vivo los dobles de los torneos abiertos, los de la Selección y los de las series, que
// apagado no frene ninguno, que lo que se vio sea lo que queda en el historial y que se pueda guardar y retomar a mitad de un dobles o de una serie.
import { crearAzar } from '../../engine/azar.js';
import { jugarPartidoDobles, jugarPartidoDoblesPorPasos } from '../../engine/partido/partido.js';
import { ZONAS_SAQUE_DOBLES } from '../../data/dobles.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

const { copia, esDobles } = comun;
const figura = (op) => comun.figura({ semilla, ...op });
const enElAbierto = () => comun.enElAbierto({ semilla });
const enEuropa = () => comun.enEuropa({ semilla });
const seguir = (juego, estado, op) => comun.seguir(juego, estado, { verificar, ...op });
const empezar = (partida, op) => comun.empezar(partida, { verificar, ...op });
const guardarYRetomar = (nombre, partida, op) => comun.guardarYRetomar(nombre, partida, { verificar, ...op });
const DOBLES_DEL_ABIERTO = { clave: 'abiertoRepublica', categorias: ['tc'], dobles: true };

console.log('1. El motor por pasos');
{
  const p = figura();
  const otros = p.mundo.jugadores.filter((j) => j.sexo === 'm' && j.id !== p.usuario.id && j.edad > 17).slice(0, 3);
  const cuatro = () => structuredClone([p.usuario, ...otros]);
  const [a, b] = [cuatro(), cuatro()];
  const corrido = jugarPartidoDobles({ parejaA: [a[0], a[1]], parejaB: [a[2], a[3]], azar: crearAzar(9), registrarPuntos: true });
  const partido = jugarPartidoDoblesPorPasos({ parejaA: [b[0], b[1]], parejaB: [b[2], b[3]], azar: crearAzar(9) });
  const pasos = []; let paso = partido.next();
  while (!paso.done) { if (paso.value.tipo === 'punto') pasos.push(paso.value); paso = partido.next(); }
  verificar(JSON.stringify(paso.value.sets) === JSON.stringify(corrido.sets) && JSON.stringify(pasos.map((x) => x.golpes)) === JSON.stringify(corrido.puntos.map((x) => x.golpes)), `por pasos sale el mismo partido que de corrido (${pasos.length} puntos)`);
  verificar(pasos.every((x) => x.enJuego.length === 4 && x.golpes.every((g, i) => g.pegador === i % 4) && x.enJuego.every((i, k) => i.lado === (k % 2 ? 1 - x.sacador : x.sacador))), 'pegan los cuatro alternados, un lado cada vez');
}

console.log('\n2. Un dobles de un torneo abierto');
let elAbierto;
{
  const partida = enElAbierto();
  const { usuario } = partida;
  const juego = await empezar(partida, { inscripcion: DOBLES_DEL_ABIERTO, ajustes: { intervencion: 'todo' } });
  const r = await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado);
  elAbierto = r;
  const frenos = r.vistos.filter(esDobles);
  const plan = frenos.find((f) => f.datos.decision.tipo === 'plan');
  const { companero, rivales, rival } = plan.datos.partido;
  verificar(plan.titulo === 'Plan de la pareja' && plan.texto.includes(companero.nombre) && rivales.length === 2 && rival.nombre === `${rivales[0].nombre} y ${rivales[1].nombre}`, `primero se elige el plan de la pareja ("${plan.texto}" contra ${rival.nombre})`);
  const consejo = plan.datos.decision.consejoDelProfe;
  verificar(consejo && plan.opciones.some((o) => o.clave === consejo.opcionSugerida) && !/[{}]|undefined/.test(consejo.texto), `el profe habla de los dos rivales ("${consejo?.texto}")`);
  const golpes = frenos.filter((f) => f.datos.decision.situacion.dobles);
  const deDobles = golpes.map((f) => ({ f, d: f.datos.decision.situacion.dobles, s: f.datos.decision.situacion }));
  verificar(golpes.length > 50 && deDobles.every(({ d, s }) => d.orden[d.turno].quien === 'usuario' && d.orden[d.turno].id === usuario.id && s.puntoEnCurso.length % 4 === d.turno), `solo se le pide lo que le toca pegar a él (${golpes.length} decisiones en ${r.terminados.filter((t) => t.modalidad === 'dobles').length} partidos)`);
  verificar(deDobles.every(({ d }) => ['usuario', 'companero', 'rival'].map((q) => d.orden.filter((o) => o.quien === q).length).join() === '1,1,2' && d.orden[(d.turno + 2) % 4].quien === 'companero'), 'los cuatro están en orden, con el compañero dos golpes después');
  verificar(deDobles.every(({ d }) => d.lePegasA.id === d.orden[(d.turno + 1) % 4].id && d.teLlegaDe.id === d.orden[(d.turno + 3) % 4].id), 'dice de quién le llega y a quién le pega');
  const saques = golpes.filter((f) => f.datos.decision.tipo === 'saque');
  verificar(saques.length > 0 && saques.every((f) => {
    const { dobles } = f.datos.decision.situacion;
    const valen = ZONAS_SAQUE_DOBLES[dobles.orden[1].mano];
    return f.datos.decision.situacion.sacaElUsuario && f.opciones.filter((o) => o.clave !== 'simular').every((o) => valen.includes(o.clave.split(':')[1])) && f.datos.decision.elecciones.zonas.length === valen.length;
  }), 'al sacar solo ofrece las zonas del saque cruzado');
  verificar(['saque', 'recepcion', 'tercera', 'peloteo'].every((t) => golpes.some((f) => f.datos.decision.tipo === t)), 'pide saque, recepción, tercera bola y peloteo');
  const puntos = r.puntos.filter((x) => x.modalidad === 'dobles');
  verificar(puntos.every((x) => x.orden.length === 4 && x.golpes.every((g, i) => g.jugadorId === x.orden[i % 4]) && x.sacaElUsuario === (x.orden[0] === usuario.id)), `cada punto dice quién pegó cada golpe (${puntos.length} puntos)`);
  verificar(puntos.every((x) => x.falla === null || x.falla === x.golpes.at(-1).quien) && puntos.some((x) => x.falla === 'companero'), 'y quién falló, también si fue el compañero');
  const ajustes = golpes.filter((f) => f.datos.decision.consejoDelProfe);
  verificar(ajustes.every((f) => f.datos.decision.tipo === 'recepcion' && f.datos.decision.situacion.set > 1), `el ajuste entre sets llega con su primera recepción (${ajustes.length} veces)`);
  // Lo que se vio es lo que quedó jugado.
  const historial = (await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos;
  const guardados = historial.torneos.flatMap((t) => t.partidos ?? []).filter((x) => x.modalidad === 'dobles').length; // el torneo también dice su modalidad: se cuentan solo los partidos
  const dobles = r.terminados.filter((t) => t.modalidad === 'dobles');
  verificar(guardados === dobles.length && dobles.length > 0, `los ${dobles.length} dobles que jugó quedaron en su historial`);
  verificar(dobles.every((t) => t.companero.id === companero.id && t.sets.every((s) => Math.max(...s) >= 11)), 'el resumen dice con quién, contra quiénes y los sets');
  verificar(r.terminados.some((t) => t.modalidad === 'singles' && t.rival.id && !t.rivales), 'los singles siguen como siempre');
}

console.log('\n2b. Mirando, el profe entre sets');
{
  const partida = enElAbierto();
  const { usuario } = partida;
  const juego = await empezar(partida, { inscripcion: DOBLES_DEL_ABIERTO, ajustes: { intervencion: 'mirar' } });
  const r = await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado);
  const nombres = new Map(r.vistos.filter(esDobles).flatMap((f) => f.datos.partido.rivales.map((x) => [x.id, x.nombre])));
  const puntos = r.puntos.filter((x) => x.modalidad === 'dobles');
  const vecino = (p, pasos) => p.orden[(p.orden.indexOf(usuario.id) + pasos + 4) % 4];
  const cierres = puntos.filter((p) => p.consejoDelSet);
  verificar(cierres.length > 0 && cierres.every((p) => p.consejoDelSet.texto && !/[{}]|undefined|null/.test(p.consejoDelSet.texto) && Math.max(...p.marcador) >= 11), `habla al cerrar los sets (${cierres.length} veces; "${cierres[0]?.consejoDelSet.texto}")`);
  // El que le va a sacar en el set que sigue es al que le pegaba en este.
  const siguientes = cierres.map((p) => ({ p, q: puntos[puntos.indexOf(p) + 1] })).filter(({ p, q }) => q && q.set === p.set + 1);
  verificar(siguientes.length > 0 && siguientes.every(({ p, q }) => vecino(q, -1) === vecino(p, 1)), `habla del que le saca en el set que viene (${siguientes.length} sets)`);
  const corrigen = siguientes.filter(({ p }) => p.consejoDelSet.saque);
  verificar(corrigen.every(({ p }) => p.consejoDelSet.texto.includes(nombres.get(vecino(p, 1)))), `y cuando corrige la recepción dice quién es (${corrigen.length} veces)`);
}

console.log('\n3. Apagado (como arranca)');
{
  const juego = await empezar(enElAbierto(), { ajustes: { doblesEnVivo: undefined }, inscripcion: DOBLES_DEL_ABIERTO });
  const { ajustes } = await juego.enviar({ tipo: 'ajustes' });
  const r = await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado);
  verificar(ajustes.doblesEnVivo === false && !r.vistos.some(esDobles) && r.vistos.length > 0, 'no frena en ningún dobles y los singles sí');
  verificar(/"modalidad":"dobles"/.test(JSON.stringify((await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos)), 'los juega el motor');
  verificar(!(await juego.enviar({ tipo: 'ajustes', doblesEnVivo: 'si' })).ok, 'un valor que no es true ni false da error');
}

console.log('\n4. La Selección y las series de equipos');
{
  const p = figura({ nivel: 98 });
  let juego = await empezar(p, { ajustes: { partidosEnVivo: 'ninguno' } });
  await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado);
  p.mundo.internacional.seleccion.porAnio[p.mundo.anio]['mayores-m'].titulares[0] = p.usuario.id;
  p.mundo.semana = 23;
  juego = await empezar(p, { ajustes: { partidosEnVivo: 'importantes' } });
  const vistos = [];
  for (let s = 23; s <= 26; s++) {
    Object.assign(juego._partida().usuario.estado, { cansancio: 5, estres: 5, lesion: null, volviendo: null });
    vistos.push(...(await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { jugar: () => false })).terminados);
  }
  const de = (m) => vistos.filter((t) => t.modalidad === m);
  verificar(de('dobles').length > 0 && de('mixto').length > 0, `con la Selección juega dobles y mixto en vivo (${de('dobles').length} y ${de('mixto').length}; ${de('mixto')[0]?.torneo})`);

  const enLaLiga = await empezar(enEuropa(), { ajustes: { partidosEnVivo: 'importantes' } });
  const series = [];
  for (let s = 37; s <= 45; s++) {
    Object.assign(enLaLiga._partida().usuario.estado, { cansancio: 5, estres: 5, lesion: null, volviendo: null }); // lesionado, su equipo juega sin él
    series.push(...(await seguir(enLaLiga, (await enLaLiga.enviar({ tipo: 'continuar' })).estado)).terminados);
  }
  verificar(series.some((t) => t.modalidad === 'dobles' && t.ronda === 'Serie'), `y los dobles de las series de su liga (${series.filter((t) => t.modalidad === 'dobles').length} de ${series.length} partidos)`);
}

console.log('\n5. Guardar y retomar');
{
  const aMitad = (f, vistos) => esDobles(f) && vistos.filter(esDobles).length === 25;
  await guardarYRetomar('un dobles a medias', enElAbierto(), { donde: aMitad, inscripcion: DOBLES_DEL_ABIERTO, jugar: esDobles });
  // En las series pesan los nervios de jugar para el equipo: tienen que viajar en el archivo.
  const nervioso = enEuropa();
  nervioso.usuario.reaccionEquipo = -1;
  const enLaSerie = (f, vistos) => f.tipo === 'partidoEnVivo' && f.datos.partido.ronda === 'Serie' && f.datos.partido.modalidad === 'singles' && vistos.filter((v) => v.datos.partido.numero === f.datos.partido.numero).length === 40;
  await guardarYRetomar('un single de una serie', copia(nervioso), { donde: enLaSerie, semanas: 5 });
}

console.log('\n6. La dificultad');
{
  const jugar = async (dificultad) => {
    const juego = await empezar(enElAbierto(), { ajustes: { partidosEnVivo: 'ninguno', dificultad }, inscripcion: DOBLES_DEL_ABIERTO });
    await seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado);
    return JSON.stringify((await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos);
  };
  verificar(await jugar('normal') !== await jugar('dificil'), 'también vale en los dobles que juega el motor');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
