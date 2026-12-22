// Revisión del detalle de los partidos en vivo (v0.91.0): simple, intermedio y táctico, y los ajustes por tipo de partido. engine/partido/intencion.js,
// data/intenciones.js, api/ajustes.js y api/decisionesEnVivo.js.
// Uso: node pruebas/revisiones/detalle-del-partido.js [semilla] [partidos]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que jugar en simple no rinda menos que en táctico, que cada intención haga lo que dice sin que ninguna
// arruine el partido, qué se ve en cada detalle, que cada tipo de partido use lo suyo y que guardar a mitad de un partido en simple lo retome igual.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido } from '../../engine/partido/partido.js';
import { crearDecisorIA, crearPerfilTactico } from '../../engine/partido/ia.js';
import { efectividadDeRecepcion, efectividadDeGolpe } from '../../engine/partido/efectividad.js';
import { ajusteDeRango, descubiertoPorZona } from '../../engine/partido/posicion.js';
import { SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO, ZONAS } from '../../data/golpes.js';
import { INTENCIONES, TEXTOS_DE_INTENCION } from '../../data/intenciones.js';
import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { CLAVES_ATRIBUTOS } from '../../data/atributos.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const PARTIDOS = argumento(1, 1500);
const FASES = { saque: 'elegirSaque', recepcion: 'elegirRecepcion', tercera: 'elegirTercera', peloteo: 'elegirPeloteo' };
const GOLPES = { saque: SAQUES_DETALLADOS, recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };

console.log(`1. Cuánto rinde cada forma de jugar (${PARTIDOS} partidos por caso)`);
{
  const jugador = (azar, estilo, usuario, cambios = {}) => {
    const j = crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 99, estilo, sexo: 'm' });
    for (const c of CLAVES_ATRIBUTOS) j.atributos[c] = 60 + (cambios[c] ?? 0);
    Object.assign(j.estado, { energia: 80, animo: 65, estres: 20, cansancio: 10, ritmo: 50, lesion: null });
    if (usuario) { j.esNpc = false; j.cruces = {}; }
    return j;
  };
  const afinidad = (fase, clave, sit) => (fase === 'recepcion' ? efectividadDeRecepcion(clave, sit.pelotaQueLlega) : efectividadDeGolpe(clave, sit.pelotaQueLlega) + ajusteDeRango(clave, sit.posicion));
  const formas = {
    // Lee la pelota: ataca la fácil, asegura la difícil y con las demás mueve al rival.
    'simple leyendo la pelota': (fase, sit) => { const d = sit.pelotaQueLlega?.calidad; return { intencion: d < 0.35 ? 'atacar' : d > 0.55 ? 'asegurar' : 'mover' }; },
    ...Object.fromEntries(Object.keys(INTENCIONES).map((intencion) => [`simple, siempre ${intencion}`, () => ({ intencion })])),
    // Una persona que usa las ayudas: cualquiera de los golpes que dicen "buena" (si no hay, de los "normal") y casi siempre a la zona más descubierta.
    'táctico con las ayudas': (fase, sit, azar) => {
      const todos = Object.keys(GOLPES[fase]);
      const de = (desde) => todos.filter((clave) => afinidad(fase, clave, sit) >= desde);
      const { buena, mala } = PARTIDO_EN_VIVO.condicionDeUso;
      const golpes = fase === 'saque' ? todos : [de(buena), de(mala), todos].find((g) => g.length);
      const d = descubiertoPorZona(sit.posicionRival);
      return { tipo: azar.elegir(golpes), zona: azar.chance(0.75) ? ZONAS.reduce((m, z) => (d[z] > d[m] ? z : m)) : azar.elegir(ZONAS) };
    },
  };
  const gana = (forma, [estilo, cambios], fases) => {
    let ganados = 0;
    for (let n = 0; n < PARTIDOS; n++) {
      const azar = crearAzar(3000 + n);
      const [u, r] = [jugador(azar, estilo, true, cambios), jugador(azar, 'allround', false)];
      u.perfilTactico = crearPerfilTactico(u, azar);
      const ia = crearDecisorIA(u, u.perfilTactico, 'equilibrado', azar);
      const decisor = { tipo: 'usuario', cambiarPlan: ia.cambiarPlan, planActual: ia.planActual };
      for (const [fase, elegir] of Object.entries(FASES)) {
        decisor[elegir] = (sit) => {
          if (!fases.includes(fase)) return ia[elegir](sit);
          const e = formas[forma](fase, sit, azar);
          return e.intencion ? ia[elegir]({ ...sit, intencion: e.intencion, golpeAconsejado: null }) : e;
        };
      }
      const soyA = n % 2 === 0;
      const x = jugarPartido(soyA ? { jugadorA: u, jugadorB: r, decisorA: decisor, azar } : { jugadorA: r, jugadorB: u, decisorB: decisor, azar });
      if ((x.ganador === 0) === soyA) ganados += 1;
    }
    return (100 * ganados) / PARTIDOS;
  };
  const casos = { parejo: ['allround', {}], atacante: ['atacante', { derecha: 12, reves: 12, bloqueo: -12, defensa: -12 }], defensor: ['defensor', { derecha: -10, reves: -10, bloqueo: 12, defensa: 12 }] };
  const margen = 300 / Math.sqrt(PARTIDOS) * 0.5;
  for (const intervencion of ['clave', 'todo']) {
    const { fases } = PARTIDO_EN_VIVO.intervenciones[intervencion];
    const tabla = Object.fromEntries(Object.entries(casos).map(([nombre, caso]) => [nombre, Object.fromEntries(Object.keys(formas).map((f) => [f, gana(f, caso, fases)]))]));
    for (const [nombre, t] of Object.entries(tabla)) console.log(`       ${intervencion}, ${nombre}: ${Object.entries(t).map(([f, v]) => `${f} ${v.toFixed(1)}`).join(' · ')}`);
    const todas = Object.values(tabla);
    const media = (f) => todas.reduce((s, t) => s + t[f], 0) / todas.length;
    const [simple, tactico] = [media('simple leyendo la pelota'), media('táctico con las ayudas')];
    verificar(Math.abs(simple - tactico) < 4 + margen / 2, `${intervencion}: en simple se gana lo mismo que en táctico (${simple.toFixed(1)} contra ${tactico.toFixed(1)})`);
    const fijas = Object.keys(INTENCIONES).map((i) => media(`simple, siempre ${i}`));
    verificar(Math.max(...fijas) - Math.min(...fijas) < 12 && simple > Math.max(...fijas) - 3, `${intervencion}: ninguna intención arruina el partido y elegir según la pelota rinde como la mejor (${fijas.map((v) => v.toFixed(1)).join(', ')})`);
  }
}

console.log('\n2. Qué hace cada intención');
{
  const azar = crearAzar(5);
  const [u, r] = [0, 1].map(() => crearJugador({ azar, edad: 22, nivelBase: 60, techoMedio: 90, estilo: 'allround', sexo: 'm' }));
  const ia = crearDecisorIA(u, crearPerfilTactico(u, azar), 'equilibrado', azar);
  const ctx = () => ({ balance: { golpes: { saque: {}, recepcion: {}, tercera: {}, peloteo: {} }, zonas: {}, total: { g: 0, p: 0 }, unidad: 1 }, observaciones: { cuenta: { recepciones: 0, peloteos: 0 }, golpes: { recepciones: {}, peloteos: {} } } });
  const pelota = { efecto: 'topeado', intensidad: 0.4, velocidad: 0.5, altura: 'media', profundidad: 'media', zona: 'derecha', calidad: 0.4 };
  const sit = { propio: u, rival: r, ctxPropio: ctx(), ctxRival: ctx(), marcador: [3, 3], dificultad: 0.4, detallado: true, pelotaQueLlega: pelota, posicion: { distancia: 0.3, lateral: 0, equilibrio: 1 }, posicionRival: { distancia: 0.3, lateral: 0.8, equilibrio: 1 }, golpeAconsejado: null };
  const muestra = (op, elegir = 'elegirPeloteo', golpes = PELOTEO_DETALLADO) => {
    const salen = Array.from({ length: 3000 }, () => ia[elegir]({ ...sit, ...op }));
    return { riesgo: salen.reduce((s, e) => s + golpes[e.tipo].riesgo, 0) / salen.length, alReves: salen.filter((e) => e.zona === 'reves').length / salen.length, de: (tipo) => salen.filter((e) => e.tipo === tipo).length };
  };
  const [atacar, asegurar, mover] = Object.keys(INTENCIONES).map((intencion) => muestra({ intencion }));
  verificar(atacar.riesgo > mover.riesgo && mover.riesgo > asegurar.riesgo, `atacar arriesga más que mover y mover más que asegurar (${[atacar, mover, asegurar].map((m) => m.riesgo.toFixed(2)).join(' > ')})`);
  verificar(mover.alReves === 1 && atacar.alReves < 1, 'mover la manda siempre al hueco');
  const saque = { pelotaQueLlega: undefined, intencion: 'asegurar' };
  verificar(muestra({ ...saque, golpeAconsejado: 'tomahawk' }, 'elegirSaque', SAQUES_DETALLADOS).de('tomahawk') > muestra(saque, 'elegirSaque', SAQUES_DETALLADOS).de('tomahawk') * 1.15, 'el golpe que aconsejó el profe sale más seguido');
  verificar(Object.keys(FASES).every((f) => Object.keys(INTENCIONES).every((i) => TEXTOS_DE_INTENCION[f][i])), 'cada intención tiene su texto en cada golpe');
}

/** Juega la semana del Abierto con esos ajustes y devuelve los frenos de los partidos en vivo. */
const semana = async (ajustes, op = {}) => {
  const juego = await comun.empezar(comun.enElAbierto({ semilla }), { verificar, ajustes: { doblesEnVivo: false, ...ajustes }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'] } });
  return { juego, ...(await comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar, jugar: () => true, ...op })) };
};
const delGolpe = (vistos) => vistos.filter((f) => FASES[f.datos?.decision?.tipo]);

console.log('\n3. Qué se ve en cada detalle');
{
  const corta = { hasta: (f, v) => v.length === 60 };
  const ver = async (detalle) => delGolpe((await semana({ intervencion: 'todo', ...(detalle ? { detalle } : {}) }, corta)).vistos);
  const [simple, intermedio, tactico, porDefecto] = [await ver('simple'), await ver('intermedio'), await ver('tactico'), await ver(null)];
  const de = (f) => f.datos.decision;
  const claves = Object.keys(INTENCIONES).map((i) => `intencion:${i}`).join();
  verificar(simple.length > 30 && simple.every((f) => f.opciones.map((o) => o.clave).join() === `${claves},simular` && de(f).elecciones.intenciones.every((i) => i.nombre && i.texto) && !de(f).elecciones.golpes), 'simple: solo las tres intenciones, con su texto');
  const ayudas = (f) => JSON.stringify([de(f).elecciones, f.opciones]).match(/condicion|afinidad|descubierto|enRango/) || de(f).situacion.posicion || de(f).situacion.pelotaQueLlega;
  verificar([...simple, ...intermedio].every((f) => !ayudas(f)), 'simple e intermedio no traen las ayudas');
  verificar(intermedio.every((f) => de(f).elecciones.golpes.length >= 5 && de(f).elecciones.zonas.length === 3), 'intermedio: golpe y zona');
  verificar(JSON.stringify(porDefecto.map(de)) === JSON.stringify(intermedio.map(de)), 'es el de por defecto');
  const conPelota = tactico.filter((f) => de(f).tipo !== 'saque');
  verificar(tactico.every((f) => ayudas(f)) && conPelota.every((f) => de(f).elecciones.golpes.every((g) => g.condicion) && de(f).situacion.pelotaQueLlega.texto) && tactico.every((f) => de(f).elecciones.zonas.every((z) => z.descubierto >= 0)), `táctico: además la pelota, las posiciones y cómo queda cada golpe ("${conPelota[0] && de(conPelota[0]).situacion.pelotaQueLlega.texto}")`);
  verificar([...simple, ...intermedio, ...tactico].every((f) => de(f).situacion.puntoEnCurso && f.datos.partido.puntosNuevos.every((p) => p.golpes.every((g) => g.posicion))), 'lo que hace falta para animar llega en los tres');
  verificar(!/undefined|NaN/.test(JSON.stringify([simple, intermedio, tactico])), 'sin valores rotos');
}

console.log('\n4. Por tipo de partido');
{
  const tipos = PARTIDO_EN_VIVO.tiposDePartido;
  const eventos = Object.values(tipos).flatMap((t) => t.eventos);
  verificar(new Set(eventos).size === eventos.length && PARTIDO_EN_VIVO.importantes.every((e) => eventos.includes(e)) && eventos.every((e) => TIPOS_EVENTO[e] || PARTIDO_EN_VIVO.importantes.includes(e)), 'cada evento está en un solo tipo, y los importantes están todos');
  const juego = crearJuego({ autoguardar: false });
  const ajustar = (x) => juego.enviar({ tipo: 'ajustes', ...x });
  const de = (r, clave) => r.ajustes.tiposDePartido.find((t) => t.clave === clave);
  const inicial = ajustar({});
  verificar(inicial.ajustes.detalle === 'intermedio' && inicial.ajustes.detalles.map((d) => d.clave).join() === 'simple,intermedio,tactico' && inicial.ajustes.detalles.every((d) => d.nombre && d.texto) && inicial.ajustes.tiposDePartido.length === Object.keys(tipos).length && inicial.ajustes.tiposDePartido.every((t) => t.nombre && t.detalle === null && t.intervencion === null), 'los ajustes listan los detalles y los tipos, sin nada propio al empezar');
  let r = ajustar({ porTipoDePartido: { seleccion: { detalle: 'tactico', intervencion: 'todo' }, equipos: { detalle: 'simple' } } });
  verificar(de(r, 'seleccion').detalle === 'tactico' && de(r, 'seleccion').intervencion === 'todo' && de(r, 'equipos').detalle === 'simple' && de(r, 'circuito').detalle === null, 'cada tipo guarda lo suyo');
  r = ajustar({ porTipoDePartido: { seleccion: { detalle: null }, equipos: null } });
  verificar(de(r, 'seleccion').detalle === null && de(r, 'seleccion').intervencion === 'todo' && de(r, 'equipos').detalle === null, 'con null vuelve a lo general, sin tocar lo demás');
  const malos = [{ detalle: 'raro' }, { porTipoDePartido: { nada: {} } }, { porTipoDePartido: { equipos: { detalle: 'raro' } } }, { porTipoDePartido: { equipos: { dificultad: 'facil' } } }, { porTipoDePartido: 'x' }, { detalle: 'simple', intervencion: 'rara' }];
  verificar(malos.every((m) => !ajustar(m).ok) && ajustar({}).ajustes.detalle === 'intermedio', 'lo que no existe da error y no cambia nada');
  const corta = { hasta: (f, v) => v.length === 25 };
  const { juego: enJuego, vistos } = await semana({ detalle: 'tactico', intervencion: 'clave', porTipoDePartido: { nacionales: { detalle: 'simple', intervencion: 'todo' }, equipos: { detalle: 'intermedio' } } }, corta);
  verificar(delGolpe(vistos).every((f) => f.datos.decision.elecciones.intenciones) && vistos.some((f) => f.datos.decision.tipo === 'peloteo') && vistos.filter((f) => f.datos?.partido).every((f) => f.datos.partido.detalle === 'simple' && f.datos.partido.intervencion === 'todo' && f.datos.partido.tipoDePartido === 'nacionales'), 'en el Abierto valen los de los nacionales, y el freno lo dice');
  verificar(!(await enJuego.enviar({ tipo: 'ajustes', detalle: 'simple' })).ok && !(await enJuego.enviar({ tipo: 'ajustes', porTipoDePartido: { nacionales: null } })).ok, 'no se cambia con un partido a medias');
  const otro = await semana({ detalle: 'tactico', porTipoDePartido: { equipos: { detalle: 'simple' } } }, corta);
  verificar(delGolpe(otro.vistos).every((f) => f.datos.partido.detalle === 'tactico' && f.datos.decision.elecciones.golpes), 'y sin nada propio, los generales');
}

console.log('\n5. Un partido entero en simple');
{
  const claro = (r) => JSON.stringify([r.terminados.map((t) => [t.rival, t.sets]), r.puntos.length]);
  const ajustes = { detalle: 'simple' };
  const [a, b] = [await semana(ajustes), await semana(ajustes)];
  verificar(a.terminados.length > 0 && a.estado.freno == null && claro(a) === claro(b), `se juega entero y las mismas respuestas dan lo mismo (${a.terminados.length} partidos)`);
  await comun.guardarYRetomar('un dobles en simple', comun.enElAbierto({ semilla }), { verificar, ajustes: { ...ajustes, doblesEnVivo: true }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'], dobles: true }, donde: (f, v) => comun.esDobles(f) && v.length > 60 && f.datos.decision.tipo === 'tercera' });
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
