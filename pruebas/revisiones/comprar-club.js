// Revisión de comprar un club (v0.105.0): el precio (el local por su estado más lo que deja con la cuota y los auspicios de ese club, v0.108.0), las academias nuevas en venta, las cuotas al dueño anterior, los atrasos,
// perder el club por no pagar, venderlo debiendo, la pantalla y el guardado; y clubes de cada tamaño varios años con el decisor.
// Uso: node pruebas/revisiones/comprar-club.js [años] [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { abrirAcademiaDelMundo } from '../../engine/vidaDeClubes.js';
import { clubesEnVenta, condicionAlComprar, condicionesDelVendedor, detalleDelValor, gananciaDelClub, valorDelClub } from '../../engine/club/valor.js';
import { comprarClub, precioDeVenta, salirDelClub } from '../../engine/club/fundar.js';
import { deudaConElVendedor, loQueFaltaParaPonerseAlDia, pagarAlVendedor } from '../../engine/club/pagoAlVendedor.js';
import { cuotaDelClubSolo } from '../../engine/club/cuota.js';
import { gastosFijosDe } from '../../engine/club/caja.js';
import { sociosDelClub } from '../../engine/club/socios.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { CAJA, PAGO_AL_VENDEDOR } from '../../data/club.js';
import { pesos } from '../../engine/economia/cuenta.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const anios = argumento(0, 3);
const semilla = argumento(1, 7);
const cerca = (a, b, margen = 2) => Math.abs(a - b) <= margen;

/** Un principal con el tiempo, el curso y la plata que se le ponga. */
function entrenador(saldo) {
  const p = crearPartida({ semilla, arranque: 'deGrande', familia: 'media', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 200, prestigio: 60 });
  p.entrenador.formacion.nivel = 3;
  p.economia.saldo = saldo;
  return p;
}
const deTrabajo = (p, c) => gastosFijosDe(p.economia, { mesas: c.mesas, zona: c.zona, profes: c.profes.slice(1) }) * CAJA.reservaDeSemanas;
const elDeMesas = (p, mesas) => clubesEnVenta(p.mundo).filter((c) => c.mesas === mesas)[0];
/** Lo compra con lo máximo en cuotas y deja la caja con unas semanas de gastos. */
function comprar(p, c, enLaCaja = deTrabajo(p, c)) {
  const { maximo, alContado } = condicionesDelVendedor(p, c);
  return comprarClub(p, { clubId: c.id, aporte: Math.ceil(alContado + enLaCaja), alVendedor: maximo });
}

console.log('1. El precio');
{
  const p = entrenador(1e7);
  const todos = clubesEnVenta(p.mundo).map((c) => ({ c, ...detalleDelValor(p, c), deja: gananciaDelClub(p, c), ...condicionesDelVendedor(p, c) })).sort((a, b) => a.total - b.total);
  for (const x of todos) console.log(`      ${x.c.nombre} (${x.c.mesas} mesas al ${Math.round(condicionAlComprar(x.c) * 100)} %): ${pesos(x.total)}, al contado ${pesos(x.alContado)}, deja ${pesos(x.deja)} por semana y la cuota es ${pesos(x.primeraCuota)}`);
  verificar(todos[0].alContado + deTrabajo(p, todos[0].c) < 6e6 && todos.at(-1).alContado > todos[0].alContado * 2, 'el más chico se compra con pocos ahorros y el mejor pide bastante más');
  verificar(todos.every((x) => x.primeraCuota <= Math.max(0, x.deja) * PAGO_AL_VENDEDOR.parteDeLaGanancia + 1), 'la cuota nunca se lleva más que su parte de lo que deja');
  {
    const { prestigio } = p.entrenador;
    const conNombre = todos.map((x) => x.total);
    p.entrenador.prestigio = 0;
    verificar(todos.every((x, i) => valorDelClub(p, x.c) === conNombre[i]), 'el precio es del club: no cambia con el nombre del que compra');
    p.entrenador.prestigio = prestigio;
    const x = todos[2].c;
    const { nivel } = x;
    x.nivel = nivel + 20;
    verificar(cuotaDelClubSolo(x) > 1 && valorDelClub(p, x) > todos[2].total, 'uno de más nivel cobra más cuota y vale más');
    x.nivel = nivel;
  }
  const c = todos[2].c;
  const antes = valorDelClub(p, c);
  for (const j of sociosDelClub(p.mundo, c.id).slice(0, 10)) j.clubId = 'river';
  verificar(valorDelClub(p, c) < antes, 'con menos socios vale menos');
  for (const j of sociosDelClub(p.mundo, c.id)) j.clubId = 'river';
  verificar(gananciaDelClub(p, c) < 0 && condicionesDelVendedor(p, c).maximo === 0 && cerca(valorDelClub(p, c), detalleDelValor(p, c).local), 'uno que pierde plata vale lo que su local y se vende solo al contado');
  const nueva = abrirAcademiaDelMundo(p.mundo, p.azar);
  verificar(clubesEnVenta(p.mundo).includes(nueva), 'una academia que nace en la partida también se vende');
  verificar(!clubesEnVenta(p.mundo).some((x) => x.id === 'river'), 'un institucional, no');
}

console.log('2. Comprar en cuotas');
{
  const p = entrenador(2e7);
  const c = elDeMesas(p, 5);
  const { maximo, alContado } = condicionesDelVendedor(p, c);
  verificar(!comprarClub(p, { clubId: c.id, aporte: 1e7, alVendedor: maximo + 1 }).ok, 'más de lo que acepta en cuotas, no');
  verificar(!comprarClub(p, { clubId: c.id, aporte: alContado - 1e5, alVendedor: maximo }).ok, 'con menos al contado, tampoco');
  const estado = condicionAlComprar(c);
  const r = comprar(p, c, 1e6);
  const deuda = deudaConElVendedor(p.club.caja);
  verificar(r.ok && cerca(p.club.caja.saldo, 1e6) && cerca(deuda.restante, maximo) && p.club.cuotaFactor === cuotaDelClubSolo(c) && c.condicion.mesas === estado, `compra ${c.nombre}: queda debiendo ${pesos(deuda.restante)}, con $ 1.000.000 en la caja y las mesas como estaban`);
  jugarSemanaEntrenador(p, {});
  verificar(deuda.restante < maximo && deuda.atrasadas === 0 && p.club.caja.semana.gastos.cuotaAlVendedor > 0, 'cada semana baja la deuda');
  const copia = desempaquetar(empaquetar(p));
  jugarSemanaEntrenador(p, {}); jugarSemanaEntrenador(copia, {});
  verificar(JSON.stringify(copia.club) === JSON.stringify(p.club), 'guardada y cargada sigue igual');
  const saldo = p.economia.saldo;
  const cobro = precioDeVenta(p);
  const queda = cobro + p.club.caja.saldo - deuda.restante;
  salirDelClub(p, 'vender');
  verificar(cerca(p.economia.saldo - saldo, queda), 'al venderlo se le descuenta lo que debe');
  verificar(cobro < valorDelClub(p, c), 'comprar y vender enseguida pierde plata');
}

console.log('3. No pagar');
{
  const p = entrenador(2e7);
  const c = elDeMesas(p, 5);
  comprar(p, c, 1e6);
  p.economia.saldo = 5e6;
  const caja = p.club.caja;
  const vistos = [];
  let semanas = 0;
  while (p.club && semanas < 20) {
    caja.saldo = 0;
    for (const j of sociosDelClub(p.mundo, c.id).slice(0, 40)) j.clubId = 'river';
    vistos.push(...jugarSemanaEntrenador(p, {}).frenos.filter((f) => f.tipo.startsWith('vendedor')));
    semanas += 1;
  }
  const { seAvisaCon, seLoQuedaCon } = PAGO_AL_VENDEDOR;
  verificar(JSON.stringify(vistos.filter((f) => f.tipo === 'vendedorReclama').map((f) => f.atrasadas)) === JSON.stringify(seAvisaCon) && semanas === seLoQuedaCon, `sin plata en la caja reclama con ${seAvisaCon.join(', ')} atrasadas y a las ${semanas} semanas se lo queda`);
  verificar(vistos.at(-1).tipo === 'vendedorSeQuedaConElClub' && !c.propio && !c.cerrado && c.profes.length > 0 && !c.profes.some((x) => x.usuario) && p.entrenador.rol === null && p.ofertasPendientes.entrenador.length > 0, 'el club sigue sin él, y le llegan propuestas de otros');
  verificar(!p.economia.prestamos.some((x) => x.origen === 'vendedor'), 'ya no le debe nada');
  jugarSemanaEntrenador(p, {});
  verificar(p.etapa === 'entrenador', 'y sigue la vida');
}
{
  const p = entrenador(2e7);
  comprar(p, elDeMesas(p, 5), 1e6);
  const { caja } = p.club;
  caja.saldo = 0;
  pagarAlVendedor(caja); pagarAlVendedor(caja);
  const falta = loQueFaltaParaPonerseAlDia(caja);
  caja.saldo = falta * 2;
  pagarAlVendedor(caja);
  verificar(falta > 0 && deudaConElVendedor(caja).atrasadas === 0, `con ${pesos(falta)} se pone al día`);
}

console.log('4. La API');
{
  const p = entrenador(2e7);
  const juego = crearJuego({ partida: p });
  const v = juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos;
  const x = v.enVenta.find((e) => e.enCuotas.maximo.valor > 0);
  verificar(cerca(x.precio.valor, x.precioDelLocal.valor + x.precioDeLaGanancia.valor) && cerca(x.precio.valor, x.enCuotas.maximo.valor + x.enCuotas.alContado.valor), `cada academia dice de qué sale su precio y las cuotas: ${JSON.stringify(x)}`);
  const r = juego.enviar({ tipo: 'accion', id: 'comprarClub', parametros: { clubId: x.id, aporte: x.enCuotas.alContado.valor + 1e6, alVendedor: x.enCuotas.maximo.valor } });
  const con = juego.enviar({ tipo: 'ver', pantalla: 'club' }).datos;
  verificar(r.ok && con.caja.prestamos[0].origen === 'vendedor' && con.caja.prestamos[0].atrasadas === 0 && con.caja.prestamos[0].faltan === PAGO_AL_VENDEDOR.cuotas, `con los números de la pantalla se compra: ${JSON.stringify(con.caja.prestamos)}`);
}

console.log(`5. ${anios} años con el decisor`);
for (const mesas of [4, 5, 6, 8, 9, 11]) {
  const p = entrenador(1.2e7);
  const c = elDeMesas(p, mesas);
  if (!c) continue;
  const alContado = condicionesDelVendedor(p, c).alContado;
  const deja = gananciaDelClub(p, c);
  const r = comprar(p, c);
  if (!r.ok) { console.log(`      ${mesas} mesas: con 12 millones no llega (${pesos(alContado + deTrabajo(p, c))})`); continue; }
  const saldo0 = p.economia.saldo;
  const frenos = {};
  const porAnio = [];
  for (let s = 0; s < anios * 52 && p.club; s++) {
    const x = jugarSemanaEntrenador(p, decisionesDelEntrenador(p));
    for (const f of x.frenos) if (/^club(NoCubre|En)|^vendedor/.test(f.tipo)) frenos[f.tipo] = (frenos[f.tipo] ?? 0) + 1;
    responderFrenosDelEntrenador(p, x.frenos);
    if (s % 52 === 51 && p.club) porAnio.push(`${sociosDelClub(p.mundo, c.id).length}s caja ${(p.club.caja.saldo / p.economia.indice / 1e6).toFixed(1)} dueño ${(p.economia.saldo / p.economia.indice / 1e6).toFixed(1)}`);
  }
  verificar(Boolean(p.club), `${mesas} mesas (${c.nombre}): puso ${pesos(alContado)} y dejaba ${pesos(deja)} por semana; quedó con ${pesos(saldo0)}; ${porAnio.join(' | ')}; avisos ${JSON.stringify(frenos)}`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
