// Revisión del plan táctico del usuario para los partidos que no decide en vivo (v0.90.0): engine/carrera/planTactico.js, api/vistas/planTactico.js y los
// planes de data/golpes.js.
// Uso: node pruebas/revisiones/plan-tactico.js [semilla] [partidos]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que ningún plan domine ni arruine un partido, que buscar el lado flojo sirva, que sin plan todo
// dé igual que antes, que el plan llegue a todos los partidos (singles, dobles y series, con cualquier dificultad y al simular uno en vivo), que el del profe sea
// el mismo consejo de los partidos en vivo, y el historial, la pantalla y el guardado.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { balancePorPlan } from '../../engine/carrera/planTactico.js';
import { jugarLosDelUsuario } from '../../engine/carrera/partidosDelUsuario.js';
import { consejoDePartido } from '../../engine/carrera/consejos.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const PARTIDOS = argumento(1, 3000);
const { copia } = comun;
const CLAVES = Object.keys(PLANES_TACTICOS);
const DOBLES_DEL_ABIERTO = { clave: 'abiertoRepublica', categorias: ['tc'], dobles: true };

console.log(`1. Cuánto pesa cada plan (${PARTIDOS} partidos por caso)`);
{
  const jugador = (azar, estilo, usuario, cambios = {}) => {
    const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo, sexo: 'm' });
    for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = 60 + (cambios[c] ?? 0);
    Object.assign(j.estado, { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null });
    if (usuario) { j.esNpc = false; j.cruces = {}; }
    return j;
  };
  const gana = (plan, { mio = {}, suyo = {}, estilo = 'allround' }, partidos = PARTIDOS) => {
    let ganados = 0;
    for (let n = 0; n < partidos; n++) {
      const azar = crearAzar(3000 + n);
      const [u, r] = [jugador(azar, estilo, true, mio), jugador(azar, 'allround', false, suyo)];
      const soyA = n % 2 === 0;
      const x = jugarPartido(soyA ? { jugadorA: u, jugadorB: r, planA: plan, azar } : { jugadorA: r, jugadorB: u, planB: plan, azar });
      if ((x.ganador === 0) === soyA) ganados += 1;
    }
    return (100 * ganados) / partidos;
  };
  const casos = {
    parejo: {}, 'ataca bien': { estilo: 'atacante', mio: { derecha: 12, reves: 12, bloqueo: -12, defensa: -12 } }, 'ataca mal': { estilo: 'defensor', mio: { derecha: -10, reves: -10, bloqueo: 12, defensa: 12 } },
    'rival de revés flojo': { suyo: { reves: -15 } }, 'rival de derecha floja': { suyo: { derecha: -15 } },
  };
  const tabla = {};
  for (const [nombre, caso] of Object.entries(casos)) {
    tabla[nombre] = Object.fromEntries(CLAVES.map((c) => [c, gana(c, caso)]));
    console.log(`       ${nombre}: ${CLAVES.map((c) => `${c} ${tabla[nombre][c].toFixed(1)}`).join(', ')}`);
  }
  const margen = 300 / Math.sqrt(PARTIDOS) * 0.5; // tres desvíos de una diferencia, en puntos, con las mismas semillas
  verificar(Object.values(tabla).every((t) => CLAVES.every((c) => Math.abs(t[c] - t.equilibrado) < 3 + margen)), 'ninguno cambia un partido por completo: a lo sumo unos puntos');
  const [reves, derecha] = [tabla['rival de revés flojo'], tabla['rival de derecha floja']];
  verificar(reves.atacarReves > reves.atacarDerecha && derecha.atacarDerecha > derecha.atacarReves, 'conviene buscar el lado flojo');
  const mejores = Object.values(tabla).map((t) => CLAVES.reduce((m, c) => (t[c] > t[m] ? c : m)));
  // Con 9.000 partidos por caso los dos de lado rinden cerca de 1 punto más que los otros; con menos, cuál de los demás queda primero en un caso lo decide el azar.
  verificar(new Set(mejores).size >= 2, `ninguno es el mejor en todos los casos (${mejores.join(', ')})`);
  // Contra el equilibrado la diferencia es de menos de un punto y no se distingue; lo que se elige de verdad es ir al frente o cuidarse, y ahí se nota (con cuatro veces más partidos).
  const loQueRinde = (caso) => gana('agresivo', casos[caso], 4 * PARTIDOS) - gana('seguro', casos[caso], 4 * PARTIDOS); const [bien, mal] = ['ataca bien', 'ataca mal'].map(loQueRinde);
  verificar(bien > mal, `ir al frente en vez de cuidarse le rinde más a quien ataca bien (${bien.toFixed(1)}) que a quien ataca mal (${mal.toFixed(1)})`);
}

console.log('\n2. A qué partidos llega');
{
  const p = comun.figura({ semilla });
  const rival = p.mundo.jugadores.find((j) => j.sexo === 'm' && j.edad > 18);
  const sinPlan = jugarLosDelUsuario(p, (a, b, info) => { verificar(!('plan' in info), 'sin plan, a los partidos en vivo no les llega ninguno'); return null; })(rival, p.usuario, { mejorDe: 5 });
  verificar(!('planDelUsuario' in sinPlan), 'y el resultado tampoco lo dice');
  for (const plan of CLAVES) {
    p.usuario.planTactico = plan;
    const vistos = [];
    const jugar = jugarLosDelUsuario(p, (a, b, info) => { vistos.push(info.plan); return null; });
    const r = jugar(rival, p.usuario, { mejorDe: 5 });
    if (r.planDelUsuario !== plan || vistos[0] !== plan) verificar(false, `el plan ${plan} no llegó`);
  }
  p.usuario.planTactico = 'agresivo';
  const [x, y] = [copia(p), copia(p)];
  let losBancos; jugarLosDelUsuario(p, (a, b, info) => { losBancos = info.bancos; return null; })(p.usuario, rival, { mejorDe: 5 });
  const uno = jugarLosDelUsuario(x, null)(x.usuario, x.mundo.jugadores.find((j) => j.id === rival.id), { mejorDe: 5 });
  const otro = jugarPartido({ jugadorA: y.usuario, jugadorB: y.mundo.jugadores.find((j) => j.id === rival.id), azar: y.azar, mejorDe: 5, planA: 'agresivo', bancos: losBancos });
  verificar(JSON.stringify(uno.sets) === JSON.stringify(otro.sets), 'es el partido del motor con ese plan de su lado');
  verificar(jugarLosDelUsuario(p, null)(rival, p.mundo.jugadores.find((j) => j !== rival), {}) === null, 'los partidos de los demás no se tocan');
  p.usuario.planTactico = 'profe';
  const cien = p.mundo.jugadores.filter((j) => j.sexo === 'm' && j.edad > 18).slice(0, 60);
  const planes = cien.map((r) => [jugarLosDelUsuario(p, null)(p.usuario, r, { mejorDe: 3 }).planDelUsuario, r]);
  p.usuario.planTactico = undefined;
  const antes = JSON.stringify(p.azar.obtenerEstado());
  verificar(new Set(planes.map(([plan]) => plan)).size >= 3 && JSON.stringify(p.azar.obtenerEstado()) === antes, `el del profe cambia según el rival (${[...new Set(planes.map(([plan]) => plan))].join(', ')})`);
  verificar(cien.every((r) => consejoDePartido(p, p.usuario, r).plan), 'y es el consejo que da en los partidos en vivo');
}

console.log('\n3. Una semana entera, con el historial');
{
  const semana = async (plan, ajustes = {}) => {
    const juego = await comun.empezar(comun.enElAbierto({ semilla }), { verificar, ajustes: { partidosEnVivo: 'ninguno', ...ajustes }, inscripcion: DOBLES_DEL_ABIERTO });
    if (plan !== undefined) { const r = await juego.enviar({ tipo: 'elegirPlanTactico', plan }); if (!r.ok) verificar(false, r.motivo); }
    await comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar });
    const { torneos } = (await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos;
    return { juego, partidos: torneos.flatMap((t) => t.partidos ?? []) };
  };
  const sinPlan = await semana(undefined);
  const resultados = (s) => JSON.stringify(s.partidos.map((x) => [x.ronda, x.sets]));
  verificar(sinPlan.partidos.length > 4 && sinPlan.partidos.every((x) => x.plan === null) && !('planTactico' in sinPlan.juego._partida().usuario), 'sin plan, el historial no dice ninguno');
  verificar(resultados(await semana(null)) === resultados(sinPlan) && resultados(await semana('equilibrado')) === resultados(sinPlan), 'y sale igual que con el equilibrado');
  const agresivo = await semana('agresivo');
  const modalidades = new Set(agresivo.partidos.map((x) => x.modalidad));
  verificar(agresivo.partidos.every((x) => x.wo || x.plan?.clave === 'agresivo') && modalidades.size === 2 && resultados(agresivo) !== resultados(sinPlan), `con plan, cada partido lo dice (${agresivo.partidos.length}, ${[...modalidades].join(' y ')})`);
  verificar(resultados(await semana('agresivo', { dificultad: 'dificil' })) !== resultados(await semana(null, { dificultad: 'dificil' })), 'también vale con otra dificultad');
  const v = (await agresivo.juego.enviar({ tipo: 'ver', pantalla: 'planTactico' })).datos;
  const suyo = v.planes.find((x) => x.clave === 'agresivo');
  verificar(v.elegido === 'agresivo' && v.planes.length === CLAVES.length && v.planes.every((x) => x.nombre && x.texto) && suyo.ganados + suyo.perdidos === agresivo.partidos.filter((x) => !x.wo).length && v.delProfe.disponible && !/undefined/.test(JSON.stringify(v)), `la pantalla cuenta cómo le fue (${suyo.ganados} a ${suyo.perdidos})`);
  const delProfe = await semana('profe');
  verificar(delProfe.partidos.every((x) => x.wo || x.plan) && new Set(delProfe.partidos.map((x) => x.plan?.clave)).size > 1, `con el profe, el de cada rival (${[...new Set(delProfe.partidos.map((x) => x.plan?.nombre))].join(', ')})`);
  const { juego } = agresivo;
  verificar(!(await juego.enviar({ tipo: 'elegirPlanTactico', plan: 'inventado' })).ok && !(await juego.enviar({ tipo: 'elegirPlanTactico' })).ok && (await juego.enviar({ tipo: 'elegirPlanTactico', plan: null })).ok, 'un plan que no existe da error, y se puede sacar');
  const cargada = crearJuego({ partida: copia(delProfe.juego._partida()), autoguardar: false });
  verificar((await cargada.enviar({ tipo: 'ver', pantalla: 'planTactico' })).datos.elegido === 'profe', 'queda guardado');
  verificar(Object.values(balancePorPlan(sinPlan.juego._partida())).every((b) => !b.ganados && !b.perdidos), 'los partidos sin plan no cuentan para ninguno');
}

console.log('\n4. En los partidos en vivo');
{
  const armar = async (plan) => {
    const juego = await comun.empezar(comun.enElAbierto({ semilla }), { verificar, inscripcion: DOBLES_DEL_ABIERTO });
    if (plan) await juego.enviar({ tipo: 'elegirPlanTactico', plan });
    return juego;
  };
  const historial = async (juego) => (await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' })).datos.torneos.flatMap((t) => t.partidos ?? []).filter((x) => !x.wo);
  const juego = await armar('seguro');
  const { vistos } = await comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar, jugar: () => false });
  verificar(vistos.every((f) => f.datos.partido.planPropio.clave === 'seguro') && (await historial(juego)).every((x) => x.plan.clave === 'seguro'), 'si lo simula desde el principio, sale con su plan de base');
  const otro = await armar('seguro');
  let { estado } = await otro.enviar({ tipo: 'continuar' });
  while (estado.freno) estado = (await otro.enviar({ tipo: 'responder', freno: estado.freno.id, clave: estado.freno.datos?.decision?.tipo === 'plan' ? 'plan:atacarReves' : estado.freno.porDefecto })).estado;
  verificar((await historial(otro)).every((x) => x.plan.clave === 'atacarReves'), 'si en el partido elige otro, vale ese');
  await comun.guardarYRetomar('un partido con el plan de base', (() => { const p = comun.enElAbierto({ semilla }); p.usuario.planTactico = 'agresivo'; return p; })(), {
    verificar, inscripcion: DOBLES_DEL_ABIERTO, donde: (f, v) => f.tipo === 'partidoEnVivo' && v.length === 30,
  });
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
