// Revisión de los partidos en vivo por la API (v0.49): el jugador decide punto a punto sus partidos importantes y el entrenador
// pide time-out y coucheo desde el banco, todo con mensajes (api/enVivo.js).
// Uso: node pruebas/revisiones/api-en-vivo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Lo que más importa: el partido que se vio al decidir es exactamente el que
// se jugó en la semana (el motor lo comprueba y tira un error si no coinciden), y dos partidas iguales con las mismas respuestas
// dan lo mismo.
import { FAMILIAS } from '../../data/golpes.js';
import { crearJuego } from '../../api/juego.js';
import { esPuntoImportante } from '../../engine/partido/presion.js';
import { partidaDeMuestra } from '../../api/partidaDeMuestra.js';
import { ROLES } from '../../data/entrenador.js';
import { ladoEnLaMesa } from '../../engine/partido/mesa.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const puro = (x) => JSON.stringify(x) === JSON.stringify(JSON.parse(JSON.stringify(x)));

/**
 * Juega semanas hasta que terminen `partidos` partidos en vivo (o `semanas`), contestando con una política fija.
 * @returns {{ terminados: Array, pausas: number, tipos: object, semanas: number, juego: object, respuestasMalas: Array<string> }}
 */
function jugarEnVivo(juego, { partidos, semanas, politica, preparar = () => {} }) {
  const cuenta = { terminados: [], pausas: 0, tipos: {}, semanas: 0, respuestasMalas: [], banco: [] };
  let estado = juego.enviar({ tipo: 'estado' }).estado;
  while (cuenta.semanas < semanas && cuenta.terminados.length < partidos) {
    let r;
    if (estado.estado === 'frenoPendiente') {
      const f = estado.freno;
      if (f.tipo === 'partidoEnVivo') {
        cuenta.pausas += 1;
        cuenta.tipos[f.datos.decision.tipo] = (cuenta.tipos[f.datos.decision.tipo] ?? 0) + 1;
        r = juego.enviar({ tipo: 'responder', freno: f.id, clave: politica(f, cuenta) });
      } else r = juego.enviar({ tipo: 'responder', freno: f.id, clave: 'porDefecto' });
    } else if (estado.estado === 'decidiendoSemana') {
      preparar(juego);
      r = juego.enviar({ tipo: 'continuar' });
      cuenta.semanas += 1;
    } else break;
    if (!r.ok) { cuenta.respuestasMalas.push(r.motivo); break; }
    if (r.partidosEnVivo) cuenta.terminados.push(...r.partidosEnVivo);
    if (r.partidosDelBanco) cuenta.banco.push(...r.partidosDelBanco);
    estado = r.estado;
  }
  return { ...cuenta, juego };
}

// Cada partido tiene su propia forma de contestar: el 1º lo juega entero, el 2º simula desde el plan, el 3º simula a los 12 puntos.
const politicaDelJugador = (f, cuenta) => {
  const claves = f.opciones.map((o) => o.clave);
  const numero = f.datos.partido.numero + cuenta.terminados.length;
  if (numero % 3 === 2 && f.datos.decision.tipo === 'plan') return 'simular';
  if (numero % 3 === 0 && f.datos.partido.ultimosPuntos.length >= 12) return 'simular';
  const sinSimular = claves.filter((c) => c !== 'simular');
  return sinSimular[(cuenta.pausas * 7) % sinSimular.length];
};

console.log('1. El jugador juega sus partidos importantes');
const nuevo = (modo = 'todos') => {
  const juego = crearJuego({ autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: modo });
  juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  return juego;
};
const preparar = (juego) => juego.enviar({ tipo: 'decidir', automatico: true });
const a = jugarEnVivo(nuevo(), { partidos: 4, semanas: 120, politica: politicaDelJugador, preparar });
verificar(a.respuestasMalas.length === 0, `sin errores al contestar${a.respuestasMalas.length ? `: ${a.respuestasMalas[0]}` : ''}`);
verificar(a.terminados.length >= 4, `terminaron ${a.terminados.length} partidos en ${a.semanas} semanas (${a.pausas} decisiones: ${JSON.stringify(a.tipos)})`);
verificar(a.tipos.plan >= 4 && a.tipos.saque > 0 && a.tipos.recepcion > 0 && a.tipos.tercera > 0, 'pidió plan, saque, recepción y tercera bola');
verificar(a.terminados.every((p) => p.rival?.nombre && p.sets.length >= 2 && typeof p.ganoElUsuario === 'boolean'), 'cada partido terminado dice contra quién, los sets y quién ganó');
verificar(a.terminados.every((p) => p.sets.every(([x, y]) => Math.max(x, y) >= 11 || p.abandono) ), 'los sets son de 11 (salvo abandono)');
verificar(puro(a.terminados), 'lo que sale es JSON puro');
const soloImportantes = jugarEnVivo(nuevo('importantes'), { partidos: 99, semanas: 60, politica: politicaDelJugador, preparar });
verificar(soloImportantes.terminados.every((p) => !/Torneo TMT/.test(p.torneo ?? '')), `en modo "importantes" los TMT no se juegan en vivo (${soloImportantes.terminados.length} partidos en vivo en 60 semanas)`);

console.log('\n2. Mientras hay un partido a medias');
const b = nuevo();
let e = b.enviar({ tipo: 'estado' }).estado;
for (let i = 0; i < 120 && e.estado !== 'frenoPendiente'; i++) {
  preparar(b);
  e = b.enviar({ tipo: 'continuar' }).estado;
  while (e.estado === 'frenoPendiente' && e.freno.tipo !== 'partidoEnVivo') e = b.enviar({ tipo: 'responder', freno: e.freno.id, clave: 'porDefecto' }).estado;
}
verificar(e.estado === 'frenoPendiente' && e.freno.tipo === 'partidoEnVivo', 'la semana frena en un partido en vivo');
verificar(e.freno.datos.decision.tipo === 'plan' && e.freno.opciones.some((o) => o.clave === 'simular') && e.freno.porDefecto === 'simular', 'primero se elige el plan y siempre se puede simular');
verificar(!b.enviar({ tipo: 'continuar' }).ok, 'no se puede pasar la semana');
verificar(!b.enviar({ tipo: 'decidir', automatico: true }).ok, 'no se pueden cambiar las decisiones de la semana');
verificar(!b.enviar({ tipo: 'accion', id: 'retirarse' }).ok, 'no se puede hacer una acción de la carrera');
verificar(b.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).ok, 'las pantallas se pueden mirar');
verificar(!b.enviar({ tipo: 'responder', freno: e.freno.id, clave: 'noExiste' }).ok, 'una opción que no existe da error y el partido sigue esperando');
const fechaAntes = JSON.stringify(b.enviar({ tipo: 'estado' }).estado.fecha);
let r = b.enviar({ tipo: 'responder', freno: e.freno.id, clave: 'plan:agresivo' });
verificar(r.ok && r.estado.freno.datos.decision.tipo !== 'plan', 'contesta el plan y pide la primera decisión del punto');
let viste = r.estado.freno;
verificar(viste.datos.partido.rival.nombre && viste.datos.decision.situacion.marcador && viste.opciones.length >= 9, `la decisión trae el marcador, el rival y las opciones: ${viste.titulo}`);
verificar(JSON.stringify(r.estado.fecha) === fechaAntes, 'la fecha de la partida no avanza mientras tanto');
for (let i = 0; i < 4; i++) { r = b.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: r.estado.freno.opciones[i].clave }); }
verificar(r.estado.freno.datos.partido.ultimosPuntos.length > 0 && typeof r.estado.freno.datos.partido.ultimosPuntos[0].ganoElUsuario === 'boolean', 'cuenta cómo salieron los últimos puntos');
r = b.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'simular' });
verificar(r.ok && (r.estado.freno?.datos?.partido?.numero ?? 2) > 1 || r.partidosEnVivo?.length >= 1, 'simular el resto cierra ese partido (la semana sigue con el próximo o termina)');

console.log('\n3. Dos partidas iguales con las mismas respuestas dan lo mismo');
const a2 = jugarEnVivo(nuevo(), { partidos: 4, semanas: 120, politica: politicaDelJugador, preparar });
verificar(JSON.stringify(a2.terminados) === JSON.stringify(a.terminados), 'mismos partidos, mismos sets');
const miradas = (juego) => { const { fecha, persona, etapa } = juego.enviar({ tipo: 'estado' }).estado; return JSON.stringify({ fecha, persona, etapa, ficha: juego.enviar({ tipo: 'ver', pantalla: 'fichaJugador' }).datos }); };
verificar(miradas(a2.juego) === miradas(a.juego), 'misma fecha, misma persona y misma ficha al final');

console.log('\n4. Sin partidos en vivo ("ninguno") la semana pasa de corrido');
const c = crearJuego({ autoguardar: false });
c.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
c.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
let hubo = 0;
for (let i = 0; i < 40; i++) {
  c.enviar({ tipo: 'decidir', automatico: true });
  let x = c.enviar({ tipo: 'continuar' });
  while (x.estado.estado === 'frenoPendiente') { if (x.estado.freno.tipo === 'partidoEnVivo') hubo += 1; x = c.enviar({ tipo: 'responder', freno: x.estado.freno.id, clave: 'porDefecto' }); }
}
verificar(hubo === 0, 'no hay pausas de partido');
verificar(!c.enviar({ tipo: 'ajustes', partidosEnVivo: 'siempre' }).ok, 'un modo que no existe da error');

console.log('\n5. El entrenador desde el banco');
const acciones = ROLES.ayudante.accionesPorSemana;
ROLES.ayudante.accionesPorSemana = 6;
try {
  const banco = () => {
    const juego = crearJuego({ partida: partidaDeMuestra(5, 40), autoguardar: false });
    juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'importantes' });
    return juego;
  };
  const prepararBanco = (juego) => { juego.enviar({ tipo: 'decidir', automatico: true }); juego.enviar({ tipo: 'presencia', importantes: true }); };
  const politicaDelBanco = (f, cuenta) => {
    const claves = f.opciones.map((o) => o.clave);
    return claves[(cuenta.pausas * 3) % claves.length];
  };
  const x = jugarEnVivo(banco(), { partidos: 99, semanas: 35, politica: politicaDelBanco, preparar: prepararBanco });
  verificar(x.respuestasMalas.length === 0, `sin errores al contestar${x.respuestasMalas.length ? `: ${x.respuestasMalas[0]}` : ''}`);
  verificar(x.pausas > 0 && (x.tipos.timeOut > 0 || x.tipos.coucheo > 0), `pidió time-out o coucheo (${x.pausas} pausas: ${JSON.stringify(x.tipos)})`);
  verificar(x.banco.length > 0 && x.banco.some((p) => p.timeOuts + p.coucheos > 0), `los partidos del banco informan lo que hizo el entrenador (${x.banco.length} partidos)`);
  const y = jugarEnVivo(banco(), { partidos: 99, semanas: 35, politica: politicaDelBanco, preparar: prepararBanco });
  verificar(JSON.stringify(y.banco) === JSON.stringify(x.banco), 'dos corridas iguales con las mismas respuestas dan lo mismo');
  verificar(puro(x.banco), 'JSON puro');
} finally {
  ROLES.ayudante.accionesPorSemana = acciones;
}

console.log('\n6. Los golpes de cada punto y la intervención en el peloteo (v0.59)');
/** Juega un partido en vivo anotando todo lo que la API entrega de los puntos. */
function jugarAnotando(intervencion, politica) {
  const juego = crearJuego({ autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos', intervencion, detalle: 'tactico' });
  juego.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
  const nota = { puntos: [], tipos: {}, enCurso: [], terminados: [], malas: [], resumenes: [], ajustes: null, decisiones: [], elecciones: [], manosDelRival: new Set() };
  let estado = juego.enviar({ tipo: 'estado' }).estado;
  let partidoVisto = null;
  for (let i = 0; i < 4000 && nota.terminados.length < 1 && !nota.malas.length; i++) {
    let r;
    if (estado.estado === 'frenoPendiente') {
      const f = estado.freno;
      if (f.tipo === 'partidoEnVivo') {
        const d = f.datos;
        if (partidoVisto !== d.partido.numero) partidoVisto = d.partido.numero;
        nota.tipos[d.decision.tipo] = (nota.tipos[d.decision.tipo] ?? 0) + 1;
        if (d.decision.situacion?.marcador) nota.decisiones.push({ tipo: d.decision.tipo, set: d.decision.situacion.set, marcador: d.decision.situacion.marcador });
        nota.puntos.push(...(d.partido.puntosNuevos ?? []));
        nota.manosDelRival.add(d.partido.rival?.mano);
        if (d.decision.tipo !== 'plan' && d.decision.tipo !== 'abandono') nota.elecciones.push({ tipo: d.decision.tipo, elecciones: d.decision.elecciones, opciones: f.opciones, situacion: d.decision.situacion });
        if (d.decision.tipo !== 'plan') nota.enCurso.push({ puntoQueSigue: nota.puntos.length + 1, golpes: d.decision.situacion.puntoEnCurso, tipo: d.decision.tipo });
        r = juego.enviar({ tipo: 'responder', freno: f.id, clave: politica(f) });
      } else r = juego.enviar({ tipo: 'responder', freno: f.id, clave: 'porDefecto' });
    } else if (estado.estado === 'decidiendoSemana') {
      juego.enviar({ tipo: 'decidir', automatico: true });
      r = juego.enviar({ tipo: 'continuar' });
    } else break;
    if (!r.ok) { nota.malas.push(r.motivo); break; }
    if (r.partidoTerminado) {
      nota.resumenes.push(r.partidoTerminado);
      if (r.partidoTerminado.numero === partidoVisto) { nota.puntos.push(...r.partidoTerminado.puntosNuevos); nota.terminados.push(r.partidoTerminado); }
    }
    estado = r.estado;
  }
  nota.juego = juego;
  return nota;
}
const jugada = (f) => f.opciones.map((o) => o.clave).filter((c) => c !== 'simular');
const sinSimular = (f) => { const c = jugada(f); return c[(f.datos.partido.ultimosPuntos.length * 5 + c.length) % c.length]; };

const k = jugarAnotando('clave', sinSimular);
verificar(k.malas.length === 0, `un partido con intervención "clave" se juega entero${k.malas[0] ? `: ${k.malas[0]}` : ''}`);
verificar(k.tipos.peloteo === undefined, 'con "clave" no se pide ningún golpe del peloteo');
const ids = k.puntos.map((p) => p.id);
verificar(k.puntos.length > 20 && new Set(ids).size === ids.length, `no se entrega dos veces el mismo punto (${k.puntos.length} puntos)`);
verificar(k.puntos.every((p, i) => p.numero === i + 1), 'los puntos llegan en orden, del 1 sin saltos');
const resumen = k.terminados[0];
const puntosGanados = k.puntos.filter((p) => p.ganoElUsuario).length;
const sumaDeSets = resumen ? resumen.sets.reduce((acc, [x]) => acc + x, 0) : -1;
verificar(resumen && k.puntos.length === resumen.sets.reduce((acc, [x, y]) => acc + x + y, 0), 'la cantidad de puntos entregados es la de los sets del partido');
verificar(resumen && puntosGanados === sumaDeSets, 'los puntos que ganó el usuario coinciden con sus puntos en los sets');
verificar(k.puntos.every((p) => p.golpes.length >= 1 && p.golpes.every((g) => g.quien === 'usuario' || g.quien === 'rival') && p.golpes.every((g) => g.nombre && g.fase)), 'cada punto trae sus golpes con quién pega, fase y nombre');
verificar(k.puntos.every((p) => p.golpes[0].fase === 'saque' && p.golpes[0].quien === (p.sacaElUsuario ? 'usuario' : 'rival')), 'el primer golpe es el saque y lo hace quien saca');
verificar(k.puntos.every((p) => p.golpes.length === 1 ? p.golpes[0].resultado === 'error' : true), 'un punto de un solo golpe es un error de saque');
verificar(k.puntos.every((p) => p.motivoTexto && ['ganador', 'error', 'errorSaque', 'resistencia'].includes(p.motivo)), 'cada punto dice cómo terminó');
verificar(k.puntos.every((p) => p.falla === null || (p.falla === p.golpes.at(-1).quien && p.golpes.at(-1).resultado === 'error')), '"falla" es quien pegó el último golpe cuando fue error');
verificar(k.puntos.every((p) => p.falla === null ? p.ganoElUsuario === (p.golpes.at(-1).quien === 'usuario') : p.ganoElUsuario === (p.falla === 'rival')), 'quien gana el punto es coherente con quién falló');
const enCursoBien = k.enCurso.every(({ puntoQueSigue, golpes }) => {
  const publicado = k.puntos[puntoQueSigue - 1];
  if (!publicado) return true; // el último punto, que cierra el partido, se entrega en el resumen
  return golpes.every((g, i) => JSON.stringify(g) === JSON.stringify(publicado.golpes[i]));
});
verificar(enCursoBien, 'los golpes que se ven mientras se decide son el comienzo de los que después se publican');
verificar(k.enCurso.some((x) => x.golpes.length > 0), 'en la decisión de recepción y tercera ya se ven los golpes anteriores del punto');
verificar(k.puntos.every((p) => p.golpes.every((g) => (g.resultado === 'error' ? g.pelota === undefined : g.pelota && ['ninguno', 'cortado', 'topeado', 'lateral'].includes(g.pelota.efecto) && g.pelota.zona === g.zona && typeof g.pelota.velocidad === 'number' && g.pelota.zonaFina && g.pelota.altura && g.pelota.profundidad))), 'v0.62: cada golpe bueno del usuario trae su pelota (efecto, intensidad, velocidad, altura, profundidad, zona y zona fina) y los errores no');
verificar(k.puntos.every((p) => p.golpes.every((g) => g.familia && (g.resultado === 'error' ? ['red', 'largo', 'ancho'].includes(g.tipoDeError) : g.tipoDeError === undefined))), 'v0.62.3: cada golpe trae su familia y cada error, cómo falló (red, largo o ancho)');
verificar(puro(k.puntos) && puro(k.resumenes), 'lo que sale es JSON puro');

const t = jugarAnotando('todo', sinSimular);
verificar(t.malas.length === 0, `un partido con intervención "todo" se juega entero${t.malas[0] ? `: ${t.malas[0]}` : ''}`);
verificar(t.tipos.peloteo > 0, `con "todo" pide los golpes del peloteo (${JSON.stringify(t.tipos)})`);
const conPelota = t.elecciones.filter((e) => ['recepcion', 'tercera', 'peloteo'].includes(e.tipo));
verificar(t.elecciones.every((e) => e.elecciones.golpes.every((g) => FAMILIAS[g.familia])), 'v0.62.3: cada golpe que se ofrece trae su familia');
verificar(conPelota.length > 20 && conPelota.every((e) => e.elecciones.golpes.every((g) => ['buena', 'normal', 'mala'].includes(g.condicion) && typeof g.afinidad === 'number') && e.opciones.filter((o) => o.clave !== 'simular').every((o) => ['buena', 'normal', 'mala'].includes(o.condicion))), `v0.62.3: en recepción, tercera y peloteo cada golpe y cada opción traen su condición de uso (${conPelota.length} decisiones)`);
verificar(t.elecciones.filter((e) => e.tipo === 'saque').every((e) => e.elecciones.golpes.every((g) => g.condicion === undefined)), 'v0.62.3: en el saque no hay condición (no llega ninguna pelota)');
verificar(conPelota.every((e) => { const por = Object.fromEntries(e.elecciones.golpes.map((g) => [g.clave, g])); return e.opciones.filter((o) => o.clave !== 'simular').every((o) => o.condicion === por[o.clave.split(':')[0]].condicion); }), 'v0.62.3: la condición de la opción es la del golpe');
verificar(conPelota.some((e) => e.elecciones.golpes.some((g) => g.condicion === 'mala')) && conPelota.some((e) => e.elecciones.golpes.some((g) => g.condicion === 'buena')), 'v0.62.3: se ven golpes buenos y malos para la pelota que llega');
const posValida = (q) => q && q.distancia >= 0 && q.distancia <= 1 && ['cerca', 'media', 'lejos'].includes(q.cercania) && q.lateral >= -1 && q.lateral <= 1 && q.equilibrio >= 0 && q.equilibrio <= 1;
verificar(t.puntos.every((p) => p.golpes.every((g) => posValida(g.posicion) && posValida(g.posicionRival))), 'v0.63.0: cada golpe del usuario y del rival (también los errores) trae la posición del que pega y la del rival');
verificar(t.elecciones.length > 50 && t.elecciones.every((e) => posValida(e.situacion.posicion) && posValida(e.situacion.posicionRival)), `v0.63.0: cada decisión trae la posición del usuario y la del rival (${t.elecciones.length} decisiones)`);
verificar(t.elecciones.length > 50 && t.elecciones.every((e) => e.elecciones.zonas.length === 3 && e.elecciones.zonas.every((z) => z.descubierto >= 0 && z.descubierto <= 1)), 'v0.63.1: cada zona de cada decisión trae qué tan descubierto queda el rival si la pelota va ahí');
verificar(t.elecciones.filter((e) => e.tipo === 'tercera' || e.tipo === 'peloteo').every((e) => e.elecciones.golpes.every((g) => typeof g.enRango === 'boolean' && (g.enRango || typeof g.motivo === 'string'))), 'v0.63.3: en tercera y peloteo cada golpe dice si está en su rango de distancia y, si no, por qué');
verificar(t.elecciones.filter((e) => e.tipo === 'saque' || e.tipo === 'recepcion').every((e) => e.elecciones.golpes.every((g) => g.enRango === undefined)), 'v0.63.3: el saque y la recepción no tienen rango de distancia');
const tr = t.terminados[0];
verificar(tr && t.puntos.length === tr.sets.reduce((acc, [x, y]) => acc + x + y, 0), 'con "todo" también llegan todos los puntos');
verificar(t.puntos.every((p, i) => p.numero === i + 1) && new Set(t.puntos.map((p) => p.id)).size === t.puntos.length, 'con "todo" siguen en orden y sin repetirse');

// v0.77: la cara con la que se pega, dónde cae la pelota en la mesa y la mano de los dos.
const LADOS = ['izquierda', 'centro', 'derecha'];
const golpesDeT = t.puntos.flatMap((p) => p.golpes);
verificar(golpesDeT.length > 100 && t.puntos.every((p) => p.golpes.every((g) => g.zona === undefined || (LADOS.includes(g.ladoEnLaMesa) && (g.ladoEnLaMesa === 'centro') === (g.zona === 'medio')))), 'v0.77: cada golpe con zona dice de qué lado de la mesa cae (centro solo si va al medio)');
verificar(t.puntos.every((p) => p.golpes.every((g, i) => (i === 0 ? g.cara === null : g.cara === (p.golpes[i - 1].zona ?? null)) && g.cambioDeLado === (i > 0 && p.golpes[i - 1].zona === 'medio'))), 'v0.77: la cara es la zona de la pelota que llegó (el saque no tiene) y cambioDeLado marca el medio');
verificar(golpesDeT.some((g) => g.cambioDeLado) && golpesDeT.some((g) => g.cara === 'derecha') && golpesDeT.some((g) => g.cara === 'reves'), 'v0.77: en un partido se ven las tres caras');
verificar(t.elecciones.length > 50 && t.elecciones.every((e) => ['diestra', 'zurda'].includes(e.situacion.manos?.usuario) && ['diestra', 'zurda'].includes(e.situacion.manos?.rival)), 'v0.77: cada decisión trae la mano del usuario y la del rival');
verificar([...t.manosDelRival].every((m) => ['diestra', 'zurda'].includes(m)), 'v0.77: el partido trae la mano del rival');
const mismoLado = (z, m, u) => ladoEnLaMesa(z, m, u);
verificar(mismoLado('derecha', 'diestra', true) === 'derecha' && mismoLado('reves', 'diestra', true) === 'izquierda' && mismoLado('derecha', 'zurda', true) === 'izquierda' && mismoLado('reves', 'zurda', true) === 'derecha', 'v0.77: lo que recibe el usuario: un zurdo tiene la derecha del lado contrario al de un diestro');
verificar(mismoLado('derecha', 'diestra', false) === 'izquierda' && mismoLado('reves', 'diestra', false) === 'derecha' && mismoLado('derecha', 'zurda', false) === 'derecha' && mismoLado('medio', 'zurda', false) === 'centro', 'v0.77: lo que recibe el rival se ve espejado desde el extremo del usuario');

const juegoDeAjustes = crearJuego({ autoguardar: false });
verificar(juegoDeAjustes.enviar({ tipo: 'ajustes' }).ajustes?.intervencion === 'clave', 'por defecto la intervención es "clave"');
verificar(juegoDeAjustes.enviar({ tipo: 'ajustes', intervencion: 'todo' }).ajustes?.intervencion === 'todo', 'se puede pasar a "todo"');
verificar(!juegoDeAjustes.enviar({ tipo: 'ajustes', intervencion: 'nunca' }).ok, 'una intervención que no existe da error');

// Con las mismas respuestas el resultado es el mismo (la repetición determinista sigue valiendo con golpes y peloteo)
const t2 = jugarAnotando('todo', sinSimular);
verificar(JSON.stringify(t2.puntos) === JSON.stringify(t.puntos) && JSON.stringify(t2.terminados) === JSON.stringify(t.terminados), 'dos partidos iguales con las mismas respuestas dan los mismos puntos');

console.log('\n7. Los cuatro niveles de intervención (v0.60)');
const niveles = {};
for (const nivel of ['plan', 'clave', 'puntosImportantes', 'todo']) niveles[nivel] = jugarAnotando(nivel, sinSimular);
verificar(Object.values(niveles).every((n) => n.malas.length === 0 && n.terminados.length === 1), 'un partido en cada nivel se juega entero sin errores');
const pidio = (n) => Object.keys(n.tipos).filter((t) => !['plan', 'abandono'].includes(t)).sort().join(',');
verificar(pidio(niveles.plan) === '' && niveles.plan.tipos.plan === 1, 'con "plan" solo se elige el plan y el partido se juega solo');
verificar(niveles.plan.puntos.length > 20 && niveles.plan.puntos.every((p, i) => p.numero === i + 1 && p.golpes.length >= 1), 'con "plan" igual llegan todos los puntos con sus golpes');
verificar(pidio(niveles.clave) === 'recepcion,saque,tercera', 'con "clave" pide saque, recepción y tercera');
verificar(pidio(niveles.puntosImportantes).split(',').every((t) => ['peloteo', 'recepcion', 'saque', 'tercera'].includes(t)) && niveles.puntosImportantes.decisiones.length > 0, `con "puntosImportantes" pide golpes (${niveles.puntosImportantes.decisiones.length} decisiones)`);
verificar(niveles.puntosImportantes.decisiones.length < niveles.clave.decisiones.length && niveles.clave.decisiones.length < niveles.todo.decisiones.length, 'las decisiones van de menos a más: puntos importantes < clave < todo');
const importante = ([x, y], set, setDecisivo) => (x >= 9 && y >= 9) || ((x >= 10 || y >= 10) && Math.abs(x - y) <= 2) || (setDecisivo && x >= 8 && y >= 8) || (x >= 10 && x > y) || (y >= 10 && y > x);
verificar(niveles.puntosImportantes.decisiones.every((d) => importante(d.marcador, d.set, true)), 'con "puntosImportantes" se pregunta solo en puntos importantes (ajustados o de set)');
// Todo punto importante del partido tuvo su pregunta: el marcador de antes de cada punto sale de los puntos publicados.
const previos = (puntos) => puntos.map((p, i) => (i > 0 && puntos[i - 1].set === p.set ? puntos[i - 1].marcador : [0, 0]));
const pi = niveles.puntosImportantes;
const faltantes = pi.puntos.map((p, i) => ({ p, antes: previos(pi.puntos)[i] })).filter(({ p, antes }) => importante(antes, p.set, false) && !pi.decisiones.some((d) => d.set === p.set && d.marcador[0] === antes[0] && d.marcador[1] === antes[1]));
verificar(faltantes.length === 0, `todo punto ajustado o de set tuvo su decisión (${faltantes.length} sin preguntar)`);
verificar(esPuntoImportante({ marcador: [10, 3], puntoClave: false }) && esPuntoImportante({ marcador: [4, 10], puntoClave: false }) && esPuntoImportante({ marcador: [10, 10], puntoClave: true }) && esPuntoImportante({ marcador: [9, 9], puntoClave: true }), 'son importantes los puntos de set con cualquier ventaja y los puntos clave');
verificar(!esPuntoImportante({ marcador: [5, 5], puntoClave: false }) && !esPuntoImportante({ marcador: [9, 7], puntoClave: false }) && !esPuntoImportante({ marcador: [0, 0], puntoClave: false }) && !esPuntoImportante({ marcador: [8, 8], puntoClave: false }), 'no lo son los puntos comunes (8-8 sin ser set decisivo tampoco)');
const sinImportantes = pi.decisiones.filter((d) => !importante(d.marcador, d.set, true));
verificar(sinImportantes.length === 0, 'ninguna decisión fuera de un punto importante');
const repetido = jugarAnotando('puntosImportantes', sinSimular);
verificar(JSON.stringify(repetido.puntos) === JSON.stringify(pi.puntos) && JSON.stringify(repetido.terminados) === JSON.stringify(pi.terminados), 'con "puntosImportantes" dos partidos iguales con las mismas respuestas dan lo mismo');
const ajustes = crearJuego({ autoguardar: false }).enviar({ tipo: 'ajustes' }).ajustes;
verificar(ajustes.intervenciones.map((n) => n.clave).join() === 'plan,clave,puntosImportantes,todo' && ajustes.intervenciones.every((n) => n.nombre && n.texto), 'los ajustes listan los cuatro niveles con nombre y texto');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
