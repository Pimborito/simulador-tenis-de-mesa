// Revisión del centro de alto rendimiento del club propio (v0.129.0; v0.130.0: su entrenador y la clínica abierta): engine/club/altoRendimiento.js, engine/club/entrenarEnAltoRendimiento.js y api/vistas/altoRendimiento.js.
// Uso: node pruebas/revisiones/alto-rendimiento.js [semilla] [años de la comparación, 2]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira qué pide, quién lo paga, los tres entrenadores, quién puede entrar, la clínica y su rotación, cómo entrenan, el techo, la caja en rojo, cerrar, vender el local y el
// club, el decisor, el guardado y los mensajes. Al final compara a los mismos alumnos con y sin centro: tiene que notarse sin cambiarlos de categoría (medido antes de
// programarlo: algo más de 1 punto de nivel el primer año y 2,7 a los cinco en un club de nivel 50; en uno flojo como el de esta prueba y con los que más prometen del mundo, hasta 5,7), y que a todos los demás del mundo no les cambie nada la semana en que se abre.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { alumnosDelEntrenador, recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { potencialReal } from '../../engine/entrenador/scouting.js';
import { fundarClub, costoDeFundar, precioDeVenta, salirDelClub } from '../../engine/club/fundar.js';
import { gastosFijosDelClub, reservaDelClub } from '../../engine/club/caja.js';
import { mesasQueSePuedenVender, venderMejora, ventaForzosa } from '../../engine/club/venta.js';
import { cambiarDeClub } from '../../engine/carrera/pases.js';
import {
  TIPOS_DE_ENTRENADOR, abrirElCentro as abrir, anotarEnLaClinica, cambiarEntrenador, centroDe, cerrarElCentro, costoDeAbrirElCentro, costoSemanalDelCentro, indemnizacionDelEntrenador, interesadosEnLaClinica,
  motivoDeNoAbrirElCentro, quienPagaElCentro, sacarDelCentro, sueldoDelEntrenador, sumarAlCentro,
} from '../../engine/club/altoRendimiento.js';
import { centroEnObra, terminarObras } from '../../engine/club/obras.js';
import { topeDelCentro } from '../../engine/club/entrenarEnAltoRendimiento.js';
import { sociosDelClub } from '../../engine/club/lugar.js';
import { chanceDeReclutar } from '../../engine/entrenador/scouting.js';
import { distanciaKm } from '../../data/geografia.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { SCOUTING } from '../../data/entrenador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const cerca = (a, b, margen = 0.02) => Math.abs(a / b - 1) < margen;
const semilla = argumento(0, 8);
const anios = argumento(1, 2);
// Abrirlo es una obra (v0.176.0): acá se mira el centro ya abierto.
const abrirElCentro = (p, tipo = 'elite') => {
  const r = abrir(p, tipo);
  if (r.ok) terminarObras(p.mundo.clubes.find((c) => c.id === p.club.clubId), { anio: p.mundo.anio, semana: p.mundo.semana });
  return r;
};
const millones = (n) => `${(n / 1e6).toFixed(1)} M`;

/** Un dueño con un club que cumple lo que pide el centro. */
function duenio() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 35 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  Object.assign(p.entrenador, { prestigio: 50, semanasEnElRol: 200 });
  p.entrenador.formacion.nivel = 2;
  p.economia.saldo = 2e8;
  const { zona } = p.usuario;
  fundarClub(p, { nombre: 'Prueba', zona, mesas: 6, aporte: Math.round(costoDeFundar(p, zona, 6)) + 8e6, prestamo: 0 });
  Object.assign(elClub(p), { mesas: 10, mejoras: ['vestuario', 'gimnasio'] });
  return p;
}
const elClub = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);
const alumnosDe = (p) => alumnosDelEntrenador(p.mundo, p.entrenador);
/** Deja a sus alumnos con la edad de entrar y llena el centro. */
function llenarElCentro(p) {
  alumnosDe(p).forEach((a, i) => { a.edad = 12 + i % 5; });
  for (const a of alumnosDe(p).slice(0, A.lugares)) sumarAlCentro(p, a.id);
  return centroDe(p).alumnos.map(({ id }) => p.mundo.jugadores.find((j) => j.id === id));
}
/** Una semana en la que el dueño no hace nada más; la caja queda con lo que se pida antes. */
const semana = (p, caja = 2e7) => { p.club.caja.saldo = caja; return jugarSemanaEntrenador(p, {}); };
const frenos = (r, tipo) => r.frenos.filter((f) => f.tipo === tipo);

console.log('1. Abrirlo');
{
  const p = duenio();
  const c = elClub(p);
  c.mesas = 7; verificar(/8 mesas/.test(abrirElCentro(p).motivo), 'pide 8 mesas'); c.mesas = 10;
  c.mejoras = ['vestuario']; verificar(/gimnasio/.test(abrirElCentro(p).motivo), 'pide el gimnasio'); c.mejoras = ['vestuario', 'gimnasio'];
  p.entrenador.prestigio = A.requisitos.prestigio - 1; verificar(/prestigio/.test(abrirElCentro(p).motivo), 'pide prestigio'); p.entrenador.prestigio = 50;
  p.economia.saldo = 1e7; verificar(/No alcanza/.test(abrirElCentro(p).motivo), 'y la plata'); p.economia.saldo = 2e8;
  p.club.caja.saldo = reservaDelClub(p) + 1e7;
  verificar(/es uno de/.test(abrir(p, 'cualquiera').motivo), 'pide elegir un entrenador');
  const { costo, caja, dueño } = quienPagaElCentro(p);
  const reserva = reservaDelClub(p);
  verificar(cerca(caja, 1e7) && caja + dueño >= costo && costo === costoDeAbrirElCentro(p.economia), `cuesta ${millones(costo)}: la caja pone ${millones(caja)} y el dueño ${millones(dueño)}`);
  const gastos = gastosFijosDelClub(p);
  const valia = precioDeVenta(p);
  verificar(abrirElCentro(p).ok && cerca(p.economia.saldo, 2e8 - dueño) && cerca(p.club.caja.saldo, reserva), 'se paga y la caja queda con su reserva');
  verificar(cerca(gastosFijosDelClub(p) - gastos, costoSemanalDelCentro(p.economia, 'elite')), `mantenerlo suma ${millones(costoSemanalDelCentro(p.economia, 'elite') * 52)} por año a los gastos del club`);
  verificar(precioDeVenta(p) > valia, 'y el club vale más');
  verificar(/ya tiene/.test(motivoDeNoAbrirElCentro(p)), 'hay uno solo');
  verificar(mesasQueSePuedenVender(elClub(p)) === 2 && /usa el gimnasio/.test(venderMejora(p, 'gimnasio').motivo), 'mientras está abierto no se venden ni las mesas ni el gimnasio que usa');
}

console.log('2. Los entrenadores');
{
  const p = duenio();
  verificar(!cambiarEntrenador(p, 'elite').ok, 'sin centro no hay a quién cambiar');
  abrirElCentro(p, 'enFormacion');
  const topes = TIPOS_DE_ENTRENADOR.map((tipo) => topeDelCentro({ entrenador: { tipo } }));
  const sueldos = TIPOS_DE_ENTRENADOR.map((tipo) => sueldoDelEntrenador(p.economia, tipo));
  verificar(topes[0] < topes[1] && topes[1] < topes[2] && topes[2] === A.techo.extra && sueldos[0] < sueldos[1] && sueldos[1] < sueldos[2], `el techo llega a ${topes.map((t) => (t * 100).toFixed(2)).join(', ')} % y cobran ${sueldos.map((n) => millones(n * 52)).join(', ')} por año`);
  const [uno] = llenarElCentro(p);
  uno.techoGanado = topes[0];
  semana(p);
  verificar(uno.techoGanado === topes[0] && centroDe(p).alumnos[0].completo, 'con el más flojo, un chico se queda en su tope');
  p.club.caja.saldo = 1000;
  verificar(/indemnización/.test(cambiarEntrenador(p, 'elite').motivo), 'cambiarlo pide la indemnización');
  p.club.caja.saldo = 2e7;
  const indemnizacion = indemnizacionDelEntrenador(p);
  const antes = centroDe(p).entrenador.nombre;
  verificar(cambiarEntrenador(p, 'elite').ok && cerca(2e7 - p.club.caja.saldo, indemnizacion) && centroDe(p).entrenador.nombre.length > 4 && !cambiarEntrenador(p, 'elite').ok, `se paga (${millones(indemnizacion)}) y llega otro: ${antes} por ${centroDe(p).entrenador.nombre}`);
  semana(p); semana(p);
  verificar(uno.techoGanado > topes[0] && !centroDe(p).alumnos[0].completo, 'y con uno mejor sigue subiendo desde ahí');
}

console.log('3. Los fijos');
{
  const p = duenio();
  verificar(/no tiene un centro/.test(sumarAlCentro(p, alumnosDe(p)[0].id).motivo), 'sin centro, nadie');
  abrirElCentro(p);
  const ajeno = p.mundo.jugadores.find((j) => j.esNpc && !j.retirado && j.clubId !== p.club.clubId && j.edad === 14);
  verificar(/de tu club/.test(sumarAlCentro(p, ajeno.id).motivo) && /de tu club/.test(sumarAlCentro(p, 'nadie').motivo), 'solo chicos del club');
  const [grande] = alumnosDe(p);
  grande.edad = 17; verificar(/12 a 16/.test(sumarAlCentro(p, grande.id).motivo), 'de 12 a 16 años');
  const deOtroProfe = p.mundo.jugadores.find((j) => j.esNpc && !j.retirado && !j.residencia && j.clubId !== p.club.clubId && j.edad === 13);
  cambiarDeClub(p.mundo, deOtroProfe, p.club.clubId);
  deOtroProfe.profeId = 'otro';
  verificar(sumarAlCentro(p, deOtroProfe.id).ok && deOtroProfe.profeId === 'otro', 'también los que no son alumnos del dueño, y siguen con su profe');
  sacarDelCentro(p, deOtroProfe.id);
  const adentro = llenarElCentro(p);
  verificar(adentro.length === A.lugares && /Ya entrena/.test(sumarAlCentro(p, adentro[0].id).motivo) && /lugares/.test(sumarAlCentro(p, deOtroProfe.id).motivo), `entran ${A.lugares} y no más`);
  verificar(sacarDelCentro(p, adentro[0].id).ok && centroDe(p).pasaron.at(-1).nombre === adentro[0].nombre && !sacarDelCentro(p, adentro[0].id).ok, 'se los puede sacar y quedan anotados');
  adentro[1].techoGanado = A.techo.extra;
  const [avisa] = frenos(semana(p), 'centroConLugares');
  verificar(avisa?.completaron.length === 1 && centroDe(p).alumnos.length === 5 && !frenos(semana(p), 'centroConLugares').length, 'del que ya aprovechó todo avisa una vez y no lo saca');
  sacarDelCentro(p, adentro[1].id);
  verificar(/todo lo que el centro/.test(sumarAlCentro(p, adentro[1].id).motivo), 'y no puede volver con el mismo entrenador');
  verificar(p.entrenador.informes[adentro[2].id]?.observaciones >= 2, 'verlos entrenar afina lo que se sabe de ellos');
  cambiarDeClub(p.mundo, adentro[2], ajeno.clubId);
  verificar(frenos(semana(p), 'centroConLugares')[0]?.seFueron[0].id === adentro[2].id && centroDe(p).alumnos.length === 3, 'el que se va del club deja el lugar');
}

console.log('4. La clínica abierta');
{
  const p = duenio();
  verificar(!interesadosEnLaClinica(p).length && !anotarEnLaClinica(p, 'nadie').ok, 'sin centro no hay clínica');
  abrirElCentro(p);
  const { zona } = elClub(p);
  const lista = interesadosEnLaClinica(p);
  verificar(lista.length > 0 && lista.length <= A.clinica.interesados && lista.every((j) => j.clubId !== p.club.clubId && j.edad >= 12 && j.edad <= 16 && distanciaKm(j.zona, zona) <= A.clinica.kmMaximos), `se ofrecen ${lista.length} de otros clubes, de esa edad y que viven cerca`);
  const mes = p.mundo.semana;
  p.mundo.semana = mes + A.clinica.semanasDeLaLista;
  verificar(lista.length < A.clinica.interesados || interesadosEnLaClinica(p).filter((j) => lista.includes(j)).length < A.clinica.interesados / 2, 'la lista cambia cada mes');
  p.mundo.semana = mes;
  verificar(/este mes/.test(anotarEnLaClinica(p, alumnosDe(p)[0].id).motivo), 'los del club no van a la clínica');
  for (const j of lista) anotarEnLaClinica(p, j.id);
  const { clinica } = centroDe(p);
  verificar(clinica.length === Math.min(A.clinica.anotados, lista.length), `se anotan hasta ${A.clinica.anotados}`);
  const chicos = clinica.map(({ id }) => p.mundo.jugadores.find((j) => j.id === id));
  chicos.forEach((j) => { j.edad = 13; });
  const antes = chicos.map((j) => ({ club: j.clubId, profe: j.profeId }));
  const vinieron = [];
  for (let s = 0; s < 12; s++) {
    semana(p);
    vinieron.push(...centroDe(p).vinieron);
    if (s === 0) verificar(vinieron.length === A.clinica.porSemana && chicos.every((j, i) => j.clubId === antes[i].club && j.profeId !== p.entrenador.profeId && (!antes[i].profe || j.profeId === antes[i].profe)), 'siguen en su club y con su profe');
  }
  const veces = chicos.map((j) => vinieron.filter((id) => id === j.id).length);
  verificar(vinieron.length <= 12 * A.clinica.porSemana && Math.max(...veces) <= 12 / A.clinica.cadaCuantasSemanas && Math.min(...veces) >= 1, `en 12 semanas vinieron ${veces.join(', ')} veces cada uno: rotan`);
  verificar(chicos.every((j, i) => cerca(j.techoGanado, veces[i] * A.techo.extra / A.techo.semanas, 0.35)), 'y ganan solo por las semanas que vinieron');
  const chance = () => chicos.map((j) => chanceDeReclutar(p.mundo, p.entrenador, j));
  elClub(p).nivel = 60;
  p.entrenador.prestigio = 60; // con un club muy flojo no quiere venir casi nadie
  const conocido = chance();
  const anotados = centroDe(p).clinica;
  centroDe(p).clinica = [];
  const comoCualquiera = chance();
  centroDe(p).clinica = anotados;
  verificar(conocido.every((c, i) => c > comoCualquiera[i] || c === SCOUTING.reclutar.maximo), `y es más fácil reclutarlos (${Math.round(comoCualquiera[0] * 100)} a ${Math.round(conocido[0] * 100)} %)`);
  chicos[0].edad = 17;
  verificar(frenos(semana(p), 'centroConLugares')[0]?.dejaronLaClinica[0].id === chicos[0].id && centroDe(p).pasaron.at(-1).clinica, 'el que se pasa de edad deja el lugar y avisa');
  cambiarDeClub(p.mundo, chicos[1], p.club.clubId);
  semana(p);
  verificar(!centroDe(p).clinica.some((a) => a.id === chicos[1].id), 'y el que pasa al club, también');
}

console.log('5. Cómo entrenan');
{
  const p = duenio();
  abrirElCentro(p);
  const adentro = llenarElCentro(p);
  const techos = adentro.map(potencialReal);
  semana(p);
  const hecho = (a) => p.ultimaSemana.alumnos.porAlumno?.[a.id] ?? p.ultimaSemana.alumnos[a.id];
  const sanos = adentro.filter((a) => hecho(a) && !a.estado.lesion && !hecho(a).omitidas.lesion && !a.estado.parate);
  verificar(sanos.length >= 3 && sanos.every((a) => hecho(a).porTipo.club >= 4 && hecho(a).porTipo.fisico === 1), `van al club casi todas las tardes y el sábado hacen físico (${sanos.map((a) => hecho(a).porTipo.club).join(', ')})`);
  for (const a of adentro) a.techoGanado = A.techo.extra - 1e-6;
  const antes = adentro.map(potencialReal);
  semana(p);
  verificar(techos.every((t, i) => antes[i] > t && cerca(antes[i] / t - 1, A.techo.extra / A.techo.semanas, 0.2)), 'el techo sube de a poco');
  semana(p);
  verificar(adentro.every((a) => a.techoGanado <= A.techo.extra) && Math.max(...adentro.flatMap((a) => Object.values(a.techos))) <= 100.001, 'hasta su máximo');
}

console.log('6. Sin plata, cerrarlo y salir del club');
{
  const p = duenio();
  abrirElCentro(p);
  const adentro = llenarElCentro(p);
  const ganado = () => adentro.map((a) => a.techoGanado ?? 0).reduce((a, b) => a + b, 0);
  semana(p);
  verificar(p.club.caja.semana.gastos.altoRendimiento > 0, 'lo paga la caja del club');
  verificar(frenos(semana(p, -2e6), 'centroSinPagar').length === 1 && !p.club.caja.semana.gastos.altoRendimiento, 'con la caja en rojo no se paga y avisa');
  const antes = ganado();
  semana(p, -2e6);
  verificar(ganado() === antes, 'y esa semana no entrenan ahí');
  semana(p); semana(p);
  verificar(centroDe(p).sinPagar === 0 && ganado() > antes, 'con plata otra vez, vuelve');
  const cierres = [];
  for (let i = 0; i < A.semanasSinPagarParaCerrar; i++) cierres.push(...frenos(semana(p, -2e6), 'centroCierra'));
  verificar(cierres.length === 1 && cierres[0].recupero > 0 && !centroDe(p), `a las ${A.semanasSinPagarParaCerrar} semanas cierra y recupera ${millones(cierres[0].recupero)}`);

  const q = duenio();
  abrirElCentro(q);
  const caja = q.club.caja.saldo;
  const { recupero } = cerrarElCentro(q);
  verificar(cerca(recupero, costoDeAbrirElCentro(q.economia) * A.recuperoAlCerrar) && cerca(q.club.caja.saldo - caja, recupero) && !centroDe(q) && !cerrarElCentro(q).ok, 'cerrarlo a mano recupera una parte');
  abrirElCentro(q);
  q.club.caja.saldo = -1e7;
  const vendido = ventaForzosa(q, { hasta: -5e6 });
  verificar(vendido.centro && !vendido.mesas && !vendido.mejoras.length && !centroDe(q), 'si el banco obliga a vender, primero va el centro');
  q.club.caja.saldo = 1e7;
  abrirElCentro(q);
  const club = elClub(q);
  verificar(salirDelClub(q, 'vender').ok && !club.altoRendimiento, 'al vender el club se va con él');
}

console.log('7. El guardado, el decisor y los mensajes');
{
  const p = duenio();
  abrirElCentro(p);
  llenarElCentro(p);
  for (const j of interesadosEnLaClinica(p)) anotarEnLaClinica(p, j.id);
  const q = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  for (const x of [p, q]) for (let i = 0; i < 3; i++) semana(x);
  verificar(JSON.stringify(q) === JSON.stringify(p), 'la partida guardada sigue igual que la original');

  const d = duenio();
  d.club.caja.saldo = 3e7;
  Object.assign(d.club.caja.semana, { ingresos: { cuotas: 3e6 } });
  alumnosDe(d).forEach((a, i) => { a.edad = 12 + i % 5; });
  decisionesDelEntrenador(d);
  const delDecisor = d.mundo.clubes.find((c) => c.id === d.club.clubId);
  verificar(!centroDe(d) && centroEnObra(delDecisor), 'el decisor empieza la obra y espera a que termine');
  terminarObras(delDecisor, { anio: d.mundo.anio, semana: d.mundo.semana });
  d.club.caja.saldo = 3e7;
  decisionesDelEntrenador(d);
  verificar(centroDe(d)?.alumnos.length === A.lugares && centroDe(d).clinica.length > 0 && centroDe(d).entrenador.tipo === 'elite', `el decisor lo abre si el club lo mantiene, con el mejor entrenador que puede pagar, y lo llena (${centroDe(d)?.alumnos.length} fijos y ${centroDe(d)?.clinica.length} de la clínica)`);
  const pobre = duenio();
  pobre.economia.saldo = 5e7;
  decisionesDelEntrenador(pobre);
  verificar(!centroDe(pobre), 'y no si no le sobra');

  const juego = crearJuego({ partida: duenio(), autoguardar: false });
  const partida = () => juego._partida();
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'altoRendimiento' }).datos;
  partida().club.caja.saldo = 2e7;
  const antes = ver();
  verificar(!antes.abierto && antes.abrir.puede && antes.abrir.requisitos.every((r) => r.cumple) && antes.abrir.costo.valor > 0 && antes.entrenadores.length === 3, `la pantalla: cuesta ${antes.abrir.costo.texto}, la caja pone ${antes.abrir.poneLaCaja.texto} y vos ${antes.abrir.ponesVos.texto}`);
  console.log(antes.entrenadores.map((x) => `      ${x.nombre}: hasta ${x.hastaCuanto} %, ${x.sueldoPorAnio.texto} por año (${x.costoTotalPorAnio.texto} con todo)`).join('\n'));
  alumnosDe(partida()).forEach((a, i) => { a.edad = 12 + i % 5; });
  verificar(!juego.enviar({ tipo: 'abrirAltoRendimiento' }).ok && juego.enviar({ tipo: 'abrirAltoRendimiento', entrenador: 'enFormacion' }).ok && !ver().abierto && ver().enObra.quedan === 12 && ver().abrir === null, 'se paga, queda en obra y la pantalla dice cuánto falta');
  terminarObras(partida().mundo.clubes.find((c) => c.id === partida().club.clubId), { anio: partida().mundo.anio, semana: partida().mundo.semana });
  verificar(ver().centro.fijos.candidatos.some((c) => c.puedeEntrar), 'abierto, muestra quién puede entrar');
  verificar(juego.enviar({ tipo: 'entrenadorDeAltoRendimiento', entrenador: 'elite' }).ok && ver().entrenadores.find((x) => x.esElDeHoy).tipo === 'elite' && ver().centro.entrenador.nombre, 'se cambia de entrenador');
  const { id } = ver().centro.fijos.candidatos[0];
  verificar(juego.enviar({ tipo: 'alumnoDeAltoRendimiento', id }).ok && ver().centro.fijos.lista[0].id === id && ver().centro.fijos.libres === A.lugares - 1, 'entra');
  verificar(juego.enviar({ tipo: 'ver', pantalla: 'plantel' }).datos.alumnos.find((a) => a.id === id).enAltoRendimiento, 'y se ve en el plantel');
  verificar(!juego.enviar({ tipo: 'alumnoDeAltoRendimiento', id }).ok && juego.enviar({ tipo: 'alumnoDeAltoRendimiento', id, entra: false }).ok && ver().centro.pasaron[0].id === id, 'sale y queda entre los que pasaron');
  juego.enviar({ tipo: 'alumnoDeAltoRendimiento', id });
  const { interesados } = ver().centro.clinica;
  verificar(interesados.length && interesados.every((x) => x.puedeAnotarse && x.club && x.km <= A.clinica.kmMaximos && (x.nivel === null) === (x.potencial === null)) && juego.enviar({ tipo: 'clinicaDeAltoRendimiento', id: interesados[0].id }).ok && ver().centro.clinica.lista[0].vieneEstaSemana, 'se anota a uno en la clínica y le toca esta semana');
  verificar(juego.enviar({ tipo: 'clinicaDeAltoRendimiento', id: interesados[0].id, entra: false }).ok && !ver().centro.clinica.lista.length && ver().centro.pasaron.length === 1, 'y se lo borra (sin haber venido no cuenta entre los que pasaron)');
  partida().mundo.jugadores.find((j) => j.id === id).techoGanado = A.techo.extra;
  partida().club.caja.saldo = -3e6;
  const textos = {};
  let e = juego.enviar({ tipo: 'continuar' });
  while (e.ok && e.estado.freno) { textos[e.estado.freno.tipo] = e.estado.freno.texto; e = juego.enviar({ tipo: 'responder', freno: e.estado.freno.id, clave: 'porDefecto' }); }
  verificar(/rojo/.test(textos.centroSinPagar) && /aprovechó/.test(textos.centroConLugares), `los avisos: "${textos.centroSinPagar}" / "${textos.centroConLugares}"`);
  verificar(ver().centro.sinPagar && ver().centro.cierraEnSemanas === A.semanasSinPagarParaCerrar - 1, 'y la pantalla dice en cuántas semanas cierra');
  verificar(juego.enviar({ tipo: 'cerrarAltoRendimiento' }).ok && !ver().abierto, 'se cierra');
}

console.log(`8. Los mismos alumnos ${anios} años con y sin centro`);
{
  const jugar = (conCentro) => {
    const p = duenio();
    if (conCentro) abrirElCentro(p);
    // Los mismos seis de otros clubes, de 13 a 15 años y con futuro, que pasan a ser alumnos suyos.
    const ids = p.mundo.jugadores.filter((j) => j.esNpc && !j.retirado && !j.residencia && j.edad >= 13 && j.edad <= 15 && j.clubId !== p.club.clubId)
      .sort((a, b) => potencialReal(b) - potencialReal(a)).slice(0, A.lugares).map((j) => { cambiarDeClub(p.mundo, j, p.club.clubId); recibirAlumno(j, p.entrenador, p.azar); return j.id; });
    if (conCentro) for (const id of ids) sumarAlCentro(p, id);
    const ellos = ids.map((id) => p.mundo.jugadores.find((j) => j.id === id));
    const inicio = ellos.map(nivelGeneral);
    let cansancio = 0;
    let lesionados = 0;
    const porAnio = [];
    for (let s = 1; s <= 52 * anios; s++) {
      semana(p); // sin el decisor, que en un club chico cerraría el centro
      cansancio += ellos.reduce((t, a) => t + a.estado.cansancio, 0) / ellos.length;
      lesionados += ellos.filter((a) => a.estado.lesion).length / ellos.length;
      if (s % 52 === 0) porAnio.push(ellos.reduce((t, a, i) => t + nivelGeneral(a) - inicio[i], 0) / ellos.length);
    }
    return { porAnio, cansancio: cansancio / (52 * anios), lesionados: lesionados / (52 * anios) };
  };
  const [con, sin] = [jugar(true), jugar(false)];
  const escrito = (x) => `+${x.porAnio.map((n) => n.toFixed(2)).join(', +')} de nivel por año cumplido, cansancio ${x.cansancio.toFixed(0)}, ${(x.lesionados * 100).toFixed(1)} % del tiempo lesionados`;
  console.log(`   con centro: ${escrito(con)}\n   sin centro: ${escrito(sin)}`);
  const diferencia = con.porAnio.at(-1) - sin.porAnio.at(-1);
  verificar(diferencia > 0.3 && diferencia < 7, `con el centro terminan ${diferencia.toFixed(2)} puntos más arriba`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
