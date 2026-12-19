// Revisión del historial semanal de la economía (v0.65.0): la cuenta anota cómo cierra cada semana y la API lo muestra en `historialEconomia`.
// Mira: (1) que cada semana anotada cierre con el saldo de la cuenta y coincida con la semana jugada, (2) el tope de 104 semanas, (3) la pantalla de la
// API (orden, `semanas`, mejor y peor semana, años cerrados), (4) el guardado, la migración 17→18 y una partida sin historia, y (5) el entrenador.
// Uso: node pruebas/revisiones/historial-economia.js
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { migrar } from '../../guardado/migraciones.js';
import { HISTORIAL_DE_LA_CUENTA } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const hacer = (juego, mensaje) => { const x = juego.enviar(mensaje); if (!x.ok) throw new Error(`${mensaje.tipo}: ${x.motivo}`); return x; };

function jugarSemana(juego) {
  hacer(juego, { tipo: 'decidir', automatico: true });
  let x = juego.enviar({ tipo: 'continuar' });
  while (x.ok && x.estado.estado === 'frenoPendiente') x = juego.enviar({ tipo: 'responder', freno: x.estado.freno.id, clave: 'porDefecto' });
  return x;
}

const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
const juego = crearJuego({ guardado, autoguardar: false });
hacer(juego, { tipo: 'ajustes', partidosEnVivo: 'ninguno' });
hacer(juego, { tipo: 'nuevaPartida', semilla: 7, arranque: 'deAdolescente', familia: 'media' });

console.log('1. Cada semana queda anotada');
const vista = () => hacer(juego, { tipo: 'ver', pantalla: 'historialEconomia' }).datos;
const economia = () => hacer(juego, { tipo: 'ver', pantalla: 'economia' }).datos;
const anotadas = [];
for (let i = 0; i < 10; i++) {
  const antes = hacer(juego, { tipo: 'ver', pantalla: 'inicioJugador' }).datos;
  jugarSemana(juego);
  const v = vista();
  const ultima = v.semanas[v.semanas.length - 1];
  anotadas.push({ ultima, saldoDeLaCuenta: economia().saldoNumero, antes });
}
// Lo que traiga un evento de esa semana llega después del cierre de la cuenta: la semana siguiente tiene que arrancar de ahí y sumarle su neto.
verificar(anotadas.every((a, i) => Math.abs(a.ultima.saldo.valor - ((i === 0 ? 0 : anotadas[i - 1].saldoDeLaCuenta) + a.ultima.neto.valor)) <= 2), 'el saldo anotado de cada semana es el de la cuenta de la semana anterior más su neto');
verificar(anotadas.filter((a) => a.ultima.saldo.valor === a.saldoDeLaCuenta).length >= 7, 'casi siempre coincide con el de la cuenta (cambia solo si un evento de esa semana mueve plata después del cierre)');
verificar(vista().semanas.length === 10, 'después de 10 semanas hay 10 anotadas');
const orden = vista().semanas;
verificar(orden.every((s, i) => i === 0 || (s.anio === orden[i - 1].anio ? s.semana === orden[i - 1].semana + 1 : s.semana === 1 && orden[i - 1].semana === SEMANAS_POR_ANIO)), 'las semanas van seguidas, de la más vieja a la más nueva');
verificar(orden.every((s) => s.neto.valor === s.ingresos.valor - s.gastos.valor && s.ingresos.texto.includes('$') && s.real.valor !== 0 || s.saldo.valor === 0), 'el neto es ingresos menos gastos y los montos traen su texto');

console.log('\n2. El tope y los años');
for (let i = 0; i < SEMANAS_POR_ANIO * 3 - 10; i++) jugarSemana(juego);
const v = vista();
verificar(v.semanas.length === HISTORIAL_DE_LA_CUENTA.semanas, `con más de ${HISTORIAL_DE_LA_CUENTA.semanas} semanas jugadas quedan las últimas ${HISTORIAL_DE_LA_CUENTA.semanas}`);
verificar(v.anios.length >= 2 && v.anios.every((a) => a.totalIngresos.valor === a.ingresos.reduce((s, l) => s + l.valor, 0) || Math.abs(a.totalIngresos.valor - a.ingresos.reduce((s, l) => s + l.valor, 0)) <= a.ingresos.length), `los años cerrados traen el total por concepto (${v.anios.length} años)`);
const anioCerrado = v.anios[0];
const delAnio = v.semanas.filter((s) => s.anio === v.anios[v.anios.length - 1].anio);
verificar(delAnio.length === SEMANAS_POR_ANIO && Math.abs(delAnio.reduce((s, x) => s + x.ingresos.valor, 0) - v.anios[v.anios.length - 1].totalIngresos.valor) <= SEMANAS_POR_ANIO, 'las 52 semanas de un año suman lo que dice el año cerrado (con el redondeo de cada semana)');
verificar(v.semanas.some((s) => s.ingresos.valor > 0) && v.mejorSemana.neto.valor >= v.peorSemana.neto.valor && v.semanas.some((s) => s.anio === v.mejorSemana.anio && s.semana === v.mejorSemana.semana), 'hay mejor y peor semana, y son semanas de la lista');
const ultimas5 = hacer(juego, { tipo: 'ver', pantalla: 'historialEconomia', semanas: 5 }).datos;
verificar(ultimas5.semanas.length === 5 && ultimas5.semanas[4].semana === v.semanas[v.semanas.length - 1].semana, '`semanas: 5` trae las últimas 5');
verificar(hacer(juego, { tipo: 'ver', pantalla: 'historialEconomia', semanas: 0 }).datos.semanas.length === 0, '`semanas: 0` trae la lista vacía');
verificar(anioCerrado.saldo.valor !== undefined, 'cada año cerrado trae su saldo de cierre');

console.log('\n3. Guardado y migración');
const guardo = await juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
const otro = crearJuego({ guardado, autoguardar: false });
const cargo = await otro.enviar({ tipo: 'cargar', ranura: 'manual1' });
const despues = otro.enviar({ tipo: 'ver', pantalla: 'historialEconomia' }).datos;
verificar(guardo.ok && cargo.ok && JSON.stringify(despues) === JSON.stringify(vista()), 'se guarda y se carga con la misma historia');
const viejo = { version: 17, economia: { saldo: 5, anios: [], anual: { ingresos: {}, gastos: {} } } };
const migrado = migrar(viejo, 17, 18);
verificar(Array.isArray(migrado.economia.historial) && migrado.economia.historial.length === 0, 'una partida del formato 17 se migra al 18 con la historia vacía');

console.log('\n4. Una partida sin historia y el entrenador');
const partidaVieja = crearJuego({ guardado: crearGuardado({ almacen: crearAlmacenEnMemoria() }), autoguardar: false });
hacer(partidaVieja, { tipo: 'nuevaPartida', semilla: 5, arranque: 'deGrande', familia: 'media' });
const sinHistoria = hacer(partidaVieja, { tipo: 'ver', pantalla: 'historialEconomia' }).datos;
verificar(sinHistoria.semanas.length === 0 && sinHistoria.mejorSemana === null && sinHistoria.peorSemana === null, 'sin semanas jugadas la lista queda vacía y sin mejor ni peor semana');
const entrenador = crearJuego({ guardado: crearGuardado({ almacen: crearAlmacenEnMemoria() }), autoguardar: false });
hacer(entrenador, { tipo: 'ajustes', partidosEnVivo: 'ninguno' });
hacer(entrenador, { tipo: 'nuevaPartida', semilla: 9, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
let paso = hacer(entrenador, { tipo: 'accion', id: 'retirarse' });
while (paso.estado.estado === 'frenoPendiente') paso = hacer(entrenador, { tipo: 'responder', freno: paso.estado.freno.id, clave: paso.estado.freno.opciones[0].clave });
for (let i = 0; i < 6; i++) jugarSemana(entrenador);
const delEntrenador = hacer(entrenador, { tipo: 'ver', pantalla: 'historialEconomia' }).datos;
verificar(paso.estado.etapa === 'entrenador' && delEntrenador.semanas.length >= 6, 'el entrenador también anota sus semanas');

console.log(`\nerrores ${errores}`);
