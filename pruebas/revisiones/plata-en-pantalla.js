// Revisión de la plata como la ve el usuario (v0.98.2): api/vistas/economia.js, los préstamos y el pase de club.
// Uso: node pruebas/revisiones/plata-en-pantalla.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que cada cosa que el motor anota en la cuenta tenga su nombre escrito, que los negativos lleven el
// signo adelante, que cada origen diga sus condiciones o por qué no presta, que lo que anuncia un préstamo sea lo que después se cobra, que el pedido de la
// semana se vea (también al cargar la partida) y se pueda sacar, y que el club propio no esté entre los del pase.
import { readdirSync, readFileSync } from 'node:fs';
import { crearPartida } from '../../engine/carrera/partida.js';
import { crearJuego } from '../../api/juego.js';
import { CONCEPTOS, lineas } from '../../api/vistas/economia.js';
import { pesosEnPantalla } from '../../api/vistas/comun.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { INGRESO_POR_FRANJA, PRESTAMOS } from '../../data/economia.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const abrir = (op = {}, guardado = null) => crearJuego({ partida: crearPartida({ semilla, arranque: 'deGrande', edad: 20, familia: 'media', ...op }), guardado, autoguardar: false });
const plata = (juego) => juego.enviar({ tipo: 'ver', pantalla: 'economia' }).datos;
const continuar = (juego) => { juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' }); let r = juego.enviar({ tipo: 'continuar' }); while (r.ok && r.estado.freno) r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); };

console.log('1. Los textos');
{
  const archivos = readdirSync('engine', { recursive: true }).filter((f) => f.endsWith('.js'));
  const anotados = new Set(archivos.flatMap((f) => [...readFileSync(`engine/${f}`, 'utf8').matchAll(/asentar\([^,]+, [^,]+, '([^']+)'/g)].map((m) => m[1])));
  for (const franja of Object.keys(INGRESO_POR_FRANJA)) anotados.add(franja);
  const sinNombre = [...anotados].filter((clave) => !CONCEPTOS[clave]);
  verificar(anotados.size > 40 && sinNombre.length === 0, `los ${anotados.size} conceptos del motor tienen nombre ${sinNombre.join(', ')}`);
  // Los que el motor ya no anota pero pueden estar en las cuentas de una partida guardada (la pasantía se sacó en la v0.172.0).
  const sobran = Object.keys(CONCEPTOS).filter((clave) => !anotados.has(clave) && clave !== 'pasantia');
  verificar(sobran.length === 0, `y no sobra ninguno ${sobran.join(', ')}`);
  verificar(pesosEnPantalla(-1035) === '-$ 1.035' && pesosEnPantalla(85000) === '$ 85.000' && pesosEnPantalla(-0.2) === '$ 0', `los negativos: ${pesosEnPantalla(-1035)}`);
  verificar(lineas({ interesDePrestamo: 10 })[0].texto === 'Interés del préstamo', 'los préstamos, con tilde');
}

console.log('2. Quién presta y por qué no');
{
  const de = (juego, origen) => plata(juego).puedePedir.find((o) => o.origen === origen);
  const chico = abrir({ edad: 14, arranque: 'deChico' }), grande = abrir({ edad: 20 }), adulto = abrir({ edad: 35 });
  verificar(/18 años/.test(de(chico, 'banco').motivo) && !de(chico, 'banco').puede, `a un chico: "${de(chico, 'banco').motivo}"`);
  verificar(/ganes al menos \$ /.test(de(grande, 'banco').motivo), `sin ingresos: "${de(grande, 'banco').motivo}"`);
  verificar(/edad/.test(de(adulto, 'familia').motivo), `a un adulto: "${de(adulto, 'familia').motivo}"`);
  const f = de(grande, 'familia');
  verificar(f.puede && f.motivo === null && f.maximo > 0 && f.cuotas === PRESTAMOS.familia.cuotas && f.tasaTexto === 'Sin interés', `la familia presta ${f.texto} en ${f.cuotas} cuotas, ${f.tasaTexto.toLowerCase()}`);
  const r = grande.enviar({ tipo: 'prestamo', origen: 'banco', monto: 1000 });
  verificar(!r.ok && r.motivo === de(grande, 'banco').motivo, 'pedirlo igual da el mismo motivo');
  verificar(/Lo máximo/.test(grande.enviar({ tipo: 'prestamo', origen: 'familia', monto: f.maximo + 1 }).motivo), 'pasarse del máximo lo dice con el monto');
  grande._partida().economia.familia.ayudaDisponible = 0;
  verificar(/no te puede prestar/.test(de(grande, 'familia').motivo), `sin ayuda disponible: "${de(grande, 'familia').motivo}"`);
  grande._partida().economia.recientes = Array(12).fill(200000);
  const b = de(grande, 'banco');
  verificar(b.puede && b.tasaTexto === '30 % anual', `con ingresos el banco presta ${b.texto} al ${b.tasaTexto}`);
  grande._partida().economia.prestamos.push({ origen: 'banco', principal: b.maximo, restante: b.maximo, cuotaDeCapital: b.maximo / 52, tasaAnual: 0.3 });
  verificar(/Ya le debés/.test(de(grande, 'banco').motivo), `con todo tomado: "${de(grande, 'banco').motivo}"`);
}

console.log('3. El pedido de la semana y la deuda');
{
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const juego = abrir({}, guardado);
  juego._partida().economia.recientes = Array(12).fill(200000);
  verificar(plata(juego).prestamoPedido === null, 'sin pedir, no hay pedido');
  juego.enviar({ tipo: 'prestamo', origen: 'banco', monto: 520000 });
  const pedido = plata(juego).prestamoPedido;
  verificar(pedido.pedido.valor === 520000 && pedido.faltan === 52 && pedido.cuota.valor === 13000 && pedido.interes.valor === 3000, `se ve pedido: ${pedido.pedido.texto}, primera cuota ${pedido.cuota.texto} (interés ${pedido.interes.texto})`);
  juego.enviar({ tipo: 'prestamo', monto: 0 });
  verificar(plata(juego).prestamoPedido === null, 'se puede sacar');
  juego.enviar({ tipo: 'prestamo', origen: 'banco', monto: 520000 });
  const archivo = await juego.enviar({ tipo: 'exportar' });
  const otro = crearJuego({ guardado, autoguardar: false });
  const abierta = await otro.enviar({ tipo: 'importar', base64: archivo.base64 });
  verificar(archivo.ok && abierta.ok && JSON.stringify(plata(otro).prestamoPedido) === JSON.stringify(pedido), `al volver a abrir la partida sigue pedido ${abierta.motivo ?? ''}`);
  verificar(otro.enviar({ tipo: 'prestamo', monto: 0 }).ok && plata(otro).prestamoPedido === null, 'y también se puede sacar');
  continuar(juego);
  let d = plata(juego);
  const cobrado = d.semana.gastos.filter((g) => /Prestamo/.test(g.clave)).reduce((s, g) => s + g.valor, 0);
  verificar(d.prestamoPedido === null && d.prestamos.length === 1 && d.prestamos[0].faltan === 51 && Math.abs(cobrado - pedido.cuota.valor) <= 1, `al avanzar entra, paga lo anunciado (${cobrado}) y faltan ${d.prestamos[0]?.faltan} cuotas`);
  const anunciada = d.prestamos[0].cuota.valor;
  continuar(juego);
  d = plata(juego);
  const segunda = d.semana.gastos.filter((g) => /Prestamo/.test(g.clave)).reduce((s, g) => s + g.valor, 0);
  verificar(Math.abs(segunda - anunciada) <= 1 && d.prestamos[0].faltan === 50, `la cuota que anuncia es la que se cobra (${anunciada} y ${segunda})`);
}

console.log('4. El pase');
{
  const juego = abrir({ edad: 12, arranque: 'deChico' });
  const accion = juego.enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === 'pedirPase');
  const { clubId } = juego._partida().usuario;
  verificar(accion.disponible && accion.parametros.clubId.length > 5 && !accion.parametros.clubId.some((c) => c.clave === clubId), `entre los ${accion.parametros?.clubId.length} clubes no está el suyo`);
  verificar(!juego.enviar({ tipo: 'accion', id: 'pedirPase', parametros: { clubId } }).ok && juego._partida().usuario.clubId === clubId, 'y pedirlo igual se rechaza');
  verificar(juego.enviar({ tipo: 'accion', id: 'pedirPase', parametros: { clubId: accion.parametros.clubId[0].clave } }).ok && juego._partida().usuario.clubId !== clubId, 'a otro, se va');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
