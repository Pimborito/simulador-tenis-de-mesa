// Revisión del minuto que pide el profe (v0.141.0, engine/partido/minuto.js y data/minuto.js).
// Mira: (1) qué tan bien ve cada profe y cuándo hace falta parar, (2) en los partidos, que uno bueno lo guarde para cuando sirve y uno flojo lo gaste peor, que haya uno por lado y que
// sin bancos todo dé igual, (3) cómo sale el jugador según el carácter y lo nervioso que estaba, (4) que ayude sin arrasar, (5) la semana del usuario y los partidos en vivo.
// Uso: node pruebas/revisiones/minuto.js [partidos por caso]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { cuantoHaceFalta, hacerElMinuto, loQueEscribe, ojoDelProfe, pasarUnPunto } from '../../engine/partido/minuto.js';
import { jugarLosDelUsuario } from '../../engine/carrera/partidosDelUsuario.js';
import { clubDe } from '../../engine/mundo.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { crearJuego } from '../../api/juego.js';
import { MINUTO, TEXTOS_DEL_MINUTO } from '../../data/minuto.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PARTIDOS = argumento(0, 3000);
const profe = (nivel, caracter = 'equilibrado', especialidad = 'tecnica', relacion = 60) => ({ nivel, caracter, especialidad, relacion });
const jugador = (azar, cambios = {}, estres = 30) => {
  const j = crearJugador({ azar, edad: 22, nivelBase: 62, techoMedio: 95, estilo: 'allround', sexo: 'm' }); for (const a of CLAVES_ATRIBUTOS) j.atributos[a] = 62 + (cambios[a] ?? 0); j.estado.estres = estres; return j;
};

console.log('1. Lo que ve el profe');
{
  const vista = (marcador, racha, setsGanados = [1, 1]) => cuantoHaceFalta({ marcador, racha, setsGanados, setsParaGanar: 3 });
  verificar(ojoDelProfe(profe(85)) > ojoDelProfe(profe(55)) && ojoDelProfe(profe(55)) > ojoDelProfe(profe(30)), 'el de más nivel ve mejor');
  verificar(ojoDelProfe(profe(55, 'equilibrado', 'tactica')) > ojoDelProfe(profe(55)) && ojoDelProfe(profe(55, 'equilibrado', 'tecnica', 95)) > ojoDelProfe(profe(55, 'equilibrado', 'tecnica', 10)), 'también el táctico y el que lo conoce hace mucho');
  verificar(vista([4, 7], -4) > vista([4, 7], -1) && vista([4, 7], -4) > vista([7, 7], 0), 'hace falta parar una racha del rival');
  verificar(vista([6, 9], -3, [1, 2]) > vista([6, 9], -3, [2, 0]), 'más si con ese set se va el partido');
  verificar(vista([2, 9], -4) < vista([5, 8], -4) && vista([8, 5], 4) < 0, 'pero no con el set perdido ni cuando viene ganando los puntos');
}

console.log(`\n2. Cuándo lo pide (${PARTIDOS} partidos por caso)`);
const correr = (bancos, { estres = 30, decidirElMinuto } = {}) => {
  const r = { gana: 0, pide: 0, abajo: 0, mal: 0, primero: 0, bienElPlan: 0, delRival: 0, deMas: false, sale: {} };
  for (let i = 0; i < PARTIDOS; i++) {
    const azar = crearAzar(3000 + i); const u = Object.assign(jugador(azar, {}, estres), { esNpc: false, cruces: {} }); const rival = jugador(azar, { reves: -8, derecha: 4 });
    const x = jugarPartido({ jugadorA: u, jugadorB: rival, azar, mejorDe: 5, bancos, decidirElMinuto }); if (x.ganador === 0) r.gana += 100 / PARTIDOS;
    const mios = (x.minutos ?? []).filter((m) => m.lado === 0); const suyos = (x.minutos ?? []).filter((m) => m.lado === 1); if (mios.length > 1 || suyos.length > 1) r.deMas = true; r.delRival += suyos.length;
    if (!mios.length) continue;
    const [m] = mios; const abajo = m.marcador[1] - m.marcador[0]; r.pide += 1; r.abajo += abajo >= 2 && abajo < 6; r.mal += abajo <= 0; r.primero += m.set === 1; r.bienElPlan += m.plan === 'atacarReves'; r.sale[m.sale] = (r.sale[m.sale] ?? 0) + 1;
  }
  return { ...r, ...Object.fromEntries(['abajo', 'mal', 'primero', 'bienElPlan'].map((k) => [k, r[k] / r.pide])) };
};
const pct = (x) => `${Math.round(x * 100)} %`;
const sin = correr(null); const bueno = correr([profe(88), null]); const flojo = correr([profe(32), null]);
{
  console.log(`       bueno: lo pide en ${pct(bueno.pide / PARTIDOS)} de los partidos, ${pct(bueno.abajo)} abajo y a tiro, ${pct(bueno.primero)} en el primer set, ${pct(bueno.bienElPlan)} con el plan que va`);
  console.log(`       flojo: lo pide en ${pct(flojo.pide / PARTIDOS)} de los partidos, ${pct(flojo.abajo)} abajo y a tiro, ${pct(flojo.primero)} en el primer set, ${pct(flojo.bienElPlan)} con el plan que va`);
  verificar(bueno.abajo > flojo.abajo + 0.1 && bueno.mal < flojo.mal / 2, 'uno bueno lo guarda para cuando hace falta y uno flojo lo pide más veces de gusto');
  verificar(bueno.primero < flojo.primero - 0.1, 'el flojo lo gasta más temprano');
  verificar(bueno.pide < PARTIDOS && bueno.bienElPlan > 0.85 && flojo.bienElPlan < 0.4, 'a veces ni lo pide, y lo que dice uno bueno acierta mucho más');
  const [los2] = [correr([profe(60), profe(60)])]; verificar(!los2.deMas && los2.delRival > PARTIDOS * 0.5, 'cada lado tiene uno solo, y el rival también lo pide');
  const uno = (op) => { const azar = crearAzar(77); const u = Object.assign(jugador(azar), { esNpc: false, cruces: {} }); return JSON.stringify(jugarPartido({ jugadorA: u, jugadorB: jugador(azar), azar, mejorDe: 5, ...op }).sets); };
  verificar(uno({}) === uno({ bancos: null }) && jugarPartido({ jugadorA: jugador(crearAzar(1)), jugadorB: jugador(crearAzar(2)), azar: crearAzar(3) }).minutos === undefined, 'sin profes en el banco no hay minuto y el partido es el de siempre');
}

console.log('\n3. Cómo sale');
{
  const sale = (caracter, estres, momento = { racha: -3, seJuegaAlgo: false }, nivel = 80) => {
    const azar = crearAzar(5); const propio = { jugador: jugador(azar, {}, estres), ctx: {} }; const rival = { jugador: jugador(azar), ctx: {} };
    return { ...hacerElMinuto(profe(nivel, caracter), { ...propio, decisor: { planActual: () => 'equilibrado' } }, rival, momento, azar), ctx: propio.ctx, rival: rival.ctx };
  };
  verificar(sale('contenedor', 75).ctx.minuto.nervios < sale('equilibrado', 75).ctx.minuto.nervios && sale('equilibrado', 75).ctx.minuto.nervios < 0 && sale('exigente', 75).ctx.minuto.nervios > 0, 'nervioso: el contenedor lo calma mucho, el equilibrado algo y el exigente lo aprieta');
  verificar(sale('exigente', 10).ctx.minuto.empuje > sale('equilibrado', 10).ctx.minuto.empuje && sale('equilibrado', 10).ctx.minuto.empuje > sale('contenedor', 10).ctx.minuto.empuje, 'tranquilo: el exigente es el que más empuja');
  verificar([['contenedor', 75, 'tranquilo'], ['exigente', 75, 'apretado'], ['exigente', 10, 'conEmpuje']].every(([c, e, como]) => sale(c, e).sale === como) && sale('equilibrado', 10, { racha: 4, seJuegaAlgo: false }).sale === 'frio', 'y lo dice');
  verificar(sale('contenedor', 75, undefined, 90).ctx.minuto.nervios < sale('contenedor', 75, undefined, 25).ctx.minuto.nervios, 'uno mejor lo calma más');
  verificar(sale('equilibrado', 30).rival.minuto.empuje < 0 && !sale('equilibrado', 30, { racha: 0, seJuegaAlgo: false }).rival.minuto, 'al rival que venía de racha lo enfría, y si no, no le hace nada');
  const { ctx } = sale('exigente', 10); for (let i = 0; i < MINUTO.dura; i++) pasarUnPunto(ctx); verificar(!ctx.minuto, `se pasa después de ${MINUTO.dura} puntos`);
  const escrito = Object.keys(MINUTO.sale).flatMap((caracter) => ['nervioso', 'tranquilo'].flatMap((estaba) => [...Object.keys(TEXTOS_DEL_MINUTO.ve)].map((plan) => loQueEscribe({ caracter, estaba, plan, venia: 'otro' }))));
  verificar(escrito.every((r) => r.length === 3 && r.every(Boolean)) && loQueEscribe({ caracter: 'exigente', estaba: 'nervioso', plan: 'seguro', venia: 'seguro' })[1] === TEXTOS_DEL_MINUTO.sigue[1], 'siempre tiene algo escrito para decir, y si el plan es el que traía, que siga');
}

console.log('\n4. Ayuda sin arrasar');
{
  const igual = () => ({ plan: null }); // sin el cambio de plan: solo lo que le hace al ánimo, que es lo que le queda a quien decide todos los golpes
  const [nervioso, calmado, apretado] = [correr(null, { estres: 70 }), correr([profe(88, 'contenedor'), null], { estres: 70, decidirElMinuto: igual }), correr([profe(32, 'exigente'), null], { estres: 70, decidirElMinuto: igual })];
  console.log(`       gana: sin minuto ${sin.gana.toFixed(1)}, con uno bueno ${bueno.gana.toFixed(1)}, con uno flojo ${flojo.gana.toFixed(1)} · nervioso: sin minuto ${nervioso.gana.toFixed(1)}, lo calman ${calmado.gana.toFixed(1)}, lo aprietan ${apretado.gana.toFixed(1)}`);
  const margen = 150 / Math.sqrt(PARTIDOS); // tres desvíos de una diferencia
  verificar(bueno.gana > sin.gana - margen / 2 && bueno.gana < sin.gana + 5 + margen, 'uno bueno ayuda algunos puntos y no decide el partido');
  verificar(Math.abs(flojo.gana - sin.gana) < 3 + margen, 'uno flojo casi no cambia nada');
  verificar(calmado.gana > apretado.gana, 'a un nervioso le va mejor si lo calman que si lo aprietan');
}

console.log('\n5. En la semana y en vivo');
{
  const p = comun.figura({ semilla: 5 }); const vistos = []; const rival = p.mundo.jugadores.find((j) => j.sexo === 'm' && j.edad > 18 && clubDe(p.mundo, j)?.profes.length === 1);
  const jugar = jugarLosDelUsuario(p, (a, b, info) => { vistos.push(info.bancos); return null; });
  const r = jugar(rival, p.usuario, { mejorDe: 5 }); jugar({ ...structuredClone(rival), id: 'afuera', clubId: null, profeId: null }, p.usuario, { mejorDe: 5 });
  const [suyo] = clubDe(p.mundo, rival).profes;
  verificar(r.minutos && vistos[0][0].nivel === suyo.nivel && vistos[0][0].caracter === suyo.caracter && vistos[0][1].nivel > 0, 'en el banco está el profe de cada uno');
  verificar(vistos[1][0].nivel >= MINUTO.deAfuera.nivelMinimo && vistos[1][0].caracter === 'equilibrado', 'al de afuera lo acompaña uno que va con su nivel');
  p.usuario.clubId = null; jugar(rival, p.usuario, { mejorDe: 5 }); verificar(vistos[2][1] === null, 'sin club no hay quien lo pida');

  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() }); let suyos = 0, delRival = 0, iguales = 0, retomado = null;
  for (let semilla = 3; semilla < 9 && (!suyos || !delRival || retomado === null); semilla++) {
    const juego = await comun.empezar(comun.enElAbierto({ semilla }), { verificar, ajustes: { intervencion: 'plan', doblesEnVivo: false }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'] }, guardado });
    let { estado } = await juego.enviar({ tipo: 'continuar' });
    while (estado.freno) {
      const f = estado.freno; const d = f.datos?.decision; delRival += (f.datos?.partido?.puntosNuevos ?? []).filter((x) => x.minuto?.quien === 'rival').length;
      if (d?.tipo === 'minuto') {
        const { minuto } = d.situacion; suyos += 1; if (minuto.quien === 'usuario' && minuto.renglones.length === 3 && minuto.sale.texto && f.datos.partido.puntosNuevos.at(-1).minuto?.quien === 'usuario' && f.opciones.some((o) => o.clave === 'minuto:igual')) iguales += 1;
        if (retomado === null) {
          await juego.enviar({ tipo: 'guardar', ranura: 'manual1' }); const otro = crearJuego({ guardado, autoguardar: false }); const vuelta = await otro.enviar({ tipo: 'cargar', ranura: 'manual1' });
          retomado = vuelta.ok && vuelta.estado.freno?.datos.decision.tipo === 'minuto' && JSON.stringify(vuelta.estado.freno.datos.decision) === JSON.stringify(d);
        }
      }
      const clave = f.tipo !== 'partidoEnVivo' ? 'porDefecto' : f.opciones[0].clave; const respuesta = await juego.enviar({ tipo: 'responder', freno: f.id, clave }); if (!respuesta.ok) { verificar(false, respuesta.motivo); break; }
      delRival += (respuesta.partidoTerminado?.puntosNuevos ?? []).filter((x) => x.minuto?.quien === 'rival').length; estado = respuesta.estado;
    }
  }
  verificar(suyos > 0 && iguales === suyos, `en vivo, el partido se frena con lo que escribe el profe (${suyos})`);
  verificar(delRival > 0, `y cuando lo pide el rival, el punto lo dice (${delRival})`);
  verificar(retomado, 'guardar en medio del minuto y volver a abrir sigue en el mismo lugar');
}

console.log(`\nerrores ${errores}`);
