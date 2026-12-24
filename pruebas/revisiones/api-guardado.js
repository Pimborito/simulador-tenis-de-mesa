// Revisión del guardado por la API (v0.49): guardar y cargar con la puerta única, el autoguardado, copias de seguridad y el trabajador.
// Uso: node pruebas/revisiones/api-guardado.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Una partida cargada tiene que seguir igual que la original (misma semana, mismo resultado).
import { crearJuego } from '../../api/juego.js';
import { atendedor } from '../../api/trabajador.js';
import { crearCliente } from '../../api/cliente.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);

const jugar = async (juego, semanas) => {
  for (let i = 0; i < semanas; i++) {
    await juego.enviar({ tipo: 'decidir', automatico: true });
    const r = await juego.enviar({ tipo: 'continuar' });
    if (r.estado.estado === 'frenoPendiente') await juego.enviar({ tipo: 'responderTodos' });
  }
};

console.log('1. Guardar y cargar');
const almacen = crearAlmacenEnMemoria();
const guardado = crearGuardado({ almacen });
const a = crearJuego({ guardado, autoguardar: false });
verificar(!(await crearJuego().enviar({ tipo: 'guardados' }).catch(() => ({ ok: false }))).ok, 'sin guardado, los mensajes de guardado dan error claro');
await a.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
await jugar(a, 8);
verificar((await a.enviar({ tipo: 'guardar', ranura: 'manual1' })).ok, 'guardar en una ranura');
const lista = await a.enviar({ tipo: 'guardados' });
verificar(lista.ok === true, 'la lista de guardados dice ok, como las demás respuestas');
verificar(lista.ranuras.length === 1 && lista.ranuras[0].ranura === 'manual1' && lista.ranuras[0].edad > 0, `la ranura se ve sin abrirla: ${JSON.stringify(lista.ranuras[0])}`);
await jugar(a, 6);
const fechaA = (await a.enviar({ tipo: 'estado' })).estado.fecha;
const b = crearJuego({ guardado, autoguardar: false });
verificar((await b.enviar({ tipo: 'cargar', ranura: 'manual1' })).ok, 'cargar en otro juego');
verificar((await b.enviar({ tipo: 'estado' })).estado.fecha.semana === fechaA.semana - 6, 'vuelve a la semana de cuando se guardó');
await jugar(b, 6);
verificar(JSON.stringify((await b.enviar({ tipo: 'estado' })).estado) === JSON.stringify((await a.enviar({ tipo: 'estado' })).estado), 'jugando lo mismo da lo mismo (la partida cargada es idéntica)');
verificar(!(await b.enviar({ tipo: 'cargar', ranura: 'manual3' })).ok, 'cargar una ranura vacía da error claro');

console.log('2. Con algo por contestar');
const c = crearJuego({ guardado, autoguardar: false });
await c.enviar({ tipo: 'nuevaPartida', semilla: semilla + 1, arranque: 'deAdolescente' });
let r;
for (let i = 0; i < 60 && (r = await c.enviar({ tipo: 'continuar' })).estado.estado !== 'frenoPendiente'; i++);
verificar(r.estado.estado === 'frenoPendiente' && !(await c.enviar({ tipo: 'guardar', ranura: 'manual2' })).ok, 'con un freno pendiente no se guarda (y dice por qué)');
await c.enviar({ tipo: 'responderTodos' });
verificar((await c.enviar({ tipo: 'guardar', ranura: 'manual2' })).ok, 'contestado, sí');

console.log('3. Autoguardado y copias');
const alm2 = crearAlmacenEnMemoria();
const d = crearJuego({ guardado: crearGuardado({ almacen: alm2 }) });
await d.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente' });
await jugar(d, 30);
await d.esperarGuardado();
const auto = (await d.enviar({ tipo: 'guardados' })).ranuras;
verificar(auto.some((x) => x.ranura.startsWith('auto')), `se autoguardó (${auto.map((x) => x.ranura).join(', ')})`);
verificar((await d.enviar({ tipo: 'ajustes', autoguardar: false })).ajustes.autoguardar === false, 'el autoguardado se apaga con un ajuste');
const copia = await d.enviar({ tipo: 'exportar' });
verificar(copia.ok && typeof copia.base64 === 'string' && copia.resumen.etapa === 'jugador', 'exportar da texto base64');
const e = crearJuego({ guardado: crearGuardado({ almacen: crearAlmacenEnMemoria() }) });
verificar((await e.enviar({ tipo: 'importar', base64: copia.base64 })).ok && JSON.stringify((await e.enviar({ tipo: 'estado' })).estado) === JSON.stringify((await d.enviar({ tipo: 'estado' })).estado), 'importar deja la misma partida');
const ultima = await crearJuego({ guardado: crearGuardado({ almacen: alm2 }) }).enviar({ tipo: 'cargarUltima' });
verificar(ultima.ok, 'cargar la última ranura');

console.log('4. El trabajador');
const atender = atendedor();
const canal = { f: null, onmessage: null, onerror: null, postMessage(datos) { atender(datos).then((respuesta) => this.onmessage({ data: respuesta })); }, terminate() {} };
const cliente = crearCliente({ trabajador: canal });
const [x, y] = await Promise.all([cliente.enviar({ tipo: 'estado' }), cliente.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico' })]);
verificar(x.estado.estado === 'menu' && y.ok, 'el cliente manda y recibe por el canal, sin mezclar respuestas');
verificar((await cliente.enviar({ tipo: 'estado' })).estado.etapa === 'jugador', 'el trabajador conserva la partida entre mensajes');
verificar(!(await cliente.enviar({ tipo: 'inventado' })).ok, 'un mensaje desconocido responde error, no se cae');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
