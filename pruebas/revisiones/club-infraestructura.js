// Revisión del local del club propio (v0.71, v0.72 y v0.73): el catálogo de mejoras con nombre, las mesas de torneo, comprar y vender (con
// lo que recupera la caja y los socios que se van del cupo), financiar con el banco, la venta forzosa que hace el banco antes de
// la quiebra, el decisor automático, la migración de los formatos 19 al 21, el guardado, la vista de la API, lo que mejoran en el
// entrenamiento (calidad de las sesiones por categoría, videos y kinesiología) y, desde la v0.73, el desgaste del local, renovar y el TMT en sede.
// Uso: node pruebas/revisiones/club-infraestructura.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
import { agregarMesas, subirMesasATorneo, instalarMejora as empezarMejora } from '../../engine/club/inversiones.js';
import { avanzarObras, obrasDelClub, terminarObras } from '../../engine/club/obras.js';
import { precioDeVenta, salirDelClub } from '../../engine/club/fundar.js';
import { abrirElCentro } from '../../engine/club/altoRendimiento.js';
import { aplicarDecisionesDelClub } from '../../engine/club/decisiones.js';
import { venderMesas, venderMejora, ventaForzosa, mesasQueSePuedenVender } from '../../engine/club/venta.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/lugar.js';
import { sociosQueSobranCon, atractivoDelClub } from '../../engine/club/socios.js';
import { gastosFijosDelClub, margenDelClub, reservaDelClub } from '../../engine/club/caja.js';
import { atractivoDelLocal, mantenimientoDelLocal, topeDeMejoras, mesasParaMejoras, costoDeMejora, costoDeMesaNueva, recuperoDeMesa, recuperoDeMejora, calidadDelLocal, multiplicadorDeVideos, ajusteDeKinesiologia } from '../../engine/club/local.js';
import { sesionesDelKinesiologo } from '../../engine/club/personal.js';
import { desgastarLocal, factorDeUso } from '../../engine/club/desgaste.js';
import { renovarMesas, renovarMejora } from '../../engine/club/inversiones.js';
import { condicionDeMesas, condicionDeMejora, costoDeRenovarMesas, costoDeRenovarMejora } from '../../engine/club/local.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { organizarTmt, inscriptosEsperados, maximoDeInscriptos, motivoDeNoTmt, resultadoDelTmt } from '../../engine/entrenador/negocios.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { DESGASTE, TMT_EN_SEDE } from '../../data/club.js';
import { aplicarSesion } from '../../engine/progresion.js';
import { simularSemana, plantillaTipica, aplicarAnalisisVideo } from '../../engine/semana.js';
import { sesionDeKinesiologia } from '../../engine/lesiones.js';
import { crearAzar } from '../../engine/azar.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { KINESIOLOGIA } from '../../data/lesiones.js';
import { pesos, precio } from '../../engine/economia/cuenta.js';
import { ENTRENADOR } from '../../data/economia.js';
import { vistaDelClub } from '../../api/vistas/club.js';
import { MEJORAS, INVERSIONES } from '../../data/club.js';
import { VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { migrar, MIGRACIONES } from '../../guardado/migraciones.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

/** Un dueño con un club comprado, la caja con plata y el local a mano. */
function dueñoConClub(s = semilla, caja = 40e6) {
  const p = crearPartida({ semilla: s, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 150, prestigio: 8 });
  p.entrenador.formacion.nivel = 1;
  const delClub = p.mundo.jugadores.filter((j) => j.clubId === p.entrenador.clubId && !j.retirado && j.edad >= 8).slice(0, 10);
  for (const j of delClub) recibirAlumno(j, p.entrenador, p.azar);
  p.economia.saldo = 80e6;
  p.economia.recientes = Array(8).fill(1000000);
  abrirUnClub(p, 'comprar');
  // Acá se mira el local: arranca como nuevo y sin las cuotas de la compra (esas están en comprar-club.js).
  Object.assign(p.club.caja, { saldo: caja, prestamos: [] });
  const club = p.mundo.clubes.find((c) => c.id === p.club.clubId);
  club.condicion.mesas = 1;
  return { p, club };
}
const clubDeLaPartida = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);

// Las mejoras son obras (v0.176.0): en el resto de la revisión se miran ya terminadas; las obras se miran al final.
const instalarMejora = (p, id, op) => {
  const r = empezarMejora(p, id, op);
  if (r.ok) terminarObras(clubDeLaPartida(p), { anio: p.mundo.anio, semana: p.mundo.semana });
  return r;
};

console.log('1. El catálogo');
const ids = Object.keys(MEJORAS);
verificar(ids.length >= 5, `${ids.length} mejoras con nombre`);
verificar(ids.every((id) => MEJORAS[id].nombre && MEJORAS[id].costo > 0 && MEJORAS[id].mantenimiento > 0 && MEJORAS[id].mesasMinimas >= 2 && MEJORAS[id].efectos), 'todas traen nombre, costo, mantenimiento, tamaño mínimo y efectos');
verificar(MEJORAS.vestuario.efectos.atractivo === 2 && MEJORAS.pisoYLuces.efectos.atractivo === 2 && MEJORAS.estacionamiento.efectos.atractivo === 2, 'las tres primeras suman lo que sumaban las mejoras genéricas de antes (2 puntos cada una)');
verificar(INVERSIONES.venta.mesas < 1 && INVERSIONES.venta.mejoras < INVERSIONES.venta.mesas, 'vender recupera menos de lo que costó, y menos las mejoras que las mesas');

console.log('2. Instalar mejoras y mesas de torneo');
const { p: a, club: ca } = dueñoConClub();
const mesas0 = ca.mesas;
verificar(Array.isArray(ca.mejoras) && ca.mejoras.length === 0 && (ca.mesasDeTorneo ?? 0) === 0, 'el club arranca sin mejoras ni mesas de torneo');
const atractivo0 = atractivoDelLocal(ca);
const mant0 = mantenimientoDelLocal(ca);
const saldo0 = a.club.caja.saldo;
const iv = instalarMejora(a, 'vestuario');
verificar(iv.ok && ca.mejoras.join() === 'vestuario' && saldo0 - a.club.caja.saldo === Math.round(iv.costo), `instala el vestuario y la caja paga ${pesos(iv.costo)}`);
verificar(atractivoDelLocal(ca) === atractivo0 + 2 && mantenimientoDelLocal(ca) === mant0 + MEJORAS.vestuario.mantenimiento, 'suma 2 de atractivo y su mantenimiento');
verificar(!instalarMejora(a, 'vestuario').ok, 'no se instala dos veces');
verificar(!instalarMejora(a, 'no-existe').ok, 'una mejora que no existe falla');
// El tope: una mejora cada dos mesas.
ca.mesas = 3;
verificar(topeDeMejoras(ca) === 1 && !instalarMejora(a, 'pisoYLuces').ok, 'con 3 mesas el local aguanta una sola mejora');
ca.mesas = 8;
verificar(topeDeMejoras(ca) === 4, 'con 8 mesas aguanta cuatro');
verificar(topeDeMejoras({ mesas: 15 }) === 7 && topeDeMejoras({ mesas: 16 }) === 9, 'con 15 mesas aguanta siete y con 16, las nueve');
verificar(mesasParaMejoras(4) === 8 && mesasParaMejoras(8) === 16 && mesasParaMejoras(9) === 16, 'para las nueve no hacen falta más de 16 mesas');
ca.mesas = 3; ca.mejoras = [];
verificar(!instalarMejora(a, 'cantina').ok, 'la cantina pide un local de 4 mesas o más');
ca.mesas = mesas0 < 6 ? 8 : mesas0;
// Atractivo para captar socios.
const jugadorLejano = a.mundo.jugadores.find((j) => j.esNpc && j.clubId !== ca.id);
const sinMejoras = (() => { const m = ca.mejoras; ca.mejoras = []; const v = atractivoDelClub(a, ca, jugadorLejano); ca.mejoras = m; return v; })();
ca.mejoras = ['vestuario'];
verificar(atractivoDelClub(a, ca, jugadorLejano) > sinMejoras, 'con mejoras el club atrae más');

// Mesas de torneo.
ca.mesas = 8; ca.mesasDeTorneo = 0; ca.mejoras = [];
a.club.caja.saldo = 40e6;
const at1 = atractivoDelLocal(ca); const mt1 = mantenimientoDelLocal(ca);
const st = subirMesasATorneo(a, 3);
verificar(st.ok && ca.mesasDeTorneo === 3, `pasa 3 mesas a torneo (${pesos(st.costo)})`);
verificar(Math.abs(atractivoDelLocal(ca) - (at1 + 3 * INVERSIONES.mesaDeTorneo.atractivo)) < 1e-9 && mantenimientoDelLocal(ca) === mt1 + 3 * INVERSIONES.mesaDeTorneo.mantenimiento, 'suman atractivo y mantenimiento');
verificar(!subirMesasATorneo(a, 6).ok && subirMesasATorneo(a, 5).ok && !subirMesasATorneo(a, 1).ok, 'solo se pasan las mesas comunes que hay');
verificar(costoDeMesaNueva(a.economia) > 0 && agregarMesas(a, 2).ok && ca.mesas === 10 && ca.mesasDeTorneo === 8, 'sumar mesas agrega comunes (las de torneo no cambian)');

console.log('3. Financiar con el banco');
const { p: f, club: cf } = dueñoConClub(semilla + 1, 100000);
cf.mesas = 8; cf.mejoras = [];
const costoCantina = costoDeMejora(f.economia, 'cantina');
verificar(!instalarMejora(f, 'cantina').ok, 'sin plata en la caja y sin financiar, no se instala');
const prestamosAntes = f.club.caja.prestamos.length;
const fin = instalarMejora(f, 'cantina', { financiar: true });
verificar(fin.ok && cf.mejoras.includes('cantina') && f.club.caja.prestamos.length === prestamosAntes + 1, `financiando, el banco presta y se instala la cantina (${pesos(costoCantina)})`);
verificar(f.club.caja.saldo >= 0 && f.club.caja.saldo < 2, 'la caja queda en cero: el préstamo cubrió justo lo que faltaba');
f.club.caja.saldo = -50000;
verificar(!instalarMejora(f, 'pisoYLuces', { financiar: true }).ok, 'con la caja en rojo no se financia');
f.club.caja.saldo = 100000; f.economia.recientes = Array(8).fill(0);
verificar(!instalarMejora(f, 'pisoYLuces', { financiar: true }).ok, 'si el banco no presta, no se instala');

console.log('4. Vender mesas y mejoras');
const { p: v, club: cv } = dueñoConClub(semilla + 2);
cv.mesas = 10; cv.mejoras = ['vestuario', 'pisoYLuces']; cv.mesasDeTorneo = 2;
verificar(mesasQueSePuedenVender(cv) === 6, 'se pueden vender hasta las que sostienen las mejoras (10 menos 4)');
verificar(!venderMesas(v, 0).ok && !venderMesas(v, 7).ok, 'no se vende una cantidad inválida ni más de lo que se puede');
const costoUna = costoDeMesaNueva(v.economia);
const recuperoComun = recuperoDeMesa(v.economia);
verificar(recuperoComun < costoUna, `vender una mesa recupera ${pesos(recuperoComun)}, menos que lo que costó sumarla (${pesos(costoUna)})`);
const saldoV0 = v.club.caja.saldo;
const profesAntes = cv.profes.filter((p) => !p.usuario).length;
const vm = venderMesas(v, 2);
verificar(vm.ok && cv.mesas === 8 && cv.mesasDeTorneo === 2 && Math.round(vm.recupero) === Math.round(2 * recuperoComun) && v.club.caja.saldo - saldoV0 === Math.round(vm.recupero), 'vende dos mesas comunes y la caja cobra lo que recupera');
verificar(cv.profes.filter((p) => !p.usuario).every((p) => p.cupo === 32) || profesAntes === 0, 'el cupo de los profes baja con las mesas');
// Las de torneo se venden cuando ya no quedan comunes.
cv.mesas = 6; cv.mesasDeTorneo = 6; cv.mejoras = [];
const recT = recuperoDeMesa(v.economia, { deTorneo: true });
const saldoT = v.club.caja.saldo;
verificar(venderMesas(v, 1).ok && cv.mesas === 5 && cv.mesasDeTorneo === 5 && Math.round(v.club.caja.saldo - saldoT) === Math.round(recT), 'sin mesas comunes, vende una de torneo (recupera más)');
verificar(recT > recuperoComun, 'una mesa de torneo recupera más que una común');
// Los socios que sobran del cupo.
const { p: s, club: cs } = dueñoConClub(semilla + 3);
const sociosAntes = sociosDelClub(s.mundo, cs.id).length;
const alumnos = sociosDelClub(s.mundo, cs.id).filter((j) => j.profeId === s.entrenador.profeId).map((j) => j.id);
cs.mesas = 9; cs.mejoras = []; cs.mesasDeTorneo = 0;
const sobranIrian = sociosQueSobranCon(s, 6);
const vs = venderMesas(s, 3);
const despues = sociosDelClub(s.mundo, cs.id);
verificar(vs.ok && sobranIrian > 0 && despues.length === sociosAntes - sobranIrian && despues.length <= cupoDeSocios(cs), `con menos cupo los socios que sobran se van (${sociosAntes} → ${despues.length}; cupo ${cupoDeSocios(cs)})`);
verificar(vs.seFueron.length === sobranIrian, `la vista previa acierta cuántos se van (${sobranIrian})`);
verificar(alumnos.every((id) => despues.some((j) => j.id === id)), 'los alumnos del dueño no se van');
// Vender una mejora.
const { p: w, club: cw } = dueñoConClub(semilla + 4);
cw.mesas = 8; cw.mejoras = ['vestuario', 'cantina'];
const saldoW = w.club.caja.saldo;
const mantW = mantenimientoDelLocal(cw);
const vj = venderMejora(w, 'cantina');
verificar(vj.ok && cw.mejoras.join() === 'vestuario' && Math.round(vj.recupero) === Math.round(recuperoDeMejora(w.economia, 'cantina')) && w.club.caja.saldo - saldoW === Math.round(vj.recupero), 'vende la cantina y la caja cobra el 30 % de lo que costó');
verificar(recuperoDeMejora(w.economia, 'cantina') < costoDeMejora(w.economia, 'cantina') && mantenimientoDelLocal(cw) === mantW - MEJORAS.cantina.mantenimiento, 'recupera menos de lo que costó y baja el mantenimiento');
verificar(!venderMejora(w, 'cantina').ok, 'una mejora que ya no está no se vende');
// Las decisiones de la semana.
const { p: d, club: cd } = dueñoConClub(semilla + 5);
cd.mesas = 8; cd.mejoras = []; cd.mesasDeTorneo = 0;
d.club.administrador = { nivel: 50 };
const hechos = aplicarDecisionesDelClub(d, { mejorar: ['vestuario', 'lanzabolas'], mesasDeTorneo: 2, venderMesas: 1, venderMejoras: [] }, () => true);
verificar(cd.mejoras.join() === 'lanzabolas' && obrasDelClub(cd)[0].id === 'vestuario' && cd.mesasDeTorneo === 2 && cd.mesas === 7 && hechos.hechos.includes('mejora') && hechos.hechos.includes('ventaDeMesas'), `una semana de decisiones: ${hechos.hechos.join(', ')}`);
d.club.caja.saldo = 100000; d.economia.recientes = Array(8).fill(1000000);
const fh = aplicarDecisionesDelClub(d, { mejorar: ['pisoYLuces'], financiar: true }, () => true);
verificar(fh.hechos.includes('mejora') && d.club.caja.prestamos.length >= 1, 'con `financiar` la decisión pide el préstamo');

console.log('5. El local en la caja de la semana');
const { p: c, club: cc } = dueñoConClub(semilla + 6);
cc.mesas = 8; cc.mejoras = ['cantina']; cc.mesasDeTorneo = 0;
const gastos0 = gastosFijosDelClub(c);
cc.mejoras = [];
const gastosSin = gastosFijosDelClub(c);
cc.mejoras = ['cantina'];
verificar(gastos0 > gastosSin, `las mejoras suman a los gastos fijos (${pesos(gastosSin)} → ${pesos(gastos0)})`);
const rc = jugarSemanaEntrenador(c, decisionesDelEntrenador(c));
const ingresos = c.club.caja.semana.ingresos;
verificar((ingresos.cantina ?? 0) > 0, `la cantina cobra por los socios (${pesos(ingresos.cantina ?? 0)} en la semana)`);
verificar(rc.frenos.every((fr) => fr.tipo !== 'clubVendioActivos'), 'con la caja sana el banco no interviene');

console.log('6. La venta forzosa del banco');
const { p: z, club: cz } = dueñoConClub(semilla + 7);
cz.mesas = 12; cz.mejoras = ['vestuario', 'pisoYLuces', 'cantina']; cz.mesasDeTorneo = 0;
const margenZ = margenDelClub(z);
z.club.caja.saldo = -margenZ * 3;
const mejorasAntes = cz.mejoras.length;
const fz = ventaForzosa(z, { hasta: -margenZ });
verificar(fz && fz.mesas > 0 && z.club.caja.saldo >= -margenZ, `vende ${fz?.mesas} mesas y ${fz?.mejoras.length} mejoras y la caja vuelve al margen (${pesos(z.club.caja.saldo)})`);
verificar(cz.mesas >= 2 && cz.mejoras.length <= mejorasAntes && cz.mejoras.length <= topeDeMejoras(cz), 'el club no baja de dos mesas y las mejoras entran en el local');
// Primero las mesas ociosas, después las mejoras.
const { p: y, club: cy } = dueñoConClub(semilla + 8);
cy.mesas = Math.max(cy.mesas, 10); cy.mejoras = ['vestuario'];
const ociosas = cy.mesas - Math.max(2, Math.ceil(sociosDelClub(y.mundo, cy.id).length / 6));
y.club.caja.saldo = -margenDelClub(y) * 3;
const fy = ventaForzosa(y, { hasta: y.club.caja.saldo + 1 });
verificar(fy && fy.mesas === 1 && fy.mejoras.length === 0 && ociosas >= 1, 'con mesas ociosas, vende primero una mesa y deja las mejoras');
// Sin nada que vender, no hace nada.
const { p: x, club: cx } = dueñoConClub(semilla + 9);
cx.mesas = 2; cx.mejoras = [];
x.club.caja.saldo = -margenDelClub(x) * 3;
verificar(ventaForzosa(x, { hasta: 0 }) === null && cx.mesas === 2, 'con 2 mesas y sin mejoras no hay nada para vender');
// En una semana real.
const { p: r, club: cr } = dueñoConClub(semilla + 10);
cr.mesas = 12; cr.mejoras = ['vestuario', 'pisoYLuces', 'estacionamiento'];
r.club.caja.saldo = -margenDelClub(r) * 2.5;
const frenosR = jugarSemanaEntrenador(r, { club: { cuotaFactor: 1, inscripciones: { liga: true, copa: true } } }).frenos.map((fr) => fr.tipo);
verificar(frenosR.includes('clubVendioActivos') && cr.mesas < 12, `la semana con la caja hundida dispara la venta forzosa (${frenosR.join(', ')})`);

console.log('7. El decisor automático');
const { p: j, club: cj } = dueñoConClub(semilla + 11, 60e6);
const visto = [];
for (let i = 0; i < 104; i++) {
  const rj = jugarSemanaEntrenador(j, decisionesDelEntrenador(j));
  visto.push(...rj.frenos.map((fr) => fr.tipo));
  responderFrenosDelEntrenador(j, rj.frenos);
  if (j.economia.saldo < 1e6) j.economia.saldo = 1e6;
  if (!j.club) break;
}
verificar(!!j.club && Array.isArray(cj.mejoras), `después de dos años el club sigue (${cj.mesas} mesas, mejoras: ${(cj.mejoras ?? []).join(', ') || 'ninguna'})`);
verificar(cj.mejoras.length <= topeDeMejoras(cj), 'siempre dentro del tope de mejoras');

console.log('8. Migración y guardado');
const vieja = { version: 19, mundo: { clubes: [{ id: 'a', mejoras: 2 }, { id: 'b', mejoras: 0 }, { id: 'c', mejoras: 3 }, { id: 'd' }] } };
const nueva = migrar(structuredClone(vieja), 19, 21, MIGRACIONES);
verificar(nueva.mundo.clubes[0].mejoras.join() === 'vestuario,pisoYLuces' && nueva.mundo.clubes[1].mejoras.length === 0 && nueva.mundo.clubes[2].mejoras.join() === 'vestuario,pisoYLuces,estacionamiento', 'las mejoras genéricas pasan a las tres primeras del catálogo');
verificar(nueva.mundo.clubes[0].mesasDeTorneo === 0 && nueva.mundo.clubes[3].mejoras === undefined && nueva.mundo.clubes[3].mesasDeTorneo === undefined, 'los clubes con mejoras ganan mesas de torneo y los que nunca fueron de nadie no se tocan');
verificar(nueva.version === 21, 'llega al formato 21');
verificar(nueva.mundo.clubes.slice(0, 3).every((c) => c.condicion.mesas === 1 && Object.keys(c.condicion.mejoras).length === 0) && nueva.mundo.clubes[3].condicion === undefined, 'los clubes con mejoras ganan su condición al 100 % y los del mundo no la llevan (v0.73)');
{
  const { p: g, club: cg } = dueñoConClub(semilla + 12);
  cg.mesas = 8; cg.mejoras = ['vestuario', 'cantina']; cg.mesasDeTorneo = 3;
  const copia = desempaquetar(empaquetar(g));
  const cc2 = copia.mundo.clubes.find((x2) => x2.id === cg.id);
  verificar(JSON.stringify(cc2.mejoras) === JSON.stringify(cg.mejoras) && cc2.mesasDeTorneo === 3 && copia.version === VERSION_PARTIDA, 'guardar y cargar conserva las mejoras y las mesas de torneo');
  // La partida cargada sigue jugando igual que la original.
  const dec = (q) => decisionesDelEntrenador(q);
  const r1 = jugarSemanaEntrenador(g, dec(g)); const r2 = jugarSemanaEntrenador(copia, dec(copia));
  verificar(Math.round(g.club.caja.saldo) === Math.round(copia.club.caja.saldo) && r1.frenos.length === r2.frenos.length, 'la partida cargada juega la semana igual que la original');
}

console.log('9. La vista de la API');
{
  const { p: g, club: cg } = dueñoConClub(semilla + 13);
  cg.mesas = 6; cg.mejoras = ['vestuario']; cg.mesasDeTorneo = 1;
  const vista = vistaDelClub(g, {});
  const l = vista.local;
  verificar(vista.tiene && l.mesas === 6 && l.mesasDeTorneo === 1 && l.mesasComunes === 5 && l.topeDeMejoras === 3, 'el local trae mesas, mesas de torneo y el tope de mejoras');
  verificar(l.mejoras.length === 1 && l.mejoras[0].id === 'vestuario' && l.mejoras[0].recupero.valor > 0, 'las mejoras puestas traen su recupero');
  verificar(l.catalogo.length === Object.keys(MEJORAS).length && l.catalogo.find((m) => m.id === 'vestuario').instalada && !l.catalogo.find((m) => m.id === 'vestuario').puedeInstalar, 'el catálogo marca las instaladas');
  verificar(l.catalogo.find((m) => m.id === 'salaDeVisitantes').puedeInstalar && l.catalogo.find((m) => m.id === 'cantina').puedeInstalar, 'y las que se pueden instalar');
  cg.mesas = 3;
  verificar(vistaDelClub(g, {}).local.catalogo.find((m) => m.id === 'cantina').motivoDeNo, 'si no se puede, dice por qué');
  cg.mesas = 6;
  verificar(l.venta.mesasQueSePuedenVender === 4 && l.venta.sociosQueSeIrian.length === 4 && l.venta.recuperoPorMesaDeTorneo.valor > l.venta.recuperoPorMesaComun.valor, 'la venta dice cuántas mesas se pueden vender y cuántos socios se irían');
  const claves = vista.decisiones.map((d) => d.clave);
  verificar(['mesas', 'mesasDeTorneo', 'mejorar', 'venderMesas', 'venderMejoras', 'financiar'].every((k) => claves.includes(k)) && !claves.includes('mejorarLocal'), 'las decisiones del local son las nuevas');
}

console.log('10. Lo que mejoran en el entrenamiento (v0.72)');
{
  const vacio = { mesas: 8, mejoras: [] };
  verificar(calidadDelLocal(vacio) === null && multiplicadorDeVideos(vacio) === 1 && ajusteDeKinesiologia(vacio).progreso === 1 && ajusteDeKinesiologia(vacio).proteccion === 0, 'un club sin mejoras no cambia nada');
  const completo = { mesas: 12, mejoras: ['pisoYLuces', 'gimnasio', 'lanzabolas', 'salaDeVideo', 'salaDeKinesiologia'] };
  const cal = calidadDelLocal(completo);
  verificar(Math.abs(cal.fisico - 1.12) < 1e-9 && Math.abs(cal.tecnico - 1.12) < 1e-9 && Math.abs(cal.mental - 1.12) < 1e-9, 'piso y luces suma 4 % a todo y cada mejora suma 8 % en lo suyo');
  verificar(multiplicadorDeVideos(completo) === 1.5 && ajusteDeKinesiologia(completo).progreso === 1.5 && ajusteDeKinesiologia(completo).proteccion === 1, 'la sala de video rinde una vez y media y la de kinesiología suma progreso y protección');

  // La sesión: con gimnasio rinden un 8 % más los atributos físicos y nada más.
  const base = a.mundo.jugadores.find((j) => j.esNpc && j.edad >= 13 && j.edad <= 16);
  const ejercicios = Object.entries(EJERCICIOS).filter(([, e]) => Object.keys(e.atributos).some((k) => ATRIBUTOS[k].categoria === 'fisico') || Object.keys(e.atributos).some((k) => ATRIBUTOS[k].categoria === 'tecnico')).slice(0, 4).map(([id]) => id);
  const sesion = (calidadPorCategoria) => {
    const j = structuredClone(base);
    for (const k of Object.keys(j.atributos)) j.atributos[k] = Math.min(j.atributos[k], 25); // con margen para crecer
    const r = aplicarSesion(j, { ejercicios, intensidad: 'normal', profe: null, nivelSparring: 40, ...(calidadPorCategoria && { calidadPorCategoria }) }, crearAzar(9));
    return r.ganancias;
  };
  const sin = sesion(null); const con = sesion({ fisico: 1.08 });
  const fisicos = Object.keys(sin).filter((k) => ATRIBUTOS[k].categoria === 'fisico' && sin[k] > 0);
  const tecnicos = Object.keys(sin).filter((k) => ATRIBUTOS[k].categoria === 'tecnico' && sin[k] > 0);
  verificar(fisicos.length > 0 && fisicos.every((k) => con[k] / sin[k] > 1.07 && con[k] / sin[k] < 1.09), `con gimnasio los atributos físicos ganan un 8 % más (${fisicos.map((k) => `${k} ${sin[k]} -> ${con[k]}`).join(', ')})`);
  verificar(tecnicos.length > 0 && tecnicos.every((k) => Math.abs(con[k] - sin[k]) < 1e-12), 'y los técnicos ganan lo mismo');

  // En la semana: el socio de un club con mejoras gana más que el de uno sin ellas, con el mismo azar.
  const semana = (mejoras) => {
    const j = structuredClone(base);
    const club = { id: 'x', zona: j.zona, mesas: 8, mejoras, profes: [], nivel: 50 };
    const plantilla = plantillaTipica({ edad: j.edad, dedicacion: 4, azar: crearAzar(3) });
    const r = simularSemana(j, plantilla, { azar: crearAzar(5), club, profe: null, nivelSparring: 45 });
    return Object.values(r.ganancias).reduce((x, y) => x + y, 0);
  };
  verificar(semana(['gimnasio', 'lanzabolas']) > semana([]), 'en la semana, entrenar en un club con gimnasio y lanzabolas rinde más');
  verificar(semana(['vestuario', 'cantina']) === semana([]), 'y las mejoras sin efecto en el entrenamiento no lo cambian');

  // El video.
  const v0 = structuredClone(base); const v1 = structuredClone(base);
  v0.edad = v1.edad = 16;
  const g0 = aplicarAnalisisVideo(v0, { conProfe: true });
  const g1 = aplicarAnalisisVideo(v1, { conProfe: true, multiplicador: multiplicadorDeVideos(completo) });
  verificar(g0 > 0 && Math.abs(g1 / g0 - 1.5) < 1e-9, 'con sala de video el análisis rinde una vez y media');

  // La kinesiología.
  const k0 = structuredClone(base); const k1 = structuredClone(base);
  for (const j of [k0, k1]) j.estado.lesion = { gravedad: 'media', semanasRestantes: 6, zona: 'hombro' };
  sesionDeKinesiologia(k0); sesionDeKinesiologia(k1, ajusteDeKinesiologia(completo));
  verificar(Math.abs(k1.estado.lesion.progresoKine / k0.estado.lesion.progresoKine - 1.5) < 1e-9 && k1.estado.kine === k0.estado.kine + 1, 'la sala de kinesiología suma progreso y una semana de protección');
  // El kinesiólogo fijo del club usa la sala.
  const { p: q, club: cq } = dueñoConClub(semilla + 14);
  cq.mesas = 8; cq.mejoras = ['salaDeKinesiologia']; q.club.kinesiologo = true;
  const lesionado = sociosDelClub(q.mundo, cq.id).find((j) => j.esNpc);
  lesionado.estado.lesion = { gravedad: 'media', semanasRestantes: 6, zona: 'hombro' };
  sesionesDelKinesiologo(q);
  verificar(Math.abs(lesionado.estado.lesion.progresoKine - KINESIOLOGIA.progresoPorSesion * 1.5) < 1e-9 && lesionado.estado.kine === KINESIOLOGIA.semanasDeProteccion + 1, 'el kinesiólogo del club atiende con la sala y rinde más');
  // En la vista.
  const g = vistaDelClub(q, {}).local.catalogo.find((m) => m.id === 'gimnasio');
  verificar(g.efectos.calidad.fisico === 8 && vistaDelClub(q, {}).local.catalogo.find((m) => m.id === 'salaDeVideo').efectos.videos === 50, 'la vista trae los efectos en porcentajes');
}

console.log('11. Desgaste, renovar y TMT en sede (v0.73)');
{
  const { p: g, club: cg } = dueñoConClub(semilla + 20);
  cg.mesas = 8; cg.mesasDeTorneo = 2; cg.mejoras = ['pisoYLuces', 'gimnasio', 'cantina'];
  const nuevo = JSON.stringify(calidadDelLocal(cg));
  verificar(condicionDeMesas(cg) === 1 && condicionDeMejora(cg, 'gimnasio') === 1, 'un club recién armado está como nuevo');
  const lleno = factorDeUso(cg, cg.mesas * 6); const vacio = factorDeUso(cg, 0);
  verificar(Math.abs(vacio - DESGASTE.usoMinimo) < 1e-9 && Math.abs(lleno - 3) < 1e-9, 'el local lleno se gasta el triple y vacío, la mitad');
  const antes = condicionDeMesas(cg);
  const r = desgastarLocal(g);
  verificar(condicionDeMesas(cg) < antes && condicionDeMejora(cg, 'gimnasio') < 1 && r.mesas === condicionDeMesas(cg), 'una semana de desgaste baja la condición de las mesas y de cada mejora');
  for (let i = 0; i < 3000; i++) desgastarLocal(g);
  verificar(Math.abs(condicionDeMesas(cg) - DESGASTE.piso) < 1e-9 && Math.abs(condicionDeMejora(cg, 'cantina') - DESGASTE.piso) < 1e-9, 'la condición no baja del piso');

  // Los efectos valen en proporción a la condición.
  const calidad = calidadDelLocal(cg);
  verificar(Math.abs(calidad.fisico - (1 + (0.04 + 0.08) * DESGASTE.piso)) < 1e-9, 'con todo gastado, los efectos valen el piso: lo que suma el gimnasio y el piso y luces se multiplica por su condición');
  verificar(JSON.stringify(calidadDelLocal(cg)) !== nuevo, 'y rinden menos que nuevos');
  const atractivoGastado = atractivoDelLocal(cg);
  g.economia.saldo = 5e7; g.club.caja.saldo = 5e7;

  // Renovar.
  const costoMesas = costoDeRenovarMesas(g.economia, cg); const costoGim = costoDeRenovarMejora(g.economia, cg, 'gimnasio');
  verificar(costoMesas > 0 && Math.abs(costoGim - Math.round(MEJORAS.gimnasio.costo * DESGASTE.renovacion.mejoras * (1 - DESGASTE.piso) * g.economia.indice)) <= 2 * g.economia.indice + 2, 'renovar cuesta la fracción del costo por lo gastado');
  const saldo0 = g.club.caja.saldo;
  verificar(renovarMesas(g).ok && condicionDeMesas(cg) === 1 && Math.abs(saldo0 - g.club.caja.saldo - costoMesas) <= 1, 'renovar las mesas las deja al 100 % y cobra el costo');
  verificar(renovarMejora(g, 'gimnasio').ok && condicionDeMejora(cg, 'gimnasio') === 1, 'renovar una mejora la deja al 100 %');
  verificar(!renovarMesas(g).ok && !renovarMejora(g, 'gimnasio').ok && !renovarMejora(g, 'lanzabolas').ok, 'no se renueva lo que está como nuevo ni lo que no hay');
  verificar(atractivoDelLocal(cg) > atractivoGastado, 'con las mesas renovadas el atractivo del club sube');
  g.club.caja.saldo = 0;
  const sinPlata = renovarMejora(g, 'cantina');
  verificar(!sinPlata.ok && /no alcanza/i.test(sinPlata.motivo), 'sin plata en la caja no se renueva');
  verificar(renovarMejora(g, 'cantina', { financiar: true }).ok, 'con financiar el banco presta lo que falta');
  g.club.caja.saldo = 5e7;
  verificar(aplicarDecisionesDelClub(g, { renovarMejoras: ['pisoYLuces'], renovarMesas: true }, () => true).hechos.includes('renovacionDeMejora'), 'las decisiones renovarMejoras y renovarMesas llegan al motor');

  // Vender lo gastado recupera menos.
  const entera = recuperoDeMejora(g.economia, 'gimnasio');
  verificar(recuperoDeMejora(g.economia, 'gimnasio', { condicion: 0.5 }) < entera && recuperoDeMesa(g.economia, { condicion: 0.5 }) < recuperoDeMesa(g.economia), 'vender lo gastado recupera menos');
  cg.condicion.mesas = 0.5; cg.condicion.mejoras.gimnasio = 0.5;
  const antesDeVender = g.club.caja.saldo;
  venderMejora(g, 'gimnasio');
  verificar(Math.abs(g.club.caja.saldo - antesDeVender - recuperoDeMejora(g.economia, 'gimnasio', { condicion: 0.5 })) <= 1 && cg.condicion.mejoras.gimnasio === undefined, 'la venta cobra por la condición y borra su registro');
  cg.condicion.mesas = 0.5;
  agregarMesas(g, 2);
  verificar(Math.abs(condicionDeMesas(cg) - (0.5 * 8 + 2) / 10) < 1e-9, 'las mesas nuevas vienen al 100 % y promedian con las viejas');

  // El decisor renueva lo que bajó de la mitad.
  cg.condicion.mesas = 0.3; cg.condicion.mejoras.cantina = 0.3;
  g.club.caja.saldo = 5e8;
  const d = decisionesDelClub(g);
  verificar(d.renovarMesas === true && d.renovarMejoras.includes('cantina'), 'el decisor renueva las mesas y las mejoras que bajaron de la mitad');
  g.club.caja.saldo = 0;
  g.economia.saldo = 0; // sin plata propia: si al dueño le sobra, la pone él (v0.103.1, en club-sosten.js)
  const dPobre = decisionesDelClub(g);
  verificar(!dPobre.renovarMesas && !dPobre.renovarMejoras, 'pero no con la caja flaca');
  // v0.80.2: alcanza con que quede media reserva después de renovar (y, mientras junta, el dueño no retira lo que necesita).
  const condicionAntes = structuredClone(cg.condicion);
  cg.condicion.mesas = 0.2; cg.condicion.mejoras = {};
  const reserva = reservaDelClub(g);
  const costoDeLasMesas = costoDeRenovarMesas(g.economia, cg);
  g.club.caja.saldo = Math.ceil(reserva * 0.5 + costoDeLasMesas) + 1000;
  verificar(decisionesDelClub(g).renovarMesas === true, 'renueva las mesas con la caja justo por encima de media reserva más el costo');
  g.club.caja.saldo = Math.floor(reserva * 0.5 + costoDeLasMesas) - 1000;
  verificar(!decisionesDelClub(g).renovarMesas, 'y no si la caja quedaría con menos de media reserva');
  cg.condicion.mejoras = { cantina: 0.2 };
  g.club.caja.saldo = Math.ceil(reserva * 0.5 + costoDeLasMesas) + 1000;
  const dMesasPrimero = decisionesDelClub(g);
  verificar(dMesasPrimero.renovarMesas === true && !dMesasPrimero.renovarMejoras, 'con plata para una sola cosa renueva las mesas y deja la mejora para después (no gasta dos veces la misma plata)');
  // v0.166.1: si al dueño le sobra, pone lo que falta también para una mejora.
  cg.condicion.mesas = 1; cg.condicion.mejoras = { cantina: 0.2 };
  g.club.caja.saldo = 0; g.economia.saldo = 5e9;
  const dConAporte = decisionesDelClub(g);
  verificar(dConAporte.renovarMejoras?.includes('cantina') && dConAporte.aportar > 0, 'con la caja vacía, el dueño pone la plata para renovar una mejora');
  g.economia.saldo = 0;
  cg.condicion.mesas = 0.2; cg.condicion.mejoras = {};
  g.club.caja.saldo = Math.floor(reserva + costoDeRenovarMesas(g.economia, cg) * 0.5);
  verificar(!decisionesDelClub(g).retirar, 'mientras junta para renovar, el dueño no retira');
  cg.condicion = condicionAntes;
  // v0.78.1: instala una mejora con la caja justo por encima de la reserva más el costo (ya no exige tres reservas) y, si no alcanza, no retira.
  const mejorasAntes = [...cg.mejoras];
  cg.mejoras = []; cg.condicion = { mesas: 1, mejoras: {} };
  const costoVestuario = costoDeMejora(g.economia, 'vestuario');
  g.club.caja.semana = { ingresos: { cuotas: reserva / 4 }, gastos: {} }; // un club que se sostiene: el ingreso regular no cuenta lo que pone el dueño ni el préstamo (v0.103)
  g.club.caja.saldo = Math.ceil(reserva + costoVestuario) + 1000;
  verificar(decisionesDelClub(g).mejorar?.[0] === 'vestuario', 'instala la próxima mejora con la caja justo por encima de la reserva más el costo');
  g.club.caja.saldo = Math.floor(reserva + costoVestuario * 0.5);
  const dSinAlcanzar = decisionesDelClub(g);
  verificar(!dSinAlcanzar.mejorar && !dSinAlcanzar.retirar, 'si la caja no alcanza para la mejora, no la instala y el dueño no retira mientras junta');
  cg.mejoras = mejorasAntes; cg.condicion = condicionAntes;

  // La vista.
  g.club.caja.saldo = 5e7;
  const vista = vistaDelClub(g, {}).local;
  verificar(vista.condicionDeMesas === 30 && vista.mejoras.every((m) => typeof m.condicion === 'number' && m.costoDeRenovar.valor >= 0) && vistaDelClub(g, {}).decisiones.some((x) => x.clave === 'renovarMejoras'), 'la vista trae la condición en porcentaje, los costos de renovar y las decisiones nuevas');

  // El TMT en sede.
  const { p: t, club: ct } = dueñoConClub(semilla + 21);
  ct.mesas = 8; ct.mesasDeTorneo = 0; ct.mejoras = [];
  const alumnos = alumnosDelEntrenador(t.mundo, t.entrenador);
  verificar(motivoDeNoTmt(t) === null, 'con 8 mesas se puede organizar un TMT en el local');
  verificar(maximoDeInscriptos(t) === 8 * TMT_EN_SEDE.inscriptosPorMesa.comun, 'cuántos entran lo limitan las mesas');
  ct.mesasDeTorneo = 3;
  verificar(maximoDeInscriptos(t) === Math.min(40, 5 * TMT_EN_SEDE.inscriptosPorMesa.comun + 3 * TMT_EN_SEDE.inscriptosPorMesa.deTorneo), 'las mesas de torneo aguantan más');
  const base = inscriptosEsperados(t, alumnos);
  ct.mejoras = ['salaDeVisitantes'];
  verificar(inscriptosEsperados(t, alumnos) > base || base >= maximoDeInscriptos(t), 'la sala de visitantes suma inscriptos');
  ct.mejoras = []; ct.condicion.mesas = 0.2;
  verificar(inscriptosEsperados(t, alumnos) <= base, 'con las mesas gastadas se anotan menos');
  ct.condicion.mesas = 1;
  const sinCantina = resultadoDelTmt(t, 20);
  ct.mejoras = ['cantina'];
  const conCantina = resultadoDelTmt(t, 20);
  verificar(conCantina.ingreso > sinCantina.ingreso && conCantina.gasto === sinCantina.gasto, 'la cantina suma ingresos ese día');
  verificar(Math.abs(sinCantina.gasto - (precio(t.economia, ENTRENADOR.tmtPropio.costoFijo * TMT_EN_SEDE.fraccionDelCostoFijo) + precio(t.economia, 20 * ENTRENADOR.tmtPropio.costoPorInscripto))) <= 2, 'en el local propio no se alquila sede: el costo fijo es la mitad');
  const prestigio0 = t.entrenador.prestigio;
  const res = organizarTmt(t, alumnos);
  verificar(res.ok && res.inscriptos <= maximoDeInscriptos(t) && condicionDeMesas(ct) < 1, 'organizar el TMT anda, respeta el máximo y gasta las mesas');
  verificar(Math.abs(t.entrenador.prestigio - prestigio0 - (0.15 + TMT_EN_SEDE.prestigioExtra.valor)) < 1e-9, 'con 2 mesas de torneo o más en buen estado suma el prestigio extra');
  ct.mesas = 3; t.entrenador.tmtPropios = [];
  verificar(/4 mesas/.test(motivoDeNoTmt(t) ?? '') && !organizarTmt(t, alumnos).ok, 'con menos de 4 mesas el local no sirve de sede');
}

console.log('Las obras del local y cambiar un profe (v0.176.0)');
{
  const { p, club } = dueñoConClub(semilla + 3);
  const hoy = { anio: p.mundo.anio, semana: p.mundo.semana };
  Object.assign(club, { mesas: 10, mejoras: [] });
  const saldo = p.club.caja.saldo;
  const mant = mantenimientoDelLocal(club);
  const iv = empezarMejora(p, 'vestuario');
  verificar(iv.ok && saldo - p.club.caja.saldo === Math.round(iv.costo) && club.mejoras.length === 0 && obrasDelClub(club)[0].quedan === 3, 'el vestuario se paga al empezar y queda en obra 3 semanas');
  verificar(mantenimientoDelLocal(club) === mant && atractivoDelLocal(club) === 0, 'mientras tanto no rinde ni cuesta mantenerlo');
  verificar(/ya está en obra/.test(empezarMejora(p, 'vestuario').motivo), 'no se empieza dos veces');
  verificar(/obra grande/.test(empezarMejora(p, 'gimnasio').motivo), 'una sola obra grande a la vez');
  verificar(empezarMejora(p, 'lanzabolas').ok && club.mejoras.join() === 'lanzabolas', 'las chicas van igual, y la de una semana queda hecha al pasarla');
  verificar(empezarMejora(p, 'pisoYLuces').ok && calidadDelLocal(club).fisico < 1, 'con el piso en obra se entrena un poco peor');
  verificar(precioDeVenta(p) > (() => { const obras = club.obras; delete club.obras; const v = precioDeVenta(p); club.obras = obras; return v; })(), 'al vender, lo que está en obra cuenta como terminado');
  const vista = vistaDelClub(p).local;
  verificar(vista.obras.length === 2 && vista.avisoDeObra && vista.catalogo.find((m) => m.id === 'vestuario').enObra, 'la pantalla dice qué está en obra');
  avanzarObras(club, hoy); avanzarObras(club, hoy);
  verificar(club.mejoras.includes('pisoYLuces') && !club.mejoras.includes('vestuario') && !(calidadDelLocal(club)?.fisico < 1), 'a las 2 semanas está el piso');
  avanzarObras(club, hoy);
  verificar(club.mejoras.includes('vestuario') && !club.obras, 'a las 3, el vestuario');

  p.club.caja.saldo = 400e6; p.entrenador.prestigio = 50; p.economia.saldo = 400e6; club.mejoras.push('gimnasio');
  verificar(abrirElCentro(p, 'elite').ok && !club.altoRendimiento && obrasDelClub(club)[0].quedan === 12, 'el centro tarda 12 semanas');
  verificar(/en obra/.test(abrirElCentro(p, 'elite').motivo) && /obra grande/.test(empezarMejora(p, 'cantina').motivo), 'y mientras no se abre otro ni otra obra grande');
  for (let i = 0; i < 12; i++) avanzarObras(club, hoy);
  verificar(club.altoRendimiento?.entrenador.tipo === 'elite' && !club.obras, 'al terminar abre con el entrenador elegido');

  const { p: q, club: cq } = dueñoConClub(semilla + 4);
  cq.mesas = 3; q.club.administrador = true; q.club.caja.saldo = 40e6;
  cq.profes = [{ id: 'a', nombre: 'Uno', nivel: 40, cupo: 12 }, { id: 'b', nombre: 'Dos', nivel: 40, cupo: 12 }];
  const r = aplicarDecisionesDelClub(q, { contratar: [50], despedir: ['a'] }, () => true);
  verificar(r.hechos.includes('despido') && r.hechos.includes('contrato') && cq.profes.length === 2 && !cq.profes.some((x) => x.id === 'a'), 'con el plantel completo se cambia un profe en la misma semana');
  empezarMejora(q, 'lanzabolas'); cq.mesas = 8; empezarMejora(q, 'vestuario');
  verificar(salirDelClub(q, 'vender').ok && cq.mejoras.includes('vestuario') && !cq.obras, 'el comprador recibe la obra terminada');
}
console.log(errores === 0 ? '\nTodo bien: errores 0' : `\nHay problemas: errores ${errores}`);

process.exit(errores === 0 ? 0 : 1);
