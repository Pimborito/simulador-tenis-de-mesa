// Revisión de lo que sostiene al club propio (v0.103.0): la cuota que aceptan los socios (engine/club/cuota.js), cómo se reparten los de un club que cierra y cuántos
// llegan solos (engine/club/socios.js), si lo que entra paga a la gente y los préstamos, y la reserva que junta (cuentaDelClub y loQueFaltaJuntar de engine/club/caja.js).
// Uso: node pruebas/revisiones/club-sosten.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { fundarClub, costoDeFundar, salirDelClub } from '../../engine/club/fundar.js';
import { cerrarClubDelMundo } from '../../engine/vidaDeClubes.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/lugar.js';
import { repartirSocios, prepararEntrada, moverSocios } from '../../engine/club/socios.js';
import { cuotaQueAceptan, chanceDeIrsePorLaCuota, comoEsLaCuota } from '../../engine/club/cuota.js';
import { cuentaDelClub, loQueFaltaJuntar, retirable, reservaDelClub, gastosFijosDelClub } from '../../engine/club/caja.js';
import { contratarProfe, despedirProfe } from '../../engine/club/personal.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { cambiarDeClub } from '../../engine/carrera/pases.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { CAJA, INGRESOS, SOSTEN } from '../../data/club.js';
import { distanciaKm } from '../../data/geografia.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 8);
function duenio(mesas = 3) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  Object.assign(p.entrenador, { prestigio: 20, semanasEnElRol: 200 });
  p.entrenador.formacion.nivel = 1;
  p.economia.saldo = 3e7;
  const { zona } = p.usuario;
  fundarClub(p, { nombre: 'Prueba', zona, mesas, aporte: Math.round(costoDeFundar(p, zona, mesas)) + 5e6, prestamo: 0 });
  return p;
}
const elClub = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);
const socios = (p, c) => sociosDelClub(p.mundo, c.id).length;
/** Trae socios de otros clubes (o manda afuera a los que sobran) hasta tener `cuantos`. */
function conSocios(p, cuantos) {
  const c = elClub(p);
  while (socios(p, c) < cuantos) cambiarDeClub(p.mundo, p.mundo.jugadores.find((j) => j.esNpc && !j.retirado && !j.residencia && j.clubId !== c.id), c.id);
  repartirSocios(p.mundo, c, sociosDelClub(p.mundo, c.id).filter((j) => j.esNpc).slice(cuantos));
}

console.log('1. Los socios de un club que cierra');
{
  const p = duenio();
  const { mundo } = p;
  const grande = mundo.clubes.filter((c) => !c.cerrado && !c.propio).sort((a, b) => socios(p, b) - socios(p, a))[0];
  const antes = new Map(mundo.clubes.map((c) => [c.id, socios(p, c)]));
  const suyos = sociosDelClub(mundo, grande.id);
  cerrarClubDelMundo(mundo, grande);
  const seLlenaron = mundo.clubes.filter((c) => !c.cerrado && socios(p, c) > antes.get(c.id));
  const alguienConLugar = mundo.clubes.some((c) => !c.cerrado && socios(p, c) < cupoDeSocios(c));
  verificar(suyos.every((j) => j.clubId !== grande.id) && seLlenaron.every((c) => socios(p, c) <= cupoDeSocios(c) || !alguienConLugar), `los ${suyos.length} del club más grande van a ${seLlenaron.length} clubes sin pasarse de los lugares`);
  const club = elClub(p);
  conSocios(p, cupoDeSocios(club) + 5);
  const otro = mundo.clubes.filter((c) => !c.cerrado && !c.propio && socios(p, c)).sort((a, b) => distanciaKm(club.zona, a.zona) - distanciaKm(club.zona, b.zona))[0];
  const llenos = socios(p, club);
  cerrarClubDelMundo(mundo, otro);
  verificar(socios(p, club) === llenos || !mundo.clubes.some((c) => !c.cerrado && socios(p, c) < cupoDeSocios(c)), 'con el club propio lleno, cierra el de al lado y no le cae nadie');
}

console.log('2. La cuota');
{
  const p = duenio();
  const club = elClub(p);
  const acepta = cuotaQueAceptan(p);
  p.club.cuotaFactor = Math.round(acepta * 10) / 10;
  verificar(acepta > 0.85 && acepta < 1.2 && comoEsLaCuota(p) === 'justa' && chanceDeIrsePorLaCuota(p, acepta) === 0, `en un club nuevo aceptan ${acepta.toFixed(2)} veces la estándar, y con esa no se va nadie`);
  verificar(chanceDeIrsePorLaCuota(p, 1.8) > 0.2 && chanceDeIrsePorLaCuota(p, 1.8) < 0.41, `con la máxima se va el ${Math.round(chanceDeIrsePorLaCuota(p, 1.8) * 100)} % en cada libro de pases`);
  const [nivel, prestigio] = [club.nivel, p.entrenador.prestigio];
  Object.assign(club, { nivel: 65 });
  p.entrenador.prestigio = 90;
  verificar(cuotaQueAceptan(p) > 1.4, `un club bueno de un dueño conocido puede cobrar ${cuotaQueAceptan(p).toFixed(2)}`);
  Object.assign(club, { nivel });
  p.entrenador.prestigio = prestigio;
  conSocios(p, 12);
  p.club.cuotaFactor = INGRESOS.cuotaMaxima;
  prepararEntrada(p);
  const cara = club.entrada;
  p.club.cuotaFactor = 1;
  prepararEntrada(p);
  const normal = club.entrada;
  conSocios(p, cupoDeSocios(club));
  prepararEntrada(p);
  verificar(cara < 0.5 && normal > 0.85 && club.entrada === 0, 'los que llegan solos: menos con la cuota cara y nadie con el club lleno');
  p.club.cuotaFactor = INGRESOS.cuotaMaxima;
  let seFueron = 0;
  for (let i = 0; i < 6; i++) { conSocios(p, 18); seFueron += moverSocios(p).seFueron.length; }
  verificar(seFueron > 12, `y los socios se van de verdad (${seFueron} de 108 en seis libros)`);
}

console.log('3. Si el club se sostiene');
{
  const p = duenio();
  const club = elClub(p);
  conSocios(p, 18);
  jugarSemanaEntrenador(p, {});
  verificar(cuentaDelClub(p).alcanza, `con 18 socios y sin profes contratados cubre lo que gasta (sobran $ ${Math.round(cuentaDelClub(p).sobra)})`);
  contratarProfe(p, { nivel: 40 });
  contratarProfe(p, { nivel: 40 });
  conSocios(p, 14);
  p.club.caja.saldo = 6e5;
  const avisos = [];
  for (let i = 0; i < SOSTEN.semanasSinCubrirParaAvisar + 2; i++) avisos.push(...jugarSemanaEntrenador(p, {}).frenos.filter((f) => f.tipo === 'clubNoCubre'));
  verificar(avisos.length === 1 && avisos[0].profesSinPagar.length >= 1 && avisos[0].faltan > 0, `con dos profes y menos socios avisa una vez (faltan $ ${avisos[0]?.faltan} por semana)`);
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(cargada.club.semanasSinCubrir === p.club.semanasSinCubrir, 'el guardado lo conserva');
  let despedidos = 0;
  for (let i = 0; i < 4; i++) for (const id of decisionesDelClub(p).despedir ?? []) if (despedirProfe(p, id).ok) despedidos += 1;
  verificar(despedidos >= 1 && club.profes.some((x) => x.usuario), `el decisor despide a ${despedidos}`);
  p.club.caja.prestamos.push({ origen: 'banco', principal: 1e7, restante: 1e7, cuotaDeCapital: 1e7 / 104, tasaAnual: 0.3 });
  p.club.caja.saldo = 1e7;
  verificar(reservaDelClub(p) > gastosFijosDelClub(p) * 8 + 1e6 && retirable(p) === Math.floor(1e7 - reservaDelClub(p)) && !cuentaDelClub(p).alcanza, 'la reserva cuenta las cuotas del préstamo');
  verificar(!decisionesDelClub(p).retirar, 'y el decisor no saca la plata con la que se va a pagar');
}

console.log('4. La reserva y el local gastado');
{
  const p = duenio();
  const club = elClub(p);
  conSocios(p, 16);
  p.club.caja.saldo = 1000;
  jugarSemanaEntrenador(p, {});
  const { ingresos, gastos } = p.club.caja.semana;
  const ganancia = Object.values(ingresos).reduce((a, b) => a + b, 0) - Object.values(gastos).reduce((a, b) => a + b, 0) + gastos.sueldoDelDueño;
  verificar(p.club.sueldoGuardado > 0 && Math.abs(gastos.sueldoDelDueño / ganancia - (1 - CAJA.parteQueSeGuarda)) < 0.01, `sin reserva, el club se guarda una parte: de $ ${ganancia} le paga $ ${gastos.sueldoDelDueño}`);
  p.club.caja.saldo = reservaDelClub(p) * 1.2;
  jugarSemanaEntrenador(p, {});
  verificar(loQueFaltaJuntar(p) === 0 && p.club.sueldoGuardado === 0, 'con la reserva completa cobra todo');
  club.condicion.mesas = 0.4;
  p.club.caja.saldo = reservaDelClub(p);
  verificar(loQueFaltaJuntar(p) > 1e5, 'con las mesas gastadas también junta para renovarlas');
  p.club.caja.saldo = 1000;
  const d = decisionesDelClub(p);
  jugarSemanaEntrenador(p, { club: d });
  verificar(d.aportar > 0 && d.renovarMesas && club.condicion.mesas > 0.95 && p.club.caja.saldo > 0, `si la caja no llega y al dueño le sobra, el decisor pone $ ${d.aportar} y las renueva`);
  club.condicion.mesas = 0.4;
  p.club.caja.saldo = 1000;
  p.economia.saldo = 1000;
  verificar(!decisionesDelClub(p).aportar, 'sin plata propia no');
}

console.log('5. La pantalla');
{
  const p = duenio();
  conSocios(p, 14);
  contratarProfe(p, { nivel: 40 });
  const juego = crearJuego({ partida: p, autoguardar: false });
  const v = juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos;
  verificar(v.cuota.opciones.length === 13 && v.cuota.aceptan.porSocio.texto && v.cuota.texto && v.cuota.opciones.at(-1).seIrianPorAnio > v.cuota.opciones[0].seIrianPorAnio, `la cuota: aceptan ${v.cuota.aceptan.porSocio.texto}, "${v.cuota.texto}"; con la máxima se irían ${v.cuota.opciones.at(-1).seIrianPorAnio} de 14 por año`);
  const profe = v.personal.profes.find((x) => !x.esVos);
  verificar(profe.sePaga === false && v.personal.cuenta.alcanza === false && v.personal.cuenta.semanasQueAguanta >= 0, `el profe no se paga: entran ${v.personal.cuenta.entraPorSemana.texto} y salen ${v.personal.cuenta.gastosPorSemana.texto}`);
  verificar(v.caja.reserva.texto && v.caja.reserva.completa === (v.caja.reserva.falta.valor === 0), `la reserva: "${v.caja.reserva.texto}"`);
  const id = p.club.clubId;
  salirDelClub(p, 'vender');
  verificar(p.mundo.clubes.find((c) => c.id === id).entrada === undefined, 'al venderlo vuelve a ser un club como los demás');
}

console.log('Los profes en la pantalla');
{
  const p = duenio(6);
  contratarProfe(p, { nivel: 60 });
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'responderTodos' });
  const { personal, caja } = juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos;
  const vos = personal.profes.find((x) => x.esVos), otro = personal.profes.find((x) => !x.esVos);
  verificar(vos.aspecto === null && vos.costoDeDespido === null, 'el dueño no trae aspecto ni costo de despido');
  verificar(otro.aspecto && ['f', 'm'].includes(otro.sexo) && otro.edad >= 28, `el profe se puede dibujar (${otro.sexo}, ${otro.edad} años)`);
  const antes = p.club.caja.saldo;
  const r = despedirProfe(p, otro.id);
  verificar(r.ok && r.indemnizacion === otro.costoDeDespido.valor && antes - p.club.caja.saldo === r.indemnizacion, `despedirlo cuesta lo anunciado: ${otro.costoDeDespido.texto}`);
  const lista = personal.paraContratar;
  verificar(lista.length === 16 && lista.every((x, i) => !i || x.sueldoAproximado.valor > lista[i - 1].sueldoAproximado.valor), `los niveles que se piden: de ${lista[0].sueldoAproximado.texto} a ${lista.at(-1).sueldoAproximado.texto}`);
  verificar(caja.saldo.valor > 0, 'con la caja a la vista');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
