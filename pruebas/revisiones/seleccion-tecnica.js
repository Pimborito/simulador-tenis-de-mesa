// Revisión del técnico de la Selección (v0.34): la oferta y el cargo, lo que ve de los jugadores, la convocatoria al selectivo,
// la alineación del torneo (orden, parejas y equipo), la evaluación de la federación (medallas, aviso y despido), el sueldo,
// el legado y el guardado. Juega un año de la etapa entrenador con el decisor automático.
// Uso: node pruebas/revisiones/seleccion-tecnica.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, decisionesDelTecnico, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import {
  categoriasQuePuedeDirigir, ofertaDeSeleccion, aceptarSeleccion, rechazarSeleccion, dejarSeleccion, fichaDelJugador,
  candidatosDeLaSeleccion, integrantesDeSuSeleccion, proximosDeLaSeleccion, loQueEspera, evaluarTorneos, evaluarCircuito, contextoDelTecnico, sueldoDeSeleccion, resumenDeSeleccion,
} from '../../engine/entrenador/seleccionTecnica.js';
import { torneosDeAfueraDeLaSemana, jugarSemanaInternacional } from '../../engine/internacional/mundoExterior.js';
import { anotarResultados } from '../../engine/internacional/resultadosArgentinos.js';
import { observar } from '../../engine/entrenador/scouting.js';
import { delegacionParaElTorneo, jugadoresArgentinos } from '../../engine/internacional/seleccion.js';
import { armarFormacion } from '../../engine/equipos/capitan.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { revisarMetas } from '../../engine/metas.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { migrar } from '../../guardado/migraciones.js';
import { describirFreno } from '../../api/frenos.js';
import { vistaDelTecnico } from '../../api/vistas/tecnico.js';
import { VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { TECNICO } from '../../data/seleccionTecnica.js';
import { TORNEOS_CONTINENTALES } from '../../data/internacional/continentales.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

function principalListo(prestigio = 40, nivel = 3) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor', familia: 'media' });
  for (let s = 0; s < 3; s++) responderFrenos(p, jugarSemana(p, decisionesDeLaSemana(p)).frenos);
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  p.entrenador.formacion.nivel = nivel;
  p.entrenador.prestigio = prestigio;
  return p;
}
function semana(p, ajustar = null) {
  const decisiones = decisionesDelEntrenador(p);
  ajustar?.(decisiones);
  const r = jugarSemanaEntrenador(p, decisiones);
  responderFrenosDelEntrenador(p, r.frenos);
  return r;
}

console.log('1. La oferta y el cargo');
const sin = principalListo(0, 0);
verificar(categoriasQuePuedeDirigir(sin.entrenador).length === 0, 'sin curso ni prestigio no puede dirigir ninguna categoría');
const nivel2 = principalListo(10, 2);
const posibles2 = categoriasQuePuedeDirigir(nivel2.entrenador);
verificar(posibles2.includes('sub11') && posibles2.includes('sub15') && !posibles2.includes('sub19') && !posibles2.includes('mayores'), `con el curso 2 y prestigio 10: ${posibles2.join(', ')}`);
const p = principalListo();
verificar(categoriasQuePuedeDirigir(p.entrenador).length === 5, 'con el curso 3 y prestigio 40 puede dirigir las cinco');
const ayudante = principalListo();
ayudante.entrenador.rol = 'ayudante';
verificar(categoriasQuePuedeDirigir(ayudante.entrenador).length === 0, 'un ayudante no recibe la oferta');
let ofertas = 0;
for (let i = 0; i < 200; i++) if (ofertaDeSeleccion(p.azar, p.entrenador)) ofertas += 1;
verificar(ofertas > 20 && ofertas < 180, `la oferta sale a veces (${ofertas} de 200)`);
p.ofertasPendientes.seleccion = { categoria: 'sub15' };
aceptarSeleccion(p);
verificar(p.entrenador.tecnico?.categoria === 'sub15' && p.entrenador.cargosDeTecnico.length === 1 && p.ofertasPendientes.seleccion === null, 'aceptar deja el cargo, el historial y la oferta cerrada');
verificar(ofertaDeSeleccion(p.azar, p.entrenador) === null, 'quien ya dirige no recibe otra oferta');
let falla = false;
try { p.ofertasPendientes.seleccion = { categoria: 'sub11' }; aceptarSeleccion(p); } catch { falla = true; }
verificar(falla, 'no se puede dirigir dos categorías a la vez');
rechazarSeleccion(p);
verificar(p.ofertasPendientes.seleccion === null, 'rechazar cierra la oferta');

console.log('2. Lo que ve de los jugadores');
const candidatos = candidatosDeLaSeleccion(p, 'sub15-m', { siguienteAnio: true });
verificar(candidatos.length >= 8 && candidatos.every((c) => c.sexo === 'm' && c.edad <= 13), `candidatos de Sub-15 caballeros del año que viene: ${candidatos.length}, todos de 13 o menos`);
const todos = jugadoresArgentinos(p.mundo).filter((j) => j.sexo === 'm' && j.edad <= 13 && j.ratingFatm != null).slice(0, 20);
const error = (j) => Math.abs(fichaDelJugador(p.entrenador, j).nivel - nivelGeneral(j));
for (const j of todos) observar(p.entrenador, j, p.azar);
const errorUna = todos.reduce((s, j) => s + error(j), 0) / todos.length;
for (const j of todos) for (let i = 0; i < 7; i++) observar(p.entrenador, j, p.azar);
const errorOcho = todos.reduce((s, j) => s + error(j), 0) / todos.length;
verificar(errorOcho < errorUna || errorUna < 0.5, `el error del nivel baja con las miradas (${errorUna.toFixed(2)} → ${errorOcho.toFixed(2)})`);
verificar(fichaDelJugador(p.entrenador, todos[0]).potencial !== null && fichaDelJugador(p.entrenador, todos[0]).observaciones === 8, 'después de mirarlo ve su potencial y cuántas veces lo miró');

console.log('3. Alineación de la delegación');
const titulares = integrantesDeSuSeleccion(p, 'sub15-m');
verificar(titulares.length >= 4, `la selección Sub-15 caballeros tiene ${titulares.length} integrantes entre titulares y suplentes`);
const sinTecnico = delegacionParaElTorneo(p.mundo, { anio: p.mundo.anio, categorias: ['sub15'] })['sub15-m'];
const invertida = [...titulares].reverse().map((j) => j.id);
const conTecnico = delegacionParaElTorneo(p.mundo, { anio: p.mundo.anio, categorias: ['sub15'], tecnico: { categoria: 'sub15', alineaciones: { 'sub15-m': invertida } } })['sub15-m'];
const esperada = invertida.map((id) => titulares.find((j) => j.id === id)).filter((j) => !j.estado.lesion).slice(0, sinTecnico.length);
verificar(conTecnico.length === sinTecnico.length && conTecnico.every((j, i) => j === esperada[i]), 'la delegación va en el orden que puso (y sin lesionados)');
const otraCategoria = delegacionParaElTorneo(p.mundo, { anio: p.mundo.anio, categorias: ['sub15'], tecnico: { categoria: 'sub19', alineaciones: { 'sub15-m': invertida } } })['sub15-m'];
verificar(otraCategoria.every((j, i) => j === sinTecnico[i]), 'si dirige otra categoría, esta sigue como antes');
const lista = [...titulares];
const f = armarFormacion('olimpico', lista.slice(0, 4), { ordenFijo: true });
verificar(f.lugares.A === lista[0] && f.pareja[0] === lista[1] && f.pareja[1] === lista[2], 'en equipos, con orden fijo: A es el primero y la pareja de dobles el 2º y el 3º');
const g = armarFormacion('olimpico', lista.slice(0, 4));
verificar(g.lugares.A !== undefined, 'sin orden fijo sigue armando el capitán');

console.log('4. Un año con el decisor: convocatoria y torneo');
let selectivo = null;
let puestos = [];
let torneos = 0;
let aviso = null;
let guardaDelCampeon = 0;
for (let s = 0; s < 120 && (!selectivo || !torneos); s++) {
  const prox = proximosDeLaSeleccion(p);
  const elegidos = prox.convocatoria ? candidatosDeLaSeleccion(p, 'sub15-m', { siguienteAnio: true }).slice(-6).map((c) => c.id) : [];
  const r = semana(p, prox.convocatoria ? (d) => { d.tecnico = { convocatoria: { 'sub15-m': elegidos } }; } : null);
  if (prox.convocatoria) puestos = elegidos;
  const sel = r.mundo.selectivos.find((x) => x.categoria === 'sub15' && x.sexo === 'm');
  if (sel && !selectivo) selectivo = { sel, elegidos: puestos };
  const t = r.frenos.find((x) => x.tipo === 'seleccionTorneo');
  if (t) { torneos += 1; aviso = t; }
  if (r.frenos.some((x) => x.tipo === 'seleccionProxima')) guardaDelCampeon += 1;
  if (!p.entrenador.tecnico) break;
}
verificar(selectivo && selectivo.sel.delTecnico.length > 0 && selectivo.sel.delTecnico.every((id) => selectivo.elegidos.includes(id) && selectivo.sel.convocados.includes(id)),
  `el selectivo convocó a los que puso: ${selectivo?.sel.delTecnico.length ?? 0} de ${selectivo?.elegidos.length ?? 0}`);
verificar(selectivo && selectivo.sel.convocados.length <= 8, 'sin pasarse de los 8 convocados');
verificar(guardaDelCampeon >= 1, 'recibe el aviso de lo que viene (selectivo o torneo)');
if (torneos) {
  const t = p.entrenador.tecnico;
  verificar(t && t.torneos.length >= 1 && t.aprobacion >= 0 && t.aprobacion <= 100, `después del torneo queda evaluado (${aviso.torneo}: aprobación ${aviso.aprobacion})`);
  verificar(p.economia.saldo !== undefined && sueldoDeSeleccion(p.economia, p.entrenador) > 0, 'cobra sueldo de la federación');
} else console.log('   -- el año no llegó a un torneo continental de Sub-15 (se prueba con datos armados más abajo)');

console.log('5. Evaluación de la federación (datos armados)');
const q = principalListo();
q.ofertasPendientes.seleccion = { categoria: 'sub19' };
aceptarSeleccion(q);
const prestigioAntes = q.entrenador.prestigio;
const torneo = (llaves) => ({ clave: 'sudamericanoJuvenil', anio: 2030, nombre: 'Torneo de prueba', competencias: llaves.map((l, i) => ({ prueba: 'individual', categoria: 'sub19', sexo: 'm', nombre: `c${i}`, argentinos: l })) });
const sinMedallas = torneo([[{ ids: ['a'], nivel: 9, llave: 'A' }], [{ ids: ['b'], nivel: 5, llave: 'A' }]]);
const conMedallas = torneo([[{ ids: ['a'], nivel: 1, llave: 'A' }], [{ ids: ['b'], nivel: 2, llave: 'A' }], [{ ids: ['c'], nivel: 3, llave: 'B' }, { ids: ['d'], nivel: 3, llave: 'A' }]]);
const ajena = { clave: 'sudamericanoMayores', anio: 2030, nombre: 'Otra', competencias: [{ prueba: 'individual', categoria: 'mayores', sexo: 'm', nombre: 'm', argentinos: [{ ids: ['z'], nivel: 1, llave: 'A' }] }] };
verificar(evaluarTorneos(q, [ajena]).length === 0 && q.entrenador.tecnico.torneos.length === 0, 'un torneo de otra categoría no lo evalúa');
const f1 = evaluarTorneos(q, [conMedallas]);
verificar(f1[0]?.medallas.oro === 1 && f1[0].medallas.plata === 1 && f1[0].medallas.bronce === 1 && q.entrenador.medallasDeSeleccion.oro === 1, 'cuenta las medallas de la llave A (no las de la B)');
verificar(q.entrenador.tecnico.aprobacion > TECNICO.aprobacion.inicial && q.entrenador.prestigio > prestigioAntes, 'con medallas sube la aprobación y el prestigio');
let ultimo = [];
const tipos = new Set();
for (let i = 0; i < 12 && q.entrenador.tecnico; i++) { ultimo = evaluarTorneos(q, [sinMedallas]); ultimo.forEach((x) => tipos.add(x.tipo)); }
verificar(tipos.has('seleccionAviso') && tipos.has('seleccionDespido') && q.entrenador.tecnico === null, 'sin medallas, primero lo avisan y después lo echan');
const cargo = q.entrenador.cargosDeTecnico.at(-1);
verificar(cargo.motivo === 'despido' && cargo.hasta.anio === q.mundo.anio, 'el cargo queda en el historial con el motivo');
verificar(sueldoDeSeleccion(q.economia, q.entrenador) === 0, 'sin cargo no cobra de la federación');

{
  const w = principalListo();
  const { mundo } = w;
  const cfg = TECNICO.aprobacion;
  const clave = 'panamericanoMayores';
  const base = cfg.esperado.mayores[clave];
  mundo.internacional.resultadosArgentinos = {};
  const jugado = (anio, nivel) => ({ clave, anio, nombre: `Panamericano ${anio}`, competencias: [1, 2].map((i) => ({ prueba: 'individual', categoria: 'mayores', sexo: 'm', nombre: `c${i}`, argentinos: [{ ids: ['a'], nivel, llave: 'A' }] })) });
  const jugar = (anio, nivel) => anotarResultados(mundo.internacional.resultadosArgentinos, jugado(anio, nivel));
  verificar(Object.entries(TECNICO.categorias).every(([c]) => Object.entries(TORNEOS_CONTINENTALES).every(([k, t]) => t.categorias.includes(c) === (cfg.esperado[c][k] > 0))), 'cada categoría tiene su punto de partida en cada torneo que juega, y en ninguno más');
  verificar(Math.abs(loQueEspera(mundo, clave, 'mayores') - base) < 1e-9, 'sin ediciones jugadas, espera el punto de partida');
  jugar(2030, 1);
  verificar(Math.abs(loQueEspera(mundo, clave, 'mayores', 2030) - base) < 1e-9 && loQueEspera(mundo, clave, 'mayores', 2031) > base, 'un buen torneo no se cuenta para evaluarse a sí mismo, pero sube lo que se espera en el próximo');
  for (let a = 2031; a < 2045; a++) jugar(a, 1);
  const alto = loQueEspera(mundo, clave, 'mayores');
  verificar(alto < 3 && alto > 2 && mundo.internacional.resultadosArgentinos[clave].mayores.length === cfg.ediciones + 1, `con todo oro espera ${alto.toFixed(2)} de 3 y guarda solo las últimas ${cfg.ediciones + 1} ediciones`);
  verificar(Math.abs(loQueEspera(mundo, 'sudamericanoMayores', 'mayores') - cfg.esperado.mayores.sudamericanoMayores) < 1e-9, 'lo de un torneo no cambia lo que se espera en otro');
  for (let a = 2045; a < 2055; a++) jugar(a, 9);
  verificar(loQueEspera(mundo, clave, 'mayores') < base, 'con una camada floja, espera menos que al principio');
  const migrada = migrar({ mundo: { internacional: { continentales: [jugado(2027, 2)] } } }, 24, 25);
  verificar(migrada.mundo.internacional.resultadosArgentinos[clave].mayores[0].puntos === 2, 'una partida del formato 24 saca los resultados de los torneos que tiene guardados');
  const v = vistaDelTecnico(w);
  const espera = v.categorias.find((c) => c.clave === 'mayores').espera;
  verificar(espera.length === 4 && espera.every((e) => e.nombre && e.puntos >= 0 && e.competencias >= 5 && !/NaN|undefined/.test(e.texto)), `la pantalla dice qué se espera en cada torneo: ${espera.map((e) => `${e.nombre}, ${e.texto}`).join(' | ')}`);
  const [f] = evaluarTorneos((() => { w.ofertasPendientes.seleccion = { categoria: 'mayores' }; aceptarSeleccion(w); return w; })(), [jugado(2055, 1)]);
  const texto = describirFreno(w, f).publico;
  verificar(/2 de oro\. Son 6 puntos y la federación esperaba \d+\. Aprobación: \d+\./.test(texto.texto) && w.entrenador.tecnico.aprobacion <= 50 + (cfg.inicial + cfg.maximaDiferencia * cfg.pesoDeLaDiferencia - 50) * (1 - cfg.vueltaAlPromedioPorTorneo) + 1e-9, `el aviso lo cuenta: ${texto.texto}`);
}

console.log('6. Legado y metas');
const r2 = principalListo();
r2.ofertasPendientes.seleccion = { categoria: 'mayores' };
aceptarSeleccion(r2);
evaluarTorneos(r2, [{ clave: 'panamericanoMayores', anio: 2030, nombre: 'Panamericano', competencias: [1, 2, 3].map((i) => ({ prueba: 'individual', categoria: 'mayores', sexo: 'm', nombre: `c${i}`, argentinos: [{ ids: [`a${i}`], nivel: 1, llave: 'A' }] })) }]);
const metas = revisarMetas(r2).flatMap((f) => f.metas.map((m) => m.id));
verificar(['tecnicoDeSeleccion', 'medallaConLaSeleccion', 'orosConLaSeleccion', 'tecnicoDeMayores'].every((id) => metas.includes(id)), `las metas de la Selección se cumplen (${metas.filter((id) => /Seleccion|Mayores/.test(id)).join(', ')})`);
r2.usuario.edad = 66;
const resumen = resumenDeSeleccion(r2.entrenador);
verificar(resumen.cargos === 1 && resumen.medallas.oro === 3 && resumen.mayores === 1, 'el resumen cuenta cargos, medallas y Mayores');
const antes = r2.entrenador.prestigio;
const salida = retirarseDeEntrenador(r2);
const vida = r2.vidas[0];
verificar(salida.ok && r2.entrenador.tecnico === null && vida.entrenador.seleccion.medallas.oro === 3 && vida.entrenador.seleccion.categorias[0].motivo === 'retiro', 'al retirarse deja el cargo y el legado guarda sus medallas');
verificar(antes > 0 && vida.puntaje > 0, `el puntaje del legado (${vida.puntaje}) suma las medallas`);

console.log('8. El circuito de afuera (v0.35)');
{
  const q = principalListo();
  q.ofertasPendientes.seleccion = { categoria: 'mayores' };
  aceptarSeleccion(q);
  const { mundo } = q;
  // El torneo de afuera de Mayores más cercano (Mundial, Juegos o WTT), con una alineación armada por el técnico.
  let semanaDelTorneo = null;
  for (let sem = 1; sem <= 52 && !semanaDelTorneo; sem++) {
    const t = torneosDeAfueraDeLaSemana(mundo.anio, sem).find((x) => !x.juvenil && !x.porSeleccion);
    if (t) semanaDelTorneo = { sem, t };
  }
  verificar(Boolean(semanaDelTorneo), 'hay torneos de afuera para Mayores en el año');
  if (semanaDelTorneo) {
    const { sem, t } = semanaDelTorneo;
    const todos = candidatosDeLaSeleccion(q, 'mayores-m').map((c) => c.id);
    const mios = todos.slice(-3);
    mundo.semana = sem;
    const decidido = decisionesDelTecnico(q);
    verificar(decidido.anotar[t.id]?.length > 0 && decidido.anotar[t.id].length <= 16, `el decisor arma la lista de viaje a ${t.nombre} (${decidido.anotar[t.id]?.length ?? 0})`);
    q.entrenador.tecnico.viajes[t.id] = { anio: mundo.anio, ids: mios };
    const ctx = contextoDelTecnico(q.entrenador, mundo.anio);
    verificar(ctx.viajes[t.id]?.length === 3, 'la lista de viaje de este año llega al mundo');
    verificar(Object.keys(contextoDelTecnico(q.entrenador, mundo.anio + 1).viajes).length === 0, 'la del año anterior no vale');
    const azar = mundo.azar ?? q.azar;
    const jugados = jugarSemanaInternacional(mundo, azar, { anio: mundo.anio, semana: sem, tecnico: ctx });
    const suyo = jugados.filter((c) => c.tipo === t.tipo && c.lista === 'mayores' && c.sexo === 'm');
    const idsEnCuadros = suyo.flatMap((c) => c.argentinos.map((a) => a.id));
    verificar(suyo.length === 0 || idsEnCuadros.every((id) => mios.includes(id)), `en ${t.nombre} van solo los que puso (${idsEnCuadros.length} de ${mios.length})`);
  }
  // Evaluación con cuadros armados.
  const cuadro = (tipo, rondas) => ({ tipo, nombre: tipo + ', Mayores', lista: 'mayores', sexo: 'm', argentinos: rondas.map((ronda, i) => ({ id: 'x' + i, nombre: 'j', ronda })) });
  const antes = { ...q.entrenador.medallasDeSeleccion };
  const aprobAntes = q.entrenador.tecnico.aprobacion;
  const f = evaluarCircuito(q, [cuadro('juegosOlimpicos', [3]), cuadro('mundial', [9, 12])]);
  verificar(f.length === 1 && f[0].torneo.includes('juegosOlimpicos'), 'solo evalúa los torneos donde hubo medalla');
  verificar(q.entrenador.medallasDeSeleccion.bronce === antes.bronce + 1 && q.entrenador.medallasDeSeleccion.olimpicas === 1, 'cuenta la medalla y la olímpica');
  verificar(q.entrenador.tecnico.aprobacion > aprobAntes, 'la medalla sube la aprobación');
  const aprob2 = q.entrenador.tecnico.aprobacion;
  evaluarCircuito(q, [cuadro('mundial', [9, 12])]);
  verificar(q.entrenador.tecnico.aprobacion === aprob2, 'sin medallas no resta');
  const otra = { ...cuadro('mundial', [1]), lista: 'sub15' };
  evaluarCircuito(q, [otra]);
  verificar(q.entrenador.tecnico.aprobacion === aprob2, 'los cuadros de otra categoría no cuentan');
  revisarMetas(q);
  verificar(q.metas.cumplidas.some((m) => m.id === 'medallaOlimpicaConLaSeleccion'), 'se cumple la meta de la medalla olímpica');
}

console.log('7. Guardado');
const s = principalListo();
s.ofertasPendientes.seleccion = { categoria: 'sub13' };
aceptarSeleccion(s);
s.entrenador.tecnico.convocatorias['sub13-m'] = ['a', 'b'];
const copia = desempaquetar(empaquetar(s));
verificar(JSON.stringify(copia.entrenador.tecnico) === JSON.stringify(s.entrenador.tecnico) && copia.entrenador.cargosDeTecnico.length === 1, 'se guarda y se carga el cargo con sus listas');
const vieja = desempaquetar(empaquetar({ ...s, version: 5, ofertasPendientes: { clubes: [], entrenador: [] }, entrenador: { ...s.entrenador, tecnico: undefined, cargosDeTecnico: undefined, medallasDeSeleccion: undefined } }));
verificar(vieja.version === VERSION_PARTIDA && vieja.entrenador.tecnico === null && vieja.entrenador.cargosDeTecnico.length === 0 && vieja.ofertasPendientes.seleccion === null, 'una partida del formato 5 se migra al 6 sin cargo');

const vieja6 = desempaquetar(empaquetar({ ...s, version: 6, entrenador: { ...s.entrenador, tecnico: { ...s.entrenador.tecnico, viajes: undefined }, medallasDeSeleccion: { oro: 0, plata: 0, bronce: 0 } } }));
verificar(vieja6.version === VERSION_PARTIDA && Object.keys(vieja6.entrenador.tecnico.viajes).length === 0 && vieja6.entrenador.medallasDeSeleccion.olimpicas === 0, 'una partida del formato 6 se migra al 7 con sus listas de viaje vacías');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
