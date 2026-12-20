// Revisión del local del club propio (v0.71): el catálogo de mejoras con nombre, las mesas de torneo, comprar y vender (con
// lo que recupera la caja y los socios que se van del cupo), financiar con el banco, la venta forzosa que hace el banco antes de
// la quiebra, el decisor automático, la migración del formato 19 al 20, el guardado y la vista de la API.
// Uso: node pruebas/revisiones/club-infraestructura.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
import { agregarMesas, subirMesasATorneo, instalarMejora } from '../../engine/club/inversiones.js';
import { venderMesas, venderMejora, ventaForzosa, mesasQueSePuedenVender } from '../../engine/club/venta.js';
import { aplicarDecisionesDelClub } from '../../engine/club/decisiones.js';
import { sociosDelClub, cupoDeSocios, sociosQueSobranCon, atractivoDelClub } from '../../engine/club/socios.js';
import { gastosFijosDelClub, margenDelClub } from '../../engine/club/caja.js';
import { atractivoDelLocal, mantenimientoDelLocal, topeDeMejoras, costoDeMejora, costoDeMesaNueva, recuperoDeMesa, recuperoDeMejora } from '../../engine/club/local.js';
import { pesos } from '../../engine/economia/cuenta.js';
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
  p.club.caja.saldo = caja;
  return { p, club: p.mundo.clubes.find((c) => c.id === p.club.clubId) };
}
const clubDeLaPartida = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);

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
const hechos = aplicarDecisionesDelClub(d, { mejorar: ['vestuario', 'cantina'], mesasDeTorneo: 2, venderMesas: 1, venderMejoras: [] }, () => true);
verificar(cd.mejoras.length === 2 && cd.mesasDeTorneo === 2 && cd.mesas === 7 && hechos.hechos.includes('mejora') && hechos.hechos.includes('ventaDeMesas'), `una semana de decisiones: ${hechos.hechos.join(', ')}`);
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
const nueva = migrar(structuredClone(vieja), 19, 20, MIGRACIONES);
verificar(nueva.mundo.clubes[0].mejoras.join() === 'vestuario,pisoYLuces' && nueva.mundo.clubes[1].mejoras.length === 0 && nueva.mundo.clubes[2].mejoras.join() === 'vestuario,pisoYLuces,estacionamiento', 'las mejoras genéricas pasan a las tres primeras del catálogo');
verificar(nueva.mundo.clubes[0].mesasDeTorneo === 0 && nueva.mundo.clubes[3].mejoras === undefined && nueva.mundo.clubes[3].mesasDeTorneo === undefined, 'los clubes con mejoras ganan mesas de torneo y los que nunca fueron de nadie no se tocan');
verificar(VERSION_PARTIDA === 20 && nueva.version === 20, 'el formato es el 20');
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

console.log(errores === 0 ? '\nTodo bien: errores 0' : `\nHay problemas: errores ${errores}`);
process.exit(errores === 0 ? 0 : 1);
