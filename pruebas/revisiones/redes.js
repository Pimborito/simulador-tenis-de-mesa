// Revisión de las redes sociales y los sponsors (v0.41): los datos, publicar y el alcance, el community manager, los momentos
// virales, los contratos de la persona (ofertas, cobro con inflación, ciclos de publicaciones, multas, rescisión, vencimiento
// y renovación), la marca global que llega con los contratos completos, el club propio (visibilidad, community manager, auspicios en su caja, atractivo), los eventos nuevos, los
// decisores automáticos, lo que muestra la pantalla (cómo viene cada contrato y los seguidores de cada semana), el renacer y que se guarda, se carga y se migra del formato 10 al 11.
// Uso: node pruebas/revisiones/redes.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { planDelProfe } from '../../engine/carrera/planDelProfe.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { renacer } from '../../engine/carrera/renacer.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { ajustarPlantilla } from '../../engine/carrera/vida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { fundarClub, costoDeFundar } from '../../engine/club/fundar.js';
import { maximoDePrestamoDelClub, gastosFijosDelClub } from '../../engine/club/caja.js';
import { sociosDelClub } from '../../engine/club/lugar.js';
import { atractivoDelClub } from '../../engine/club/socios.js';
import { aplicarDecisionesDelClub } from '../../engine/club/decisiones.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { acercarSeguidores } from '../../engine/reputacion.js';
import { precio } from '../../engine/economia/cuenta.js';
import { aplicarEfectos, cumpleLasCondiciones } from '../../engine/eventos.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import {
  cerrarSemanaDeRedes, aceptarSponsor, contratarCommunityManager, famaDeLaPersona, publicacionesEfectivas, maximoDeSponsors, resumenDeRedes, rechazarSponsors, rescindirSponsor,
} from '../../engine/redes/redes.js';
import { factorPorSeguidores, quienesLoBuscan } from '../../engine/redes/sponsors.js';
import {
  cerrarSemanaDeRedesDelClub, famaDelClub, anotarPublicacionesDelClub, ponerCommunityManagerDelClub, aceptarAuspicio, maximoDeAuspicios,
} from '../../engine/redes/club.js';
import { publicacionesDeLaSemana, responderSponsors } from '../../engine/redes/decisor.js';
import { REDES, SPONSORS, REDES_DEL_CLUB } from '../../data/redes.js';
import { GASTOS } from '../../data/club.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { aplicarRespuesta, describirFreno } from '../../api/frenos.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

/** Un jugador adulto con la fama de redes pedida (la fija en lo internacional, que pesa 1). */
function conFama(fama, { edad = 22, saldo = 5e6 } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad, estilo: 'atacante', familia: 'media' });
  p.usuario.reputacion.valores.internacional = fama;
  p.economia.saldo = saldo;
  return p;
}
/** Pasa una semana del calendario y cierra la de redes (como la economía; en la etapa de jugador el mundo mueve los seguidores). */
function semana(p, publicadas = 0, titulos = []) {
  p.mundo.semana += 1;
  if (p.mundo.semana > 52) { p.mundo.semana = 1; p.mundo.anio += 1; }
  const frenos = cerrarSemanaDeRedes(p, { publicadas, titulos });
  if (p.etapa === 'jugador') acercarSeguidores(p.usuario);
  return frenos;
}
/** Juega semanas hasta que llegue una oferta de sponsor. @returns {number} cuántas tardó (o -1) */
function hastaUnaOferta(p, publicadas = 2, tope = 800) {
  for (let i = 1; i <= tope; i++) { semana(p, publicadas); if (p.redes.ofertas.length) return i; }
  return -1;
}

console.log('1. Los datos');
const escalones = Object.values(SPONSORS.escalones);
verificar(escalones.every((e, i) => i === 0 || (e.fama > escalones[i - 1].fama && e.pagoSemanal > escalones[i - 1].pagoSemanal && e.semanas >= escalones[i - 1].semanas && e.publicaciones >= escalones[i - 1].publicaciones)), 'los escalones suben de fama, pago, duración y exigencia');
const marcas = escalones.flatMap((e) => e.marcas);
verificar(new Set(marcas).size === marcas.length && escalones.every((e) => e.marcas.length >= 5), 'las marcas de la persona no se repiten y hay de sobra en cada escalón');
verificar(SPONSORS.contratosPorFama[0][0] === escalones[0].fama && SPONSORS.contratosPorFama.every(([f], i, l) => i === 0 || f > l[i - 1][0]), 'el primer contrato se abre con la fama del primer escalón');
verificar(Object.values(REDES_DEL_CLUB.escalones).every((e) => e.marcas.length >= 5) && REDES_DEL_CLUB.contratosPorFama[0][0] === REDES_DEL_CLUB.escalones.comercio.fama, 'el club también tiene marcas de sobra y su primer auspicio sale con la fama del primer escalón');
verificar(factorPorSeguidores(300, 300) === 1 && factorPorSeguidores(0, 300) === SPONSORS.pagoPorSeguidores.minimo && factorPorSeguidores(1e12, 300) === SPONSORS.pagoPorSeguidores.maximo, 'el pago por seguidores tiene piso y techo');
verificar(!EVENTOS.lista.some((e) => e.id === 'sponsorDelBarrio'), 'el auspicio suelto de la v0.32 ya no está: lo reemplazan los contratos');

console.log('2. Publicar y el alcance');
const pub = conFama(0);
verificar(pub.redes.contratos.length === 0 && pub.usuario.alcance === 1, 'una partida nueva empieza sin sponsors y con alcance 1');
const chico = crearPartida({ semilla, arranque: 'deChico', familia: 'media' });
const sinRedes = ajustarPlantilla(chico, { sabado: { manana: { tipo: 'libre' }, tarde: { tipo: 'libre' }, noche: { tipo: 'publicar' } } }, new Set());
verificar(chico.usuario.edad < REDES.edadMinima && sinRedes.plantilla.sabado.noche.tipo === 'libre', 'antes de los 13 años la franja de publicar queda libre');
verificar(semana(chico, 3).length === 0 && chico.usuario.alcance === 1, 'un chico no tiene redes ni alcance');
const a = conFama(0), b = conFama(0), c4 = conFama(0);
for (let i = 0; i < 150; i++) { semana(a, 1); semana(b, 0); semana(c4, 4); }
verificar(Math.abs(b.usuario.alcance - 1) < 1e-9, 'sin publicar el alcance se queda en 1');
verificar(a.usuario.alcance > 1.5 && a.usuario.alcance < 2.6, `con una por semana el alcance ronda 2 (${a.usuario.alcance.toFixed(2)})`);
verificar(c4.usuario.alcance > a.usuario.alcance && c4.usuario.alcance <= REDES.publicar.alcanceMaximo, `con cuatro rinde más (${c4.usuario.alcance.toFixed(2)}) y no pasa del tope`);
verificar(a.usuario.seguidores > b.usuario.seguidores * 1.5, `publicar sube los seguidores (${a.usuario.seguidores} contra ${b.usuario.seguidores} sin publicar)`);
verificar(publicacionesEfectivas(4, 0.5) < 4 && publicacionesEfectivas(1, 0.5) === 1, 'cada publicación de más en la semana rinde menos');
const tope = conFama(0);
for (let i = 0; i < 80; i++) semana(tope, 40);
verificar(tope.usuario.alcance <= c4.usuario.alcance + 1e-9, 'publicar más de lo que permite la semana no suma');

console.log('3. Community manager');
const m = conFama(0, { saldo: 3e6 });
const joven = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
verificar(!contratarCommunityManager(joven).ok, 'a los 15 años no se puede contratar un community manager');
verificar(contratarCommunityManager(m).ok && !contratarCommunityManager(m).ok, 'se contrata uno (y no dos)');
const saldoM = m.economia.saldo;
const gastadoAntes = m.economia.semana.gastos.communityManager ?? 0;
semana(m, 0);
verificar(saldoM - m.economia.saldo === precio(m.economia, REDES.communityManager.sueldoSemanal) && m.usuario.alcance > 1, 'cobra su sueldo por semana y publica sin que el jugador use franjas');
void gastadoAntes;
m.economia.saldo = -1000;
const fm = semana(m, 0);
verificar(fm.some((f) => f.tipo === 'communityManagerSeVa') && !m.redes.communityManager, 'con la cuenta en rojo se va');

console.log('4. Momentos virales');
const v = conFama(10);
let virales = 0, ultimo = -999, juntos = false;
for (let i = 0; i < 3000; i++) {
  const antes = v.usuario.seguidores;
  const fr = semana(v, 2, i % 40 === 0 ? ['superSeries'] : []);
  const f = fr.find((x) => x.tipo === 'momentoViral');
  if (f) { virales += 1; if (i - ultimo < REDES.viral.enfriamientoSemanas) juntos = true; ultimo = i; if (v.usuario.seguidores <= antes) juntos = true; }
}
verificar(virales > 20 && virales <= 3000 / REDES.viral.enfriamientoSemanas, `salen momentos virales (${virales} en 3000 semanas) respetando el enfriamiento`);
verificar(!juntos, 'ninguno viene antes del enfriamiento y todos suman seguidores');

console.log('5. Contratos de la persona');
const s = conFama(20);
verificar(maximoDeSponsors(s) === 2 && famaDeLaPersona(s) === 20, 'con fama 20 puede tener 2 contratos');
const tardo = hastaUnaOferta(s);
verificar(tardo > 0, `le llega una oferta (a las ${tardo} semanas)`);
const o = s.redes.ofertas[0];
const escalon = SPONSORS.escalones[o.escalon];
verificar(famaDeLaPersona(s) >= escalon.fama && o.pagoSemanal >= 1000 && o.publicaciones === escalon.publicaciones && o.semanas === escalon.semanas, `la oferta (${o.marca}, ${o.escalon}, ${o.pagoSemanal} por semana) es de un escalón que alcanza`);
verificar(!aceptarSponsor(s, 'sp-inexistente').ok, 'una oferta que no existe no se acepta');
const antesDeAceptar = s.economia.saldo;
const acepto = aceptarSponsor(s, o.id);
verificar(acepto.ok && s.redes.contratos.length === 1 && !s.redes.ofertas.some((x) => x.id === o.id) && s.redes.firmados === 1, 'aceptar la vuelve contrato');
void antesDeAceptar;
// Cumple lo que pide: publica todo en la primera semana del ciclo.
const contrato = s.redes.contratos[0];
const saldo1 = s.economia.saldo;
s.economia.indice = 1.8;
semana(s, contrato.publicaciones);
verificar(Math.round(s.economia.saldo - saldo1) >= Math.round(contrato.pagoSemanal * 1.8) - 1 && contrato.cobradoReal > 0, 'cobra cada semana con la inflación');
for (let i = 0; i < 3; i++) semana(s, 0);
verificar(contrato.faltas === 0 && contrato.hechas === 0 && contrato.semanaDelCiclo === 0, 'cumplió el ciclo: sin faltas y arranca otro');
// No cumple: multa, falta y, a la segunda, rescinde.
const saldoMulta = s.economia.saldo;
let frenosCiclo = [];
for (let i = 0; i < SPONSORS.semanasDeCiclo; i++) frenosCiclo.push(...semana(s, 0));
verificar(frenosCiclo.some((f) => f.tipo === 'sponsorIncumplido') && contrato.faltas === 1, 'un ciclo sin publicar da una multa y una falta');
verificar((s.economia.semana.gastos.multaDeSponsor ?? 0) > 0 && saldoMulta + 4 * contrato.pagoSemanal * 1.8 - s.economia.saldo >= contrato.pagoSemanal * 1.8 * SPONSORS.multaPorFalta - 4, 'la multa cuesta lo que dice');
frenosCiclo = [];
for (let i = 0; i < SPONSORS.semanasDeCiclo; i++) frenosCiclo.push(...semana(s, 0));
verificar(frenosCiclo.some((f) => f.tipo === 'sponsorRescindido') && !s.redes.contratos.includes(contrato) && s.redes.historial.at(-1)?.motivo === 'incumplimiento', 'con la segunda falta seguida la marca rescinde y queda en el historial');
// Vencimiento: renueva si conserva la fama; si no, no.
const t = conFama(20);
hastaUnaOferta(t);
aceptarSponsor(t, t.redes.ofertas[0].id);
rechazarSponsors(t);
const ct = t.redes.contratos[0];
ct.semanasRestantes = 1; ct.hechas = ct.publicaciones;
const fv = semana(t, 0);
verificar(fv.some((f) => f.tipo === 'sponsorVencido' && f.renovacion) && t.redes.ofertas.some((x) => x.renovacion && x.marca === ct.marca) && t.redes.historial.at(-1).motivo === 'vencio', 'al vencer, con la fama de antes, la marca ofrece renovar');
const t2 = conFama(20);
hastaUnaOferta(t2);
aceptarSponsor(t2, t2.redes.ofertas[0].id);
rechazarSponsors(t2);
const ct2 = t2.redes.contratos[0];
ct2.semanasRestantes = 1; ct2.hechas = ct2.publicaciones;
t2.usuario.reputacion.valores.internacional = 4;
const fv2 = semana(t2, 0);
verificar(fv2.some((f) => f.tipo === 'sponsorVencido' && !f.renovacion) && !t2.redes.ofertas.some((x) => x.renovacion), 'si perdió fama, no le ofrecen renovar');
// Límites.
const bajo = conFama(6);
hastaUnaOferta(bajo);
verificar(maximoDeSponsors(bajo) === 1 && aceptarSponsor(bajo, bajo.redes.ofertas[0].id).ok, 'con fama 6 acepta su primer contrato');
bajo.redes.ofertas.push({ ...bajo.redes.contratos[0], id: 'sp-extra', marca: 'Otra Marca', esperaRestante: 5 });
verificar(!aceptarSponsor(bajo, 'sp-extra').ok, 'no puede tener más contratos de los que le permite su fama');
const espera = conFama(20);
hastaUnaOferta(espera);
const antes = espera.redes.ofertas.length;
for (let i = 0; i < SPONSORS.semanasDeOferta; i++) semana(espera, 0);
verificar(antes > 0 && !espera.redes.ofertas.some((x) => x.id === o.id) && espera.redes.ofertas.every((x) => x.esperaRestante > 0 && x.esperaRestante <= SPONSORS.semanasDeOferta), 'las ofertas que no se contestan se pierden');
const r1 = conFama(20);
hastaUnaOferta(r1);
aceptarSponsor(r1, r1.redes.ofertas[0].id);
const rr = rescindirSponsor(r1, r1.redes.contratos[0].id);
verificar(rr.ok && rr.multa > 0 && r1.redes.contratos.length === 0 && r1.redes.historial.at(-1).motivo === 'rescindido', 'rescindir por decisión propia cuesta una multa');
verificar(resumenDeRedes(r1).firmados === 1 && resumenDeRedes(r1).fama === 20, 'el resumen cuenta lo firmado');

console.log('6. El club propio');
function conClub() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 150, prestigio: 8 });
  p.entrenador.formacion.nivel = 1;
  for (const j of p.mundo.jugadores.filter((x) => x.clubId === p.entrenador.clubId && !x.retirado && x.edad >= 8).slice(0, 10)) recibirAlumno(j, p.entrenador, p.azar);
  p.economia.saldo = 6e6;
  p.economia.recientes = Array(8).fill(1000000);
  const costo = costoDeFundar(p, 'berazategui', 4);
  const r = fundarClub(p, { nombre: 'Academia Ping', zona: 'berazategui', mesas: 4, aporte: 3e6, prestamo: Math.min(maximoDePrestamoDelClub(p), Math.max(0, costo - 3e6) + 14000000) });
  if (!r.ok) throw new Error(r.motivo);
  return p;
}
const k = conClub();
const clubK = k.mundo.clubes.find((x) => x.id === k.club.clubId);
verificar(k.club.redes.visibilidad === 0 && !k.club.redes.communityManager && k.club.redes.contratos.length === 0, 'el club empieza sin visibilidad, sin community manager y sin auspicios');
const semanaClub = (publicadas = 0) => {
  k.mundo.semana = k.mundo.semana % 52 + 1;
  anotarPublicacionesDelClub(k, publicadas);
  k.club.caja.semana = { ingresos: {}, gastos: {} };
  return cerrarSemanaDeRedesDelClub(k, k.club.caja);
};
for (let i = 0; i < 60; i++) semanaClub(1);
const vis1 = k.club.redes.visibilidad;
verificar(vis1 > 20 && vis1 < REDES_DEL_CLUB.visibilidad.maxima, `publicar sube la visibilidad (${vis1.toFixed(1)})`);
for (let i = 0; i < 10; i++) semanaClub(0);
verificar(k.club.redes.visibilidad < vis1 * 0.8, 'sin publicar se va olvidando');
verificar(anotarPublicacionesDelClub(k, 50) === REDES_DEL_CLUB.visibilidad.maximoPorSemana, 'por semana publica como mucho lo que permite');
k.club.redes.publicadasDeLaSemana = 0;
const gastosSin = gastosFijosDelClub(k);
ponerCommunityManagerDelClub(k, true);
verificar(Math.round(gastosFijosDelClub(k) - gastosSin) === precio(k.economia, GASTOS.sueldoDelCommunityManager), 'el community manager suma su sueldo a los gastos fijos del club');
const visAntes = k.club.redes.visibilidad;
const fs = semanaClub(0);
verificar(Math.round(k.club.caja.semana.gastos.communityManager ?? 0) === precio(k.economia, GASTOS.sueldoDelCommunityManager) && k.club.redes.visibilidad > visAntes * REDES_DEL_CLUB.visibilidad.olvido, 'el community manager del club cobra y publica solo');
void fs;
const atrae = (vis) => { k.club.redes.visibilidad = vis; return atractivoDelClub(k, clubK, k.usuario); };
verificar(atrae(60) > atrae(0) * 1.3 && atrae(0) > 0, 'más visibilidad atrae más socios');
k.club.redes.visibilidad = 60;
const famaClub = famaDelClub(k);
verificar(famaClub >= REDES_DEL_CLUB.escalones.comercio.fama && maximoDeAuspicios(k) >= 1, `con visibilidad 60 el club tiene fama para auspicios (${famaClub.toFixed(1)})`);
let tardoClub = -1, frenoClub = null;
for (let i = 1; i <= 800 && tardoClub < 0; i++) {
  const fr = semanaClub(1);
  if (k.club.redes.ofertas.length) { tardoClub = i; frenoClub = fr.find((f) => f.tipo === 'ofertaSponsor'); }
}
verificar(tardoClub > 0 && frenoClub?.titular === 'club', `llega una oferta de auspicio (a las ${tardoClub} semanas) marcada como del club`);
const cajaAntes = k.club.caja.saldo;
const oc = k.club.redes.ofertas[0];
verificar(aceptarAuspicio(k, oc.id).ok && k.club.redes.contratos.length === 1, 'el dueño acepta el auspicio');
semanaClub(oc.publicaciones);
verificar(Math.round(k.club.caja.semana.ingresos.sponsors ?? 0) === Math.round(oc.pagoSemanal * k.economia.indice) && k.club.caja.saldo > cajaAntes, 'el auspicio entra a la caja del club, no a la cuenta personal');
// Las decisiones del dueño y el decisor.
const dueño = conClub();
const hacerSi = (ok) => () => ok;
aplicarDecisionesDelClub(dueño, { publicar: 2, communityManager: true }, hacerSi(true));
verificar(dueño.club.redes.publicadasDeLaSemana === 2 && dueño.club.redes.communityManager, 'el dueño publica por el club (dos acciones) y contrata al community manager');
aplicarDecisionesDelClub(dueño, { publicar: 2 }, hacerSi(false));
verificar(dueño.club.redes.publicadasDeLaSemana === 0, 'sin tiempo en la semana no publica');
const dec = decisionesDelClub(conClub());
verificar(dec.publicar === 0 || dec.publicar >= 1, 'el decisor del club decide cuántas publicaciones');
const rico = conClub();
rico.club.redes.visibilidad = 60;
rico.club.caja.saldo = 5e8;
const decR = decisionesDelClub(rico);
verificar(decR.publicar >= 1 && (sociosDelClub(rico.mundo, rico.club.clubId).length < 20 ? decR.communityManager === undefined : decR.communityManager === true), 'con fama publica y solo contrata community manager con 20 socios y la caja con reserva');

console.log('7. Eventos');
const ev = conFama(5);
const def = (id) => EVENTOS.lista.find((e) => e.id === id);
ev.usuario.seguidores = 100;
verificar(!cumpleLasCondiciones(ev, def('comentarioPolemico')) && !cumpleLasCondiciones(ev, def('entrevistaEnUnMedio')), 'con pocos seguidores no hay polémicas ni entrevistas');
ev.usuario.seguidores = 900;
verificar(cumpleLasCondiciones(ev, def('comentarioPolemico')) && cumpleLasCondiciones(ev, def('entrevistaEnUnMedio')), 'con seguidores sí');
verificar(!cumpleLasCondiciones(ev, def('sponsorPideDeMas')), 'sin sponsors no hay un sponsor que te pida de más');
hastaUnaOferta(ev);
aceptarSponsor(ev, ev.redes.ofertas[0].id);
verificar(cumpleLasCondiciones(ev, def('sponsorPideDeMas')), 'con un sponsor, sí');
aplicarEfectos(ev, { seguidores: -0.5 });
verificar(ev.usuario.seguidores < 900 * 0.55 + 400, 'los efectos mueven los seguidores en forma relativa');
aplicarEfectos(ev, { faltaDeSponsor: 1 });
verificar(ev.redes.contratos[0]?.faltas === 1, 'una falta con el sponsor');
aplicarEfectos(ev, { faltaDeSponsor: 1 });
verificar(ev.redes.contratos.length === 0 && ev.redes.historial.at(-1).motivo === 'polemica', 'la segunda falta le hace perder el sponsor');
const sinClub = conFama(0);
aplicarEfectos(sinClub, { visibilidadDelClub: 25 });
verificar(true, 'sumar visibilidad sin club no rompe');
const visE = k.club.redes.visibilidad;
aplicarEfectos(k, { visibilidadDelClub: 25 });
verificar(k.club.redes.visibilidad === Math.min(REDES_DEL_CLUB.visibilidad.maxima, visE + 25), 'un video del club suma visibilidad');
verificar(cumpleLasCondiciones(k, def('videoDelClub')) === true && !cumpleLasCondiciones(conFama(0), def('videoDelClub')), 'el video del club solo le pasa a quien tiene club propio');

console.log('8. Los decisores automáticos');
const contarPublicar = (dec) => DIAS.flatMap((d) => FRANJAS.map((f) => dec.plantilla[d][f].tipo)).filter((t) => t === 'publicar').length;
const d0 = conFama(0);
verificar(contarPublicar(decisionesDeLaSemana(d0)) === 1, 'el jugador publica una vez por semana aunque no tenga sponsors');
const dChico = crearPartida({ semilla, arranque: 'deChico', familia: 'media' });
verificar(contarPublicar(decisionesDeLaSemana(dChico)) === 0, 'un chico no publica');
const d1 = conFama(25);
hastaUnaOferta(d1); aceptarSponsor(d1, d1.redes.ofertas[0].id);
for (let i = 0; i < 400 && d1.redes.contratos.length < 2; i++) { semana(d1, 3); if (d1.redes.ofertas.length) aceptarSponsor(d1, d1.redes.ofertas[0].id); }
const pedidas = d1.redes.contratos.reduce((x, c) => x + c.publicaciones, 0) / SPONSORS.semanasDeCiclo;
verificar(contarPublicar(decisionesDeLaSemana(d1)) >= Math.min(REDES.publicar.maximoPorSemana, Math.ceil(pedidas)) - (d1.redes.communityManager ? 1 : 0), `con contratos publica lo que piden (${d1.redes.contratos.length} contratos, ${pedidas} por semana)`);
const dcm = conFama(20, { saldo: 5e7 });
const nDcm = publicacionesDeLaSemana(dcm);
verificar(dcm.redes.communityManager && nDcm === 0, 'con fama y plata el decisor contrata un community manager (y publica una menos)');
dcm.economia.saldo = 0;
publicacionesDeLaSemana(dcm);
verificar(!dcm.redes.communityManager, 'si se queda sin plata lo despide');
const dres = conFama(20);
for (let i = 0; i < 3; i++) dres.redes.ofertas.push({ id: `sp-t${i}`, marca: `Marca ${i}`, escalon: 'comercio', renovacion: false, pagoSemanal: 10000 * (i + 1), semanas: 52, publicaciones: 1, famaAlFirmar: 20, esperaRestante: 8 });
const hechos = responderSponsors(dres);
verificar(hechos.length === maximoDeSponsors(dres) && dres.redes.ofertas.length === 0 && dres.redes.contratos[0].pagoSemanal === 30000, 'acepta las que caben (la que más paga primero) y rechaza las demás');
const e0 = conClub();
e0.entrenador.prestigio = 1;
verificar(decisionesDelEntrenador(e0).publicar === 0, 'un entrenador sin fama ni sponsors no gasta una acción en publicar');
e0.entrenador.prestigio = 12;
verificar(decisionesDelEntrenador(e0).publicar >= 1, 'con fama de sponsors sí');

console.log('9. Renacer, guardado y migración');
const ren = conFama(20);
hastaUnaOferta(ren); aceptarSponsor(ren, ren.redes.ofertas[0].id);
contratarCommunityManager(ren);
ren.usuario.alcance = 3;
const copia = desempaquetar(empaquetar(ren));
verificar(JSON.stringify(copia.redes) === JSON.stringify(ren.redes) && copia.usuario.alcance === 3 && copia.redes.contratos.length === 1, 'guardar y cargar conserva contratos, community manager y alcance');
const copiaClub = desempaquetar(empaquetar(k));
verificar(JSON.stringify(copiaClub.club.redes) === JSON.stringify(k.club.redes), 'y las redes del club');
ren.etapa = 'retirado';
renacer(ren, { modo: 'nuevo' });
verificar(ren.redes.contratos.length === 0 && ren.redes.historial.length === 0 && !ren.redes.communityManager && ren.usuario.alcance === 1, 'renacer empieza las redes de cero');
const vieja = desempaquetar(empaquetar(conFama(0)));
delete vieja.redes; delete vieja.usuario.alcance;
const migrada = desempaquetar(empaquetar({ ...vieja, version: 10 }));
verificar(migrada.version === VERSION_PARTIDA && migrada.redes.contratos.length === 0 && migrada.redes.communityManager === null && migrada.usuario.alcance === 1, 'una partida del formato 10 se migra a la actual sin sponsors');
const viejaClub = desempaquetar(empaquetar(conClub()));
delete viejaClub.redes; delete viejaClub.club.redes; delete viejaClub.usuario.alcance;
const migradaClub = desempaquetar(empaquetar({ ...viejaClub, version: 10 }));
verificar(migradaClub.club.redes.visibilidad === 0 && migradaClub.club.redes.contratos.length === 0 && !migradaClub.club.redes.communityManager, 'el club de una partida del formato 10 queda sin visibilidad ni auspicios');

console.log('\n=== Los sponsors del entrenador (v0.96.0)');
{
  /** Los contratos que junta en `semanas` con ese prestigio (sin pasar la semana del mundo: solo la de redes), aceptando todo. */
  const firmar = (prestigio, { etapa = 'entrenador', semanas = 520, contratos = [] } = {}) => {
    const p = crearPartida({ semilla: 11, arranque: 'deGrande', familia: 'media' });
    p.etapa = etapa;
    p.usuario.edad = 45;
    p.usuario.seguidores = 90000;
    p.entrenador = { prestigio };
    if (etapa === 'jugador') p.usuario.reputacion.valores.internacional = 80;
    p.redes.contratos.push(...contratos);
    p.economia.saldo = 1e9;
    const alaVez = { marcaGlobal: 0 };
    let cobrado = 0;
    for (let s = 0; s < semanas; s++) {
      p.mundo.semana = (s % 52) + 1; p.mundo.anio = 2030 + Math.floor(s / 52);
      cerrarSemanaDeRedes(p, { publicadas: 4 });
      for (const o of [...p.redes.ofertas]) aceptarSponsor(p, o.id);
      alaVez.marcaGlobal = Math.max(alaVez.marcaGlobal, p.redes.contratos.filter((c) => c.escalon === 'marcaGlobal').length);
      if (s >= semanas - 104) cobrado += p.redes.contratos.reduce((t, c) => t + c.pagoSemanal, 0);
    }
    return { globales: alaVez.marcaGlobal, porAnio: cobrado / 2 / 1e6, contratos: p.redes.contratos };
  };
  const medio = firmar(45), cima = firmar(95), jugador = firmar(0, { etapa: 'jugador' });
  verificar(medio.globales === 0 && medio.contratos.length > 0, `con prestigio 45 no lo buscan las marcas globales (cobra ${medio.porAnio.toFixed(1)} millones por año)`);
  verificar(cima.globales === 1 && cima.porAnio > medio.porAnio && cima.porAnio < 16, `en la cima, publicando lo máximo, tiene una sola a la vez y junta poco más que otro sueldo (${cima.porAnio.toFixed(1)} millones por año)`);
  verificar(jugador.porAnio > cima.porAnio * 2, `los del jugador no bajan (${jugador.porAnio.toFixed(1)} millones por año)`);
  const viejo = (n) => ({ id: `viejo${n}`, marca: `Marca vieja ${n}`, escalon: 'marcaGlobal', pagoSemanal: 270000, semanas: 104, publicaciones: 1, famaAlFirmar: 40, desde: { anio: 2029, semana: 1 }, semanasRestantes: 10, hechas: 0, semanaDelCiclo: 0, faltas: 0, cobradoReal: 0 });
  const siguen = firmar(50, { semanas: 5, contratos: [viejo(1), viejo(2)] }), vencidos = firmar(50, { semanas: 60, contratos: [viejo(1), viejo(2)] });
  verificar(siguen.contratos.filter((c) => c.pagoSemanal === 270000).length === 2 && !vencidos.contratos.some((c) => c.escalon === 'marcaGlobal'), 'los contratos ya firmados siguen hasta que vencen, y sin el prestigio que piden no se renuevan');
}

console.log('\nLa marca global con los contratos completos (v0.154.0)');
{
  const firmado = (n, pagoSemanal, escalon = 'marcaNacional') => ({
    id: `c${n}`, marca: `Marca ${n}`, escalon, pagoSemanal, semanas: 78, publicaciones: 1, famaAlFirmar: 20, desde: { anio: 2030, semana: 1 }, semanasRestantes: 1e6, hechas: 0, semanaDelCiclo: 0, faltas: 0,
  });
  const completos = () => [firmado(1, 90000), firmado(2, 25000, 'comercio'), firmado(3, 80000)];
  /** Pasa semanas sin contestar hasta que llega una oferta. @returns {number} cuántas (o -1) */
  const esperar = (p, tope) => { for (let i = 1; i <= tope; i++) { semana(p, 3); if (p.redes.ofertas.length) return i; } return -1; };
  const conContratos = (fama, contratos = completos()) => { const p = conFama(fama); p.redes.contratos.push(...contratos); return p; };

  const p = conContratos(50);
  const tardo = esperar(p, 1500);
  const oferta = p.redes.ofertas[0];
  verificar(tardo > 0 && oferta.escalon === 'marcaGlobal', `con los tres contratos ocupados igual lo busca una global (a las ${tardo} semanas)`);
  verificar(esperar(conContratos(25), 1500) === -1, 'sin la fama que piden las globales, con todo ocupado no llega ninguna');
  verificar(esperar(conContratos(50, [firmado(1, 90000), firmado(2, 25000, 'comercio'), firmado(3, 300000, 'marcaGlobal')]), 1500) === -1, 'al que ya tiene una global no le llega otra');

  const { publico, motor } = describirFreno(p, { tipo: 'ofertaSponsor' });
  const [suOferta] = publico.datos.ofertas;
  verificar(suOferta.entra && suOferta.deja.id === 'c2' && publico.datos.lugar === 0 && publico.opciones.length === 2 && publico.opciones[0].texto.includes('en lugar de Marca 2'), `dice cuál tendría que dejar, la que menos paga: "${publico.opciones[0].texto}"`);
  console.log(`      ${publico.texto}`);
  const { deja } = crearJuego({ partida: p }).enviar({ tipo: 'ver', pantalla: 'redes' }).datos.ofertas[0];
  verificar(deja.marca === 'Marca 2' && deja.pagoSemanal.startsWith('$'), 'y también en la pantalla de las redes');
  const antes = { saldo: p.economia.saldo, historial: p.redes.historial.length };
  const r = aplicarRespuesta(p, motor, `aceptar:${oferta.id}`, null);
  verificar(r.ok && !r.sigue && p.redes.contratos.length === 3 && p.redes.contratos.some((c) => c.marca === oferta.marca) && !p.redes.contratos.some((c) => c.id === 'c2'), 'al firmar, ocupa el lugar de esa y sigue con tres');
  verificar(p.economia.saldo === antes.saldo && p.redes.historial.length === antes.historial + 1 && p.redes.historial.at(-1).motivo === 'reemplazado', 'sin pagar la multa, y queda en el historial');

  const q = conContratos(50);
  esperar(q, 1500);
  aplicarRespuesta(q, describirFreno(q, { tipo: 'ofertaSponsor' }).motor, 'rechazar', null);
  verificar(!q.redes.ofertas.length && q.redes.contratos.map((c) => c.id).join() === 'c1,c2,c3', 'si la rechaza, no cambia nada');
  q.redes.ofertas.push({ ...firmado(9, 500000), id: 'sp-nacional', esperaRestante: 5 });
  verificar(!aceptarSponsor(q, 'sp-nacional').ok, 'las demás marcas siguen necesitando un lugar libre');

  const libre = conContratos(50, completos().slice(0, 2));
  libre.redes.ofertas.push({ ...oferta });
  verificar(aceptarSponsor(libre, oferta.id).ok && libre.redes.contratos.length === 3, 'con un lugar libre no tiene que dejar ninguna');
  const reglas = { escalones: SPONSORS.escalones, contratosPorFama: SPONSORS.contratosPorFama };
  const llega = ({ redes }) => { const { alcanza, loBuscan } = quienesLoBuscan(redes, 50, reglas); return { hay: loBuscan.map((e) => e.clave).join(), peso: loBuscan.find((e) => e.clave === 'marcaGlobal').peso / alcanza.reduce((t, e) => t + e.peso, 0) }; };
  const lleno = llega(conContratos(50)), conLugar = llega(conContratos(50, completos().slice(0, 2)));
  verificar(lleno.hay === 'marcaGlobal' && conLugar.hay === 'comercio,marcaNacional,marcaGlobal' && lleno.peso === conLugar.peso, 'y lo busca con la misma frecuencia que si tuviera un lugar libre');
}

console.log('\nCómo viene cada contrato y los seguidores (v0.123.0)');
{
  const p = crearPartida({ semilla: 12, arranque: 'deGrande', familia: 'media', mundo: { cantidadJugadores: 200 } });
  const firmado = (id, marca, publicaciones, pagoSemanal, mas = {}) => ({ id, marca, escalon: 'comercio', pagoSemanal, semanas: 52, publicaciones, famaAlFirmar: 10, desde: { anio: 2027, semana: 1 }, semanasRestantes: 40, hechas: 0, semanaDelCiclo: 0, faltas: 0, cobradoReal: 0, ...mas });
  const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
  p.usuario.plantilla = libre(); p.economia.saldo = 1e7;
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'redes' }).datos;
  const [a, b] = [firmado('a', 'Marca A', 2, 50000, { hechas: 1, semanaDelCiclo: 3, faltas: 1 }), firmado('b', 'Marca B', 1, 20000, { semanaDelCiclo: 1 })];
  p.redes.contratos = [b, a];
  const de = (id) => ver().contratosVigentes.find((c) => c.id === id).cumplimiento;
  verificar(de('a').hechas === 1 && de('a').faltan === 1 && de('a').semanas === 1 && de('a').faltas === 1 && /rompe el contrato/.test(de('a').aviso), `en la última semana avisa: "${de('a').aviso}"`);
  verificar(de('b').semanas === 3 && de('b').sinCubrir === 1 && de('b').aviso === null, 'con tiempo por delante dice cuánto falta y no alarma');
  juego.enviar({ tipo: 'poner', dia: 'lunes', franja: 'noche', actividad: { tipo: 'publicar' } });
  verificar(de('a').aviso === null && de('a').faltan === 1 && de('a').sinCubrir === 0 && de('b').sinCubrir === 1, 'si ya la puso en la semana no avisa, y va primero a la que más paga');
  juego.enviar({ tipo: 'descartarPlantilla' });
  p.redes.communityManager = { desde: { anio: 2027, semana: 1 } };
  verificar(de('a').aviso === null && de('b').sinCubrir === 1, 'la del community manager también cuenta, y como es una por semana se la lleva la que más paga');
  p.redes.contratos = [b];
  verificar(de('b').faltan === 1 && de('b').sinCubrir === 0, 'con una sola marca, la cubre él');
  p.redes.communityManager = null;
  p.redes.contratos = [firmado('c', 'Marca C', 1, 20000, { semanaDelCiclo: 0, semanasRestantes: 2 })];
  verificar(de('c').semanas === null && de('c').aviso === null, 'si el contrato termina antes de que vuelvan a contar, no hay nada que cumplir');
  // Lo que dice la pantalla tiene que ser lo que después hace el motor.
  let iguales = 0, avisados = 0, total = 0;
  p.redes.contratos = [firmado('d', 'Marca D', 3, 60000), firmado('e', 'Marca E', 1, 20000, { semanaDelCiclo: 2 })];
  p.azar.chance = () => false;
  for (let s = 0; s < 60 && p.redes.contratos.length; s++) {
    const avisa = ver().contratosVigentes.filter((c) => c.cumplimiento.aviso).map((c) => c.marca).sort();
    const multa = ver().contratosVigentes.map((c) => [c.marca, c.cumplimiento.multa.valor]);
    const incumplidos = cerrarSemanaDeRedes(p, { publicadas: 0 }).filter((f) => f.tipo === 'sponsorIncumplido');
    total += 1; avisados += avisa.length;
    if (JSON.stringify(avisa) === JSON.stringify(incumplidos.map((f) => f.marca).sort()) && incumplidos.every((f) => Math.abs(f.multa - Object.fromEntries(multa)[f.marca]) <= 1)) iguales += 1;
  }
  verificar(avisados >= 3 && iguales === total, `sin publicar, cada multa llega justo cuando la pantalla la avisó, y por ese monto (${avisados} avisos en ${total} semanas)`);
}
{
  const p = crearPartida({ semilla: 13, arranque: 'deAdolescente', familia: 'media', mundo: { cantidadJugadores: 200 } });
  const evolucion = (q) => crearJuego({ partida: q, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'redes' }).datos.evolucion;
  verificar(evolucion(p).enLaSemana === null && evolucion(p).enElAnio === null, 'recién empezada todavía no hay con qué comparar');
  const primera = { anio: p.mundo.anio, semana: p.mundo.semana };
  const cierres = [];
  for (let i = 0; i < 4; i++) { jugarSemana(p, decisionesDeLaSemana(p)); cierres.push(p.redes.historialDeSeguidores.at(-1).seguidores); }
  const e = evolucion(p);
  verificar(e.semanas.length === 4 && e.semanas[0].anio === primera.anio && e.semanas[0].semana === primera.semana && e.semanas[3].semana === primera.semana + 3, 'cada semana jugada queda anotada con su fecha');
  verificar(e.enLaSemana.valor === p.usuario.seguidores - cierres[2] && e.enElAnio.valor === p.usuario.seguidores - cierres[0] && e.enElAnio.semanas === 3, `y dice cuánto cambió: ${e.enLaSemana.texto} en la semana y ${e.enElAnio.texto} en ${e.enElAnio.semanas} semanas`);
  p.redes.historialDeSeguidores = Array.from({ length: 104 }, (_, i) => ({ anio: 2027 + Math.floor(i / 52), semana: (i % 52) + 1, seguidores: i * 10 }));
  p.usuario.seguidores = 1500;
  const larga = evolucion(p);
  verificar(larga.enElAnio.semanas === 52 && larga.enElAnio.valor === 1500 - 510 && larga.enLaSemana.texto === '+480', 'el año son 52 semanas, y un salto de esta semana se ve enseguida');
  p.mundo.semana = 1; p.mundo.anio = 2030;
  cerrarSemanaDeRedes(p);
  const ultimo = p.redes.historialDeSeguidores.at(-1);
  verificar(p.redes.historialDeSeguidores.length === REDES.semanasDelHistorial && ultimo.anio === 2029 && ultimo.semana === 52, 'guarda las últimas 104 y la semana 52 queda en su año');
  const v = desempaquetar(empaquetar(p));
  verificar(JSON.stringify(v.redes.historialDeSeguidores) === JSON.stringify(p.redes.historialDeSeguidores), 'se guarda y se carga');
  delete v.redes.historialDeSeguidores;
  verificar(evolucion(v).semanas.length === 0 && !cerrarSemanaDeRedes(v).some((f) => !f) && v.redes.historialDeSeguidores.length === 1, 'una partida vieja empieza a anotar desde ahora');
}

console.log('\nDesde qué edad (v0.124.0)');
{
  const de = (edad) => { const p = crearPartida({ semilla: 14, arranque: 'deChico', familia: 'media', mundo: { cantidadJugadores: 200 } }); Object.assign(p.usuario, { edad, hobbyFavorito: 'redes' }); return p; };
  const abrir = (p) => crearJuego({ partida: p, autoguardar: false });
  const pantalla = (p, cual) => abrir(p).enviar({ tipo: 'ver', pantalla: cual }).datos;
  const [chico, grande] = [de(12), de(13)];
  const suEdad = pantalla(chico, 'redes').porLaEdad;
  verificar(!suEdad.puede && suEdad.desde === 13 && suEdad.motivo && pantalla(grande, 'redes').porLaEdad.puede && pantalla(grande, 'redes').porLaEdad.motivo === null, `la pantalla lo dice: "${suEdad.motivo}"`);
  const ofrece = (p) => pantalla(p, 'plantilla').catalogo.some((c) => c.hobby === 'redes');
  const poner = (p) => abrir(p).enviar({ tipo: 'poner', dia: 'lunes', franja: 'noche', actividad: { tipo: 'hobby', hobby: 'redes' } });
  verificar(!ofrece(chico) && ofrece(grande) && !poner(chico).ok && poner(grande).ok, `a los 12 no se ofrece como pasatiempo ni se puede poner ("${poner(chico).motivo}"); a los 13, sí`);
  const noches = (p) => DIAS.map((d) => planDelProfe(p).plantilla[d].noche.hobby);
  verificar(!noches(chico).includes('redes') && noches(grande).includes('redes'), 'el plan del profe tampoco las pone antes, aunque sean su pasatiempo favorito');
  chico.usuario.plantilla = Object.fromEntries(DIAS.map((d) => [d, { manana: { tipo: 'libre' }, tarde: { tipo: 'libre' }, noche: { tipo: 'hobby', hobby: 'redes' } }]));
  jugarSemana(chico, {});
  verificar(!chico.ultimaSemana.cronologia.franjas.some((f) => f.realizado.hobby === 'redes'), 'y al que ya las tenía puestas le quedan libres esas noches');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
