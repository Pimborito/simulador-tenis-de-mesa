// Revisión del pedido al profe en pantalla (v0.137.0): qué se le puede pedir, qué tan probable es que lo escuche, el pedido de esta semana y que nada de lo que se muestra se pueda
// pedir y falle al jugar (engine/carrera/pedidoAlProfe.js, api/vistas/pedidoAlProfe.js).
// Uso: node pruebas/revisiones/pedido-al-profe.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { comoLoEscucharia } from '../../engine/carrera/pedidoAlProfe.js';
import { crearJuego } from '../../api/juego.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { PEDIDOS, SESION_DEL_PROFE } from '../../data/carrera.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);

/** Una partida abierta por la API, con lo que hace falta para mirar el pedido y jugar semanas. */
function abrir(arranque, cambios = {}) {
  const p = crearPartida({ semilla, arranque });
  Object.assign(p.usuario, cambios);
  const juego = crearJuego({ partida: p, autoguardar: false });
  const enviar = (tipo, datos = {}) => juego.enviar({ tipo, ...datos });
  const ver = () => enviar('ver', { pantalla: 'plantilla' }).datos;
  /** Juega la semana contestando lo que venga por defecto. */
  const semana = () => {
    let r = enviar('continuar');
    for (let i = 0; i < 200 && r.ok && r.estado.estado === 'frenoPendiente'; i++) r = enviar('responderTodos');
    return r;
  };
  enviar('ajustes', { ajustes: { modo: 'ninguno' } });
  return { p, enviar, ver, semana };
}

console.log('1. Qué se le puede pedir');
{
  const grande = abrir('deGrande');
  const { ejerciciosParaPedir: lista } = grande.ver();
  verificar(lista.length === SESION_DEL_PROFE.base.length && lista.every((e) => e.nombre === EJERCICIOS[e.clave].nombre && e.atributos.length && e.atributos.every((a) => a.nombre && a.estadoTexto)), `de grande, los ${lista.length} del club, cada uno con su nombre y lo que trabaja: ${lista[0].nombre} (${lista[0].atributos.map((a) => a.nombre).join(', ')})`);
  verificar(lista.filter((e) => e.deSuEstilo).length === 1, `uno es el de su estilo: ${lista.find((e) => e.deSuEstilo).nombre}`);
  const chico = abrir('deChico', { edad: 10 });
  const suyos = chico.ver().ejerciciosParaPedir;
  verificar(!suyos.some((e) => e.clave === 'partidoDesde8a8') && suyos.length === lista.length - 1, `a los 10 años no está "${EJERCICIOS.partidoDesde8a8.nombre}"`);
  const no = (juego, ejercicio) => { const r = juego.enviar('pedirEjercicio', { ejercicio }); return !r.ok && r.motivo; };
  verificar(no(grande, 'fisicoFondo') && no(grande, 'inventado') && no(chico, 'partidoDesde8a8'), `lo que no se puede, no lo acepta y dice por qué: "${no(grande, 'fisicoFondo')}"; "${no(chico, 'partidoDesde8a8')}"`);
  verificar(!grande.enviar('decidir', { decision: { pedido: 'fisicoFondo' } }).ok && grande.enviar('decidir', { decision: { pedido: 'canastoSaques' } }).ok, 'por `decidir` pasa por el mismo control');
  const fallan = lista.filter((e) => { const j = abrir('deGrande'); return !j.enviar('pedirEjercicio', { ejercicio: e.clave }).ok || !j.semana().ok || j.p.usuario.pedidoAlProfe?.ejercicio !== e.clave; });
  verificar(!fallan.length, `todos los de la lista se pueden pedir y la semana se juega${fallan.length ? `; fallan ${fallan.map((e) => e.clave)}` : ''}`);
}

console.log('2. El pedido de esta semana');
{
  const j = abrir('deGrande');
  verificar(j.ver().pedidoAlProfe === null && !j.ver().ejerciciosParaPedir.some((e) => e.pedido), 'sin pedir no hay nada');
  j.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' });
  const v = j.ver();
  verificar(v.pedidoAlProfe?.ejercicio === 'canastoSaques' && v.pedidoAlProfe.nombre === 'Canasto de saques' && v.pedidoAlProfe.nuevo && v.pedidoAlProfe.laSemanaPasada === null && v.ejerciciosParaPedir.filter((e) => e.pedido).map((e) => e.clave).join() === 'canastoSaques', 'apenas lo pide se ve, antes de jugar');
  j.enviar('pedirEjercicio', { ejercicio: null });
  verificar(j.ver().pedidoAlProfe === null, 'y se puede arrepentir');
  j.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' });
  j.semana();
  const despues = j.ver().pedidoAlProfe;
  verificar(despues && !despues.nuevo && despues.laSemanaPasada === PEDIDOS.textos.laSemanaPasada[j.p.usuario.pedidoAlProfe.aceptado ? 'si' : 'no'], `después de jugar sigue en pie y dice qué pasó: "${despues?.laSemanaPasada}"`);
  // Insistir: pedir de nuevo lo mismo no borra los rechazos.
  Object.assign(j.p.usuario.pedidoAlProfe, { aceptado: false, rechazosSeguidos: PEDIDOS.semanasAntesDeMolestar });
  j.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' });
  const insiste = j.ver().pedidoAlProfe;
  verificar(insiste.rechazosSeguidos === PEDIDOS.semanasAntesDeMolestar && /relación/.test(insiste.aviso) && !/[{}]/.test(insiste.aviso), `si insiste, le avisa: "${insiste.aviso}"`);
  j.enviar('pedirEjercicio', { ejercicio: 'multibolaReves' });
  verificar(j.ver().pedidoAlProfe.nuevo && !j.ver().pedidoAlProfe.aviso, 'pedir otro empieza de cero');
  j.enviar('pedirEjercicio', { ejercicio: null });
  j.semana();
  verificar(j.p.usuario.pedidoAlProfe === null && j.ver().pedidoAlProfe === null, 'dejar de pedir lo saca');
}

console.log('3. Qué tan probable es que lo escuche');
{
  const casos = [['deChico', { edad: 11 }, 'edad'], ['deGrande', { edad: 28, relacionProfe: 5 }, 'relacion'], ['deGrande', { edad: 28, relacionProfe: 95 }, null]].map(([arranque, cambios, espera]) => { const j = abrir(arranque, cambios); return { j, espera, c: j.ver().chanceDelPedido }; });
  for (const { c } of casos) console.log(`      ${c.porcentaje} %: ${c.texto}. ${c.porQue ?? ''}`);
  verificar(casos[0].c.porcentaje < casos[1].c.porcentaje && casos[1].c.porcentaje < casos[2].c.porcentaje && casos[0].c.porQue === PEDIDOS.textos.porQue.edad && casos[1].c.porQue === PEDIDOS.textos.porQue.relacion, 'de chico casi nunca, de grande depende de la relación, y dice qué le juega en contra');
  // Lo que dice, contra lo que pasa: la misma semana jugada muchas veces con otro azar.
  const base = abrir('deGrande', { edad: 28, relacionProfe: 60 });
  base.semana();
  base.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' });
  const antes = JSON.stringify(base.p);
  const dice = comoLoEscucharia(base.p).chance;
  base.ver();
  verificar(JSON.stringify(base.p) === antes, 'mirarlo no cambia nada');
  const copia = empaquetar(base.p);
  const { jugarSemana } = await import('../../engine/carrera/semanaDelUsuario.js');
  let si = 0;
  const veces = 60;
  for (let i = 0; i < veces; i++) { const q = desempaquetar(copia); for (let k = 0; k < i; k++) q.azar.chance(0.5); if (jugarSemana(q, { pedido: 'canastoSaques' }).pedido.aceptado) si += 1; }
  verificar(Math.abs(si / veces - dice) < 0.2, `dice ${Math.round(dice * 100)} % y jugando la semana ${veces} veces lo escuchó el ${Math.round(si / veces * 100)} %`);
}

console.log('4. En Mirandela y sin profe');
{
  const j = abrir('deGrande');
  const division = j.p.mundo.internacional.europa.divisiones.find((d) => d.sexo === j.p.usuario.sexo);
  j.p.usuario.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: division.equipos[0].id, desde: { anio: j.p.mundo.anio, semana: 1 }, hasta: { anio: j.p.mundo.anio + 1, semana: 31 }, sueldo: 1200, semanasAfuera: 5 };
  verificar(j.ver().ejerciciosParaPedir.length === SESION_DEL_PROFE.base.length && j.ver().chanceDelPedido.porcentaje > 0 && j.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' }).ok && j.semana().ok, `en el centro también se puede (${j.ver().chanceDelPedido.porcentaje} %)`);
  const solo = abrir('deGrande');
  solo.p.mundo.clubes.find((c) => c.id === solo.p.usuario.clubId).profes = [];
  const v = solo.ver(), r = solo.enviar('pedirEjercicio', { ejercicio: 'canastoSaques' });
  verificar(v.chanceDelPedido === null && !v.ejerciciosParaPedir.length && !r.ok, `sin profe no hay a quién pedirle: "${r.motivo}"`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
