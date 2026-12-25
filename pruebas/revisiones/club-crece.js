// Revisión de cómo crece el club propio (v0.127.0): cuándo conviene una mesa más y el aviso (engine/club/otraMesa.js), cuánto sueldo saca el dueño (engine/club/caja.js), el nivel
// que se acerca al de sus mejores con los años (engine/carrera/pases.js) y el decisor, que lo agranda.
// Uso: node pruebas/revisiones/club-crece.js [semilla] [años] — con años, juega además esos años con el decisor y muestra cómo creció (unos 25 s por año)
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { fundarClub, costoDeFundar } from '../../engine/club/fundar.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/lugar.js';
import { otraMesa } from '../../engine/club/otraMesa.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { gastosFijosDelClub, reservaDelClub } from '../../engine/club/caja.js';
import { actualizarNivelDeLosClubes, cambiarDeClub } from '../../engine/carrera/pases.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { INVERSIONES } from '../../data/club.js';
import { CLUBES_VIVOS } from '../../data/carrera.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 8);
const suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
function duenio(mesas = 3) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  Object.assign(p.entrenador, { prestigio: 20, semanasEnElRol: 200 });
  p.entrenador.formacion.nivel = 1;
  p.economia.saldo = 3e7;
  const { zona } = p.usuario;
  fundarClub(p, { nombre: 'Prueba', zona, mesas, aporte: Math.round(costoDeFundar(p, zona, mesas)) + 3e6, prestamo: 0 });
  return p;
}
const elClub = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);
const socios = (p) => sociosDelClub(p.mundo, p.club.clubId).length;
/** Trae socios de otros clubes hasta llenarlo. */
function llenar(p) {
  while (socios(p) < cupoDeSocios(elClub(p))) cambiarDeClub(p.mundo, p.mundo.jugadores.find((j) => j.esNpc && !j.retirado && !j.residencia && j.clubId !== p.club.clubId), p.club.clubId);
}
const semana = (p, club = {}) => jugarSemanaEntrenador(p, { club });
const avisos = (r) => r.frenos.filter((f) => f.tipo === 'clubLleno');

console.log('1. Cuándo conviene otra mesa');
{
  const p = duenio();
  verificar(!otraMesa(p).lleno && !otraMesa(p).conviene && !avisos(semana(p)).length, `con ${socios(p)} socios y ${elClub(p).mesas} mesas no conviene ni avisa`);
  llenar(p);
  const antes = JSON.stringify(p.club);
  const m = otraMesa(p);
  verificar(m.conviene && m.semanas === Math.ceil(m.costo / m.deja) && JSON.stringify(p.club) === antes, `lleno conviene: cuesta $ ${Math.round(m.costo)}, deja $ ${Math.round(m.deja)} por semana y se paga en ${m.semanas}`);
  const r = semana(p);
  verificar(avisos(r).length === 1, 'y avisa');
  llenar(p);
  verificar(!avisos(semana(p)).length, 'una sola vez por tamaño');
  // Lo que dice que deja, contra lo que pasa: la misma semana con una mesa más y seis socios más.
  const cuenta = () => { const { ingresos, gastos } = p.club.caja.semana; return ingresos.cuotas + ingresos.clases + (ingresos.cantina ?? 0) - gastos.alquiler - gastos.mantenimiento; };
  llenar(p); semana(p); const primero = cuenta(); const dice = otraMesa(p).deja;
  p.club.caja.saldo = 5e6;
  semana(p, { mesas: 1 }); llenar(p); semana(p);
  const paso = cuenta() - primero;
  verificar(Math.abs(paso - dice) < dice * 0.35, `decía que deja $ ${Math.round(dice)} y dejó $ ${Math.round(paso)} (las clases dependen de quiénes lleguen)`);
  verificar(avisos(semana(p)).length === 0 && p.club.avisoDeOtraMesa === 4, 'con una mesa más y lleno de nuevo ya había avisado otra vez');
  p.club.cuotaFactor = 0.6;
  for (const j of sociosDelClub(p.mundo, p.club.clubId)) j.tomaClases = false;
  elClub(p).nivel = 20;
  verificar(otraMesa(p).deja < m.deja * 0.5, 'con la cuota al mínimo y sin clases deja mucho menos');
  elClub(p).mesas = INVERSIONES.ampliarLocal.maximoDeMesas;
  verificar(!otraMesa(p).entra && !otraMesa(p).conviene, 'con el local al máximo no entra otra');
}

console.log('2. Cuánto sueldo saca el dueño');
{
  const p = duenio();
  llenar(p);
  p.club.caja.saldo = reservaDelClub(p) * 3;
  const sueldoCon = (parte) => {
    const copia = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
    semana(copia, parte === undefined ? {} : { parteDelSueldo: parte });
    const { ingresos, gastos } = copia.club.caja.semana;
    return { saco: gastos.sueldoDelDueño ?? 0, total: (gastos.sueldoDelDueño ?? 0) + suma(ingresos) - suma(gastos), copia };
  };
  const [igual, entero, mitad, nada] = [undefined, 1, 0.5, 0].map(sueldoCon);
  verificar(igual.saco === entero.saco && entero.saco > 0 && nada.saco === 0 && Math.abs(mitad.saco - entero.saco / 2) <= entero.saco * 0.15, `saca $ ${entero.saco} entero, $ ${mitad.saco} la mitad y nada con nada`);
  verificar(entero.total === nada.total && nada.copia.club.caja.saldo - entero.copia.club.caja.saldo === entero.saco, 'lo que no saca queda en la caja, peso por peso');
  verificar(nada.copia.club.sueldoGuardado === 0, 'y no se cuenta como guardado para la reserva');
  verificar(entero.copia.club.parteDelSueldo === undefined && desempaquetar(JSON.parse(JSON.stringify(empaquetar(mitad.copia)))).club.parteDelSueldo === 0.5, 'el guardado lo conserva');
  const r = semana(p, { parteDelSueldo: 0.3 });
  verificar(p.club.parteDelSueldo === undefined && JSON.stringify(r).includes('la mitad o nada'), 'otra parte no se acepta');
}

console.log('3. El nivel se acerca al de sus mejores');
{
  const p = duenio();
  const club = elClub(p);
  const otro = p.mundo.clubes.find((c) => !c.propio && !c.cerrado && c.diferenciaInicial < -5);
  const [suya, ajena] = [-24, otro.diferenciaInicial];
  club.diferenciaInicial = suya;
  const nivel = club.nivel;
  for (let i = 0; i < 10; i++) actualizarNivelDeLosClubes(p.mundo);
  verificar(Math.abs(club.diferenciaInicial - suya * (1 - CLUBES_VIVOS.seAchicaEnElPropio) ** 10) < 1e-9 && club.nivel > nivel, `en 10 años la diferencia pasa de ${suya} a ${club.diferenciaInicial.toFixed(1)} y el nivel, de ${nivel.toFixed(0)} a ${club.nivel.toFixed(0)}`);
  verificar(otro.diferenciaInicial === ajena, 'los demás clubes no cambian');
  club.diferenciaInicial = 6;
  actualizarNivelDeLosClubes(p.mundo);
  verificar(club.diferenciaInicial === 6, 'si está por encima de sus mejores, no la pierde');
}

console.log('4. El decisor');
{
  const p = duenio();
  llenar(p);
  p.club.caja.saldo = 1e5;
  const d = decisionesDelClub(p);
  verificar(d.mesas === 1 && d.aportar > 0, `con la caja corta y plata propia, suma una mesa y pone $ ${d.aportar}`);
  p.economia.saldo = 5e5;
  const pobre = decisionesDelClub(p);
  verificar(!pobre.mesas && !pobre.aportar && !pobre.retirar, 'sin plata propia espera, sin retirar');
  p.club.caja.saldo = gastosFijosDelClub(p) * 30;
  verificar(decisionesDelClub(p).mesas === 1 && !decisionesDelClub(p).aportar, 'con la caja llena la paga el club');
  elClub(p).mesas = 12;
  verificar(!decisionesDelClub(p).mesas, 'no pasa de 12');
}

console.log('5. La pantalla');
{
  const p = duenio();
  llenar(p);
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos;
  const v = ver();
  verificar(v.local.otraMesa.conviene && v.local.otraMesa.costo.valor === v.local.costoPorMesa.valor, `"${v.local.otraMesa.texto}"`);
  verificar(v.caja.sueldo.parte === 1 && v.caja.sueldo.opciones.length === 3 && v.caja.sueldo.opciones.every((o) => o.texto && o.hasta.texto), `el sueldo: ${v.caja.sueldo.opciones.map((o) => `${o.texto} (hasta ${o.hasta.texto})`).join(', ')}`);
  verificar(juego.enviar({ tipo: 'decidir', decision: { club: { parteDelSueldo: 0 } } }).ok, 'se elige con `decidir`');
  let { estado } = juego.enviar({ tipo: 'continuar' });
  let lleno = null;
  for (let i = 0; i < 60 && estado.estado === 'frenoPendiente'; i++) {
    if (estado.freno.tipo === 'clubLleno') lleno = estado.freno;
    ({ estado } = juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' }));
  }
  verificar(lleno && !/NaN|undefined/.test(lleno.texto), `el aviso: "${lleno?.titulo}. ${lleno?.texto}"`);
  verificar(ver().caja.sueldo.parte === 0 && ver().caja.sueldo.ultimo.valor === 0, 'y desde esa semana no saca nada');
}

const anios = argumento(1, 0);
if (anios) {
  console.log(`6. ${anios} años con el decisor`);
  const p = duenio();
  for (let s = 1; s <= anios * 52 && p.club; s++) {
    responderFrenosDelEntrenador(p, jugarSemanaEntrenador(p, decisionesDelEntrenador(p)).frenos);
    if (s % 52 === 0 && p.club) console.log(`   año ${s / 52}: ${elClub(p).mesas} mesas, ${socios(p)} de ${cupoDeSocios(elClub(p))} socios, nivel ${elClub(p).nivel.toFixed(0)}, puso ${(p.club.aportes / 1e6).toFixed(1)} y retiró ${(p.club.retiros / 1e6).toFixed(1)} millones`);
  }
  verificar(p.club && elClub(p).mesas > 3 && p.club.caja.saldo > 0, 'el club creció y no está en rojo');
}
console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
