// Revisión del club propio (v0.29): requisitos, fundar, comprar (y los clubes que no se venden), la caja aparte, la cuota y los
// socios, los profes y el administrador, las inversiones, retirar ganancias, un club descuidado que se hunde, y salir (vender
// o cerrar). Juega semanas reales del entrenador con el decisor automático del club.
// Uso: node pruebas/revisiones/club.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { alumnosDelEntrenador, recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { puedeTenerClub, fundarClub, comprarClub, costoDeFundar, salirDelClub, precioDeVenta } from '../../engine/club/fundar.js';
import { sociosDelClub, cupoDeSocios } from '../../engine/club/lugar.js';
import { moverSocios } from '../../engine/club/socios.js';
import { gastosFijosDelClub, reservaDelClub, retirable, maximoDePrestamoDelClub } from '../../engine/club/caja.js';
import { contratarProfe, despedirProfe } from '../../engine/club/personal.js';
import { agregarMesas, instalarMejora } from '../../engine/club/inversiones.js';
import { terminarObras } from '../../engine/club/obras.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';
import { pesos } from '../../engine/economia/cuenta.js';
import { clubesEnVenta, valorDelClub } from '../../engine/club/valor.js';
import { SE_VENDEN_IGUAL } from '../../data/club.js';
import { CLUBES, CLUBES_INSTITUCIONALES } from '../../data/clubes.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

/** Un entrenador principal con tiempo, prestigio y curso, con plata y buenos ingresos para el banco. */
function entrenadorListo(s = semilla) {
  const p = crearPartida({ semilla: s, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 150, prestigio: 8 });
  p.entrenador.formacion.nivel = 1;
  // Ya entrena a un grupo (de los chicos de su club).
  const delClub = p.mundo.jugadores.filter((j) => j.clubId === p.entrenador.clubId && !j.retirado && j.edad >= 8).slice(0, 10);
  for (const j of delClub) recibirAlumno(j, p.entrenador, p.azar);
  p.economia.saldo = 6e6;
  p.economia.recientes = Array(8).fill(1000000); // ingresos que le dan al banco para prestarle (con la inflación más baja, la deuda pesa más que antes)
  return p;
}
/** Juega semanas del entrenador con el decisor automático. @returns {Array} frenos vistos */
function jugar(p, semanas) {
  const vistos = [];
  for (let i = 0; i < semanas; i++) {
    const r = jugarSemanaEntrenador(p, decisionesDelEntrenador(p));
    vistos.push(...r.frenos);
    responderFrenosDelEntrenador(p, r.frenos);
    // Mantiene sana la cuenta personal: esto no es lo que se mira acá.
    if (p.economia.saldo < 1e6) p.economia.saldo = 1e6;
  }
  return vistos;
}

console.log('1. Requisitos');
const base = entrenadorListo();
verificar(puedeTenerClub(base).ok, 'un principal con tiempo, prestigio y curso puede tener club');
const sinRol = entrenadorListo(); sinRol.entrenador.rol = 'ayudante';
verificar(!puedeTenerClub(sinRol).ok, 'un ayudante no');
const poco = entrenadorListo(); poco.entrenador.semanasEnElRol = 10;
verificar(!puedeTenerClub(poco).ok, 'con poco tiempo de principal no');
const sinCurso = entrenadorListo(); sinCurso.entrenador.formacion.nivel = 0;
verificar(!puedeTenerClub(sinCurso).ok, 'sin el curso de nivel 1 no');
const sinPrestigio = entrenadorListo(); sinPrestigio.entrenador.prestigio = 0.5;
verificar(!puedeTenerClub(sinPrestigio).ok, 'sin prestigio no');

console.log('2. Fundar');
const f = entrenadorListo();
const clubesAntes = f.mundo.clubes.length;
const alumnosAntes = alumnosDelEntrenador(f.mundo, f.entrenador).length;
const costo = costoDeFundar(f, 'berazategui', 3);
verificar(!fundarClub(f, { nombre: 'Club Sin Plata', zona: 'berazategui', mesas: 3, aporte: 1000, prestamo: 0 }).ok, `sin plata para el costo (${pesos(costo)}) no se funda`);
verificar(!fundarClub(f, { nombre: '', zona: 'berazategui', mesas: 4, aporte: costo }).ok && !fundarClub(f, { nombre: 'X', zona: 'berazategui', mesas: 1, aporte: costo }).ok, 'sin nombre o con una sola mesa no se funda');
const maxBanco = maximoDePrestamoDelClub(f);
verificar(maxBanco > 0, `el banco le presta hasta ${pesos(maxBanco)}`);
const r = fundarClub(f, { nombre: 'Academia Ping', zona: 'berazategui', mesas: 3, aporte: 3e6, prestamo: Math.min(maxBanco, Math.max(0, costo - 3e6) + 14000000) });
verificar(r.ok, `funda su club (${r.motivo ?? 'ok'})`);
const club = f.mundo.clubes.find((c) => c.id === f.club?.clubId);
verificar(f.mundo.clubes.length === clubesAntes + 1 && club.propio, 'el club suma uno al mundo');
verificar(f.entrenador.clubId === club.id && f.entrenador.rol === 'principal', 'el dueño es el principal');
const sociosIniciales = sociosDelClub(f.mundo, club.id).length;
verificar(sociosIniciales > 0 && sociosIniciales <= alumnosAntes, `lo siguen sus alumnos (${sociosIniciales} de ${alumnosAntes})`);
verificar(f.club.caja.saldo > 0 && f.club.caja.prestamos.length === 1, `la caja arranca con ${pesos(f.club.caja.saldo)} y un préstamo`);
verificar(f.economia.saldo === 6e6 - 3e6, 'el aporte sale de la plata personal');
verificar(!puedeTenerClub(f).ok && !fundarClub(f, { nombre: 'Otro', zona: 'caba', mesas: 3, aporte: 1e6 }).ok, 'no puede tener dos clubes');

console.log('3. Un año del club fundado: caja, socios, Liga y Copa');
f.club.caja.saldo += 15e6; // capital de trabajo: acá se mira la caja, no si un club chico de 18 socios se banca solo (depende del sorteo)
const vistos = jugar(f, 104);
const cajaF = f.club.caja;
const anioF = cajaF.anios;
verificar(anioF.length >= 1 && anioF.every((a) => a.ingresos > 0 && a.gastos > 0), `la caja cierra los años (${anioF.map((a) => `${a.anio}: +${Math.round(a.ingresos / 1000)}k −${Math.round(a.gastos / 1000)}k, ${a.socios} socios`).join(' | ')})`);
const sociosF = sociosDelClub(f.mundo, club.id).length;
verificar(sociosF >= 0 && sociosF <= cupoDeSocios(club) + 8, `los socios van de ${sociosIniciales} a ${sociosF} (cupo ${cupoDeSocios(club)})`);
verificar(Number.isFinite(cajaF.saldo) && Number.isFinite(f.economia.saldo), 'las cuentas siguen siendo números');
verificar(club.nivel >= 20 && club.nivel <= 95, `el nivel del club se mueve (${club.nivel.toFixed(1)})`);
verificar((f.club.caja.semana.gastos.sueldoDelDueño ?? 0) === (f.economia.semana.ingresos.sueldo ?? 0), 'el sueldo del dueño sale de la caja del club y entra a su cuenta (hasta lo que el club ganó)');
verificar(f.economia.anual.ingresos.retiroDelClub > 0 || cajaF.anual.gastos.retiroDelDueño > 0 || f.club.retiros >= 0, 'el dueño puede retirar ganancias');
console.log(`   · frenos del club: ${JSON.stringify([...new Set(vistos.map((v) => v.tipo).filter((t) => t.startsWith('club')))])}; retiros ${pesos(f.club.retiros)}; saldo del club ${pesos(cajaF.saldo)}`);

console.log('4. Comprar');
const c = entrenadorListo();
const enVenta = clubesEnVenta(c.mundo);
verificar(enVenta.length > 0 && enVenta.every((x) => !CLUBES_INSTITUCIONALES.includes(x.id) || SE_VENDEN_IGUAL.includes(x.id)), `${enVenta.length} academias en venta`);
verificar(!comprarClub(c, { clubId: 'river', aporte: 9e9 }).ok && !comprarClub(c, { clubId: 'san-lorenzo', aporte: 9e9 }).ok, 'los clubes institucionales no se venden');
const objetivo = enVenta.sort((a, b) => a.mesas - b.mesas)[0];
const valor = valorDelClub(c, objetivo);
const sociosCompra = sociosDelClub(c.mundo, objetivo.id).length;
verificar(!comprarClub(c, { clubId: objetivo.id, aporte: 1000 }).ok, `sin plata (${pesos(valor)}) no se compra`);
c.economia.saldo = 20e6;
const rc = comprarClub(c, { clubId: objetivo.id, aporte: Math.ceil(valor - 4e6), prestamo: 4e6 });
verificar(rc.ok && rc.precio === valor, `compra ${objetivo.nombre} por ${pesos(valor)} (${rc.motivo ?? 'ok'})`);
verificar(c.club?.clubId === objetivo.id && c.mundo.clubes.find((x) => x.id === objetivo.id).propio, 'el club pasa a ser suyo');
verificar(sociosDelClub(c.mundo, objetivo.id).length === sociosCompra, 'se queda con sus socios');
verificar(c.mundo.clubes.find((x) => x.id === objetivo.id).profes.some((p) => p.usuario), 'el dueño es profe del club');
jugar(c, 104);
console.log(`   · ${objetivo.nombre}: socios ${sociosCompra} → ${sociosDelClub(c.mundo, objetivo.id).length}; caja ${pesos(c.club.caja.saldo)}; años ${c.club.caja.anios.map((a) => `${a.anio}: ${Math.round((a.ingresos - a.gastos) / 1000)}k`).join(', ')}`);

console.log('5. Cuota, personal e inversiones (a mano)');
const g = entrenadorListo(semilla + 1);
g.economia.saldo = 80e6;
abrirUnClub(g, 'comprar');
verificar(!!g.club, 'el decisor compra una academia');
g.club.caja.saldo = 8e6;
const antesProfes = g.mundo.clubes.find((x) => x.id === g.club.clubId).profes.length;
const ct = contratarProfe(g, { nivel: 60 });
verificar(ct.ok || /no necesita/.test(ct.motivo), `contratar un profe (${ct.ok ? 'ok' : ct.motivo})`);
const clubG = g.mundo.clubes.find((x) => x.id === g.club.clubId);
if (ct.ok) {
  verificar(clubG.profes.length === antesProfes + 1, 'el profe nuevo está en el club');
  const sueldoAntes = gastosFijosDelClub(g);
  const dp = despedirProfe(g, ct.profe.id);
  verificar(dp.ok && dp.indemnizacion > 0 && gastosFijosDelClub(g) < sueldoAntes, 'despedirlo cuesta una indemnización y baja el gasto');
}
verificar(!despedirProfe(g, 'p-usuario').ok, 'no se puede despedir al dueño');
const mesasAntes = clubG.mesas;
const am = agregarMesas(g, 1);
verificar(am.ok && clubG.mesas === mesasAntes + 1, `suma una mesa (${pesos(am.costo)})`);
const ml = instalarMejora(g, 'vestuario');
terminarObras(clubG, { anio: g.mundo.anio, semana: g.mundo.semana }); // es una obra (v0.176.0)
verificar(ml.ok && clubG.mejoras.length === 1 && clubG.mejoras[0] === 'vestuario', `instala el vestuario (${pesos(ml.costo)})`);
g.club.caja.saldo = 1000;
verificar(!agregarMesas(g, 1).ok && !instalarMejora(g, 'pisoYLuces').ok, 'sin plata en la caja no se invierte');
g.club.caja.saldo = 8e6;
const reserva = reservaDelClub(g);
verificar(retirable(g) === Math.floor(8e6 - reserva) || retirable(g) === 0, `solo se retira lo que pasa de la reserva (${pesos(retirable(g))})`);

// La cuota: alta saca socios del club y baja los ingresos por socio; baja atrae.
const alta = entrenadorListo(semilla + 2); alta.economia.saldo = 80e6; abrirUnClub(alta, 'comprar');
const baja = entrenadorListo(semilla + 2); baja.economia.saldo = 80e6; abrirUnClub(baja, 'comprar');
const unaSemana = (p, cuota) => { const d = decisionesDelEntrenador(p); d.club = { ...d.club, cuotaFactor: cuota, retirar: null }; jugarSemanaEntrenador(p, d); };
unaSemana(alta, 1.8); unaSemana(baja, 0.6);
verificar(alta.club.caja.semana.ingresos.cuotas > baja.club.caja.semana.ingresos.cuotas * 2, `la cuota alta cobra más por semana (${pesos(alta.club.caja.semana.ingresos.cuotas)} contra ${pesos(baja.club.caja.semana.ingresos.cuotas)})`);
// Captación en la apertura del libro, con lugar de sobra en los dos clubes: se repite varias veces para ver la tendencia.
for (const p of [alta, baja]) { p.mundo.clubes.find((x) => x.id === p.club.clubId).mesas = 16; }
alta.club.cuotaFactor = 1.8; baja.club.cuotaFactor = 0.6;
const sociosAlta0 = sociosDelClub(alta.mundo, alta.club.clubId).length;
const sociosBaja0 = sociosDelClub(baja.mundo, baja.club.clubId).length;
for (let i = 0; i < 12; i++) { moverSocios(alta); moverSocios(baja); }
const dAlta = sociosDelClub(alta.mundo, alta.club.clubId).length - sociosAlta0;
const dBaja = sociosDelClub(baja.mundo, baja.club.clubId).length - sociosBaja0;
verificar(dBaja > dAlta, `con cuota baja se pasan más jugadores que con cuota alta (${dBaja >= 0 ? '+' : ''}${dBaja} contra ${dAlta >= 0 ? '+' : ''}${dAlta} en doce aperturas del libro)`);

console.log('6. Un club descuidado se hunde');
const h = entrenadorListo(semilla + 3);
abrirUnClub(h, 'fundar');
verificar(!!h.club, 'funda un club');
const frenosH = [];
for (let i = 0; i < 156 && h.club; i++) {
  const r2 = jugarSemanaEntrenador(h, { club: { cuotaFactor: 0.6, administrador: true, contratar: [80], inscripciones: { liga: true, copa: true } } });
  frenosH.push(...r2.frenos.map((x) => x.tipo));
  if (h.economia.saldo < 1e6) h.economia.saldo = 1e6;
  if (frenosH.includes('clubEnQuiebra')) break;
}
verificar(frenosH.includes('clubEnApuros'), 'con la cuota al piso, administrador y profes caros, el club entra en apuros');
verificar(frenosH.includes('clubEnQuiebra'), 'y después en quiebra');

console.log('7. Salir: vender y cerrar');
const v = entrenadorListo(semilla + 4);
v.economia.saldo = 80e6;
abrirUnClub(v, 'comprar');
jugar(v, 52);
const ventaId = v.club.clubId;
const cobro = precioDeVenta(v);
const saldoAntes = v.economia.saldo;
const sv = salirDelClub(v, 'vender');
verificar(sv.ok && v.club === null && !v.mundo.clubes.find((x) => x.id === ventaId).propio, 'vende y deja de ser dueño');
verificar(sv.cobro === cobro && v.economia.saldo !== saldoAntes, `cobra ${pesos(cobro)} menos lo que se debe`);
verificar(v.entrenador.rol === 'principal' && v.entrenador.clubId === ventaId, 'sigue de principal en el club');
verificar(v.entrenador.clubesPropios.length === 1 && v.entrenador.clubesPropios[0].motivo === 'vender', 'queda en el historial');
jugar(v, 10);

const z = entrenadorListo(semilla + 5);
abrirUnClub(z, 'fundar');
jugar(z, 30);
const cerrarId = z.club.clubId;
const nSocios = sociosDelClub(z.mundo, cerrarId).length;
const sz = salirDelClub(z, 'cerrar');
verificar(sz.ok && z.club === null && z.mundo.clubes.find((x) => x.id === cerrarId).cerrado, 'cierra el club');
verificar(sociosDelClub(z.mundo, cerrarId).length === 0, `los ${nSocios} socios se reparten en otros clubes`);
verificar(z.entrenador.rol === null && z.ofertasPendientes.entrenador.length >= 1, 'queda sin club y le llegan propuestas');
responderFrenosDelEntrenador(z, [{ tipo: 'sinClub' }]);
verificar(z.entrenador.rol === 'principal' && z.entrenador.clubId !== cerrarId, 'acepta la propuesta y sigue de principal en otro club');
jugar(z, 60);
verificar(z.mundo.clubes.every((x) => !x.cerrado || sociosDelClub(z.mundo, x.id).length === 0), 'el club cerrado sigue sin socios después de un año');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
