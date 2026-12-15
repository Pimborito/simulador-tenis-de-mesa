// Revisión de los partidos en vivo por la API (v0.49): el jugador decide punto a punto sus partidos importantes y el entrenador
// pide time-out y coucheo desde el banco, todo con mensajes (api/enVivo.js).
// Uso: node pruebas/revisiones/api-en-vivo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Lo que más importa: el partido que se vio al decidir es exactamente el que
// se jugó en la semana (el motor lo comprueba y tira un error si no coinciden), y dos partidas iguales con las mismas respuestas
// dan lo mismo.
import { crearJuego } from '../../api/juego.js';
import { partidaDeMuestra } from '../../api/partidaDeMuestra.js';
import { ROLES } from '../../data/entrenador.js';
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

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
