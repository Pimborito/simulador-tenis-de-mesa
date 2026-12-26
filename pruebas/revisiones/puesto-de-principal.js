// Revisión de lo que miran los clubes para ofrecer el puesto de principal y de la relación del ayudante con el suyo (v0.140.0): engine/entrenador/ofertas.js, loQueMejoraron.js,
// relacionConElPrincipal.js, los eventos con el principal y la pantalla `puestoDePrincipal`.
// Uso: node pruebas/revisiones/puesto-de-principal.js [semilla] [años: además, mide ayudantes enteros en un club grande y en uno chico]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que no importe de qué club viene, lo que pide cada tamaño, los méritos, lo que cambia en su club, con cuánto arranca la
// relación, qué la mueve y según qué carácter, el club cercano con chicos, los textos y el guardado. Con años: trabajando bien lo llaman y sin hacer nada, no.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal, propuestasIniciales } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador, chicosParaUnAyudante } from '../../engine/entrenador/profeDelUsuario.js';
import { clubesQueLoMiran, comoVieneTrabajando, loQuePideElClub, ofertasDePrincipal, tamanoDelClub } from '../../engine/entrenador/ofertas.js';
import { cerrarSemanaConElPrincipal, principalDelAyudante, relacionDeArranque } from '../../engine/entrenador/relacionConElPrincipal.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { aplicarEfectos, cumpleLasCondiciones } from '../../engine/eventos.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import { PUESTO_DE_PRINCIPAL as P } from '../../data/puestoDePrincipal.js';
import { RELACION_CON_EL_PRINCIPAL as R } from '../../data/relacionConElPrincipal.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { porQueTeLlaman } from '../../api/vistas/puestoDePrincipal.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const deNivel = (mundo, tamano) => mundo.clubes.filter((c) => !c.cerrado && tamanoDelClub(c) === tamano && chicosParaUnAyudante(mundo, c.id).length >= 2);

/** Un ayudante en un club de ese tamaño, con sus alumnos como se pida: la relación, los puntos que mejoraron y las semanas que llevan. */
function ayudante({ tamano = 'grande', relacion = 80, mejora = 6, semanas = 60, curso = 0, empezar = iniciarComoAyudante } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 26, familia: 'pudiente' });
  retirarse(p);
  empezar(p, deNivel(p.mundo, tamano)[0].id);
  p.economia.saldo = 5e7;
  if (empezar === iniciarComoPrincipal) jugarSemanaEntrenador(p, {}); // el grupo se arma al jugar la primera semana
  p.entrenador.semanasEnElRol = 300;
  p.entrenador.formacion.nivel = curso;
  p.entrenador.alumnosFormados = 0;
  for (const a of alumnosDelEntrenador(p.mundo, p.entrenador)) Object.assign(a, { edad: 14, relacionProfe: relacion, alumnoDe: { semanas, atributosAlLlegar: Object.fromEntries(Object.entries(a.atributos).map(([k, v]) => [k, v - mejora])) } });
  return p;
}
const otros = (p, tamano) => clubesQueLoMiran(p).filter((c) => c.id !== p.entrenador.clubId && tamanoDelClub(c) === tamano);
const loQuieren = (p, tamano) => { const como = comoVieneTrabajando(p); const lista = otros(p, tamano).map((c) => loQuePideElClub(p, c, como).cumple); return lista.every(Boolean) ? 'todos' : lista.some(Boolean) ? 'algunos' : 'ninguno'; };
const quienes = (p) => ['chico', 'mediano', 'grande'].map((t) => loQuieren(p, t)).join(', ');

console.log('1. Lo que pide cada club');
{
  verificar(quienes(ayudante({ relacion: 60 })) === 'ninguno, ninguno, ninguno', 'con sus alumnos a medias no lo llama nadie');
  verificar(quienes(ayudante({ mejora: 3 })) === 'todos, ninguno, ninguno', 'con buen trato, los chicos');
  verificar(quienes(ayudante()) === 'todos, todos, ninguno', 'si además mejoraron, los medianos');
  verificar(quienes(ayudante({ curso: 1 })) === 'todos, todos, ninguno', 'con el curso y sin un mérito, los grandes todavía no');
  for (const [cual, dar] of [['un alumno formado', (e) => { e.alumnosFormados = 1; }], ['un título individual', (e) => { e.titulosDeAlumnos.superSeries = 1; }], ['uno que mejoró mucho', (e) => { e.mejorMejora = 12; }]]) {
    const p = ayudante({ curso: 1 }); dar(p.entrenador);
    verificar(quienes(p) === 'todos, todos, todos', `con el curso y ${cual}, también los grandes`);
  }
  const p = ayudante({ curso: 1 }); Object.assign(p.entrenador.titulosDeAlumnos, { tmt: 9, interescuelas: 3, ligaEquipos: 2 });
  verificar(loQuieren(p, 'grande') === 'ninguno', 'los títulos del TMT, el Interescuelas y los equipos no valen como mérito');
  verificar(quienes(ayudante({ tamano: 'chico' })) === quienes(ayudante({ tamano: 'grande' })), 'no importa de qué club viene');
  const nuevo = ayudante(); Object.assign(alumnosDelEntrenador(nuevo.mundo, nuevo.entrenador)[0], { relacionProfe: 30, alumnoDe: { semanas: 3, atributosAlLlegar: {} } });
  verificar(loQuieren(nuevo, 'mediano') === 'todos', 'un alumno recién llegado no lo perjudica');
  verificar(quienes(ayudante({ semanas: 3 })) === 'ninguno, ninguno, ninguno', 'y sin ninguno que lleve un tiempo, todavía no');
  const pr = ayudante({ relacion: 56, empezar: iniciarComoPrincipal, tamano: 'mediano' });
  verificar(clubesQueLoMiran(pr).every((c) => c.nivel >= pr.mundo.clubes.find((x) => x.id === pr.entrenador.clubId).nivel) && loQuieren(pr, 'mediano') !== 'ninguno', 'al que ya es principal lo miran los que no son más chicos que el suyo, y le piden menos relación');
}

console.log('2. En su club');
{
  const pide = (relacion) => { const p = ayudante({ curso: 1 }); p.entrenador.principal.relacion = relacion; return loQuePideElClub(p, p.mundo.clubes.find((c) => c.id === p.entrenador.clubId), comoVieneTrabajando(p)); };
  const numeros = (x) => x.requisitos.map((r) => r.pide).join('/');
  verificar(numeros(pide(50)) === '65/5/1/12' && numeros(pide(65)) === '60/4/1/10' && numeros(pide(30)) === '70/6/1/15', `le piden según cómo se lleva con el principal: ${[65, 50, 30].map((r) => numeros(pide(r))).join(', ')}`);
  const p = ayudante({ curso: 1, relacion: 62 }); p.entrenador.mejorMejora = 11; p.entrenador.principal.relacion = 70;
  let propias = 0; let ajenas = 0;
  for (let i = 0; i < 400; i++) for (const o of ofertasDePrincipal(p)) if (o.propio) propias += 1; else ajenas += 1;
  verificar(propias > 250 && ajenas === 0, `bien con él, su club grande lo puede llamar aunque los otros no (${propias} de 400)`);
  p.entrenador.semanasEnElRol = 10;
  verificar(ofertasDePrincipal(p).length === 0, 'antes de cumplir el tiempo, nadie');
}

console.log('3. Con cuánto arranca la relación');
{
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 26 });
  const club = p.mundo.clubes.find((c) => c.id === p.usuario.clubId);
  const principal = club.profes[0];
  const con = (cambios) => relacionDeArranque({ ...p.usuario, ...cambios }, club, principal);
  verificar(con({ profeId: principal.id, relacionProfe: 80 }) === 65 && con({ profeId: principal.id, relacionProfe: 30 }) === 40, 'si era su profe, con la mitad de lo que traía: de 80 pasa a 65 y de 30 a 40');
  verificar(con({ profeId: 'otro', relacionProfe: 80 }) === 56, 'si es otro del mismo club, pesa menos (56)');
  verificar(con({ clubId: 'otro', relacionesClubes: { [club.id]: 80 } }) === 56 && con({ clubId: 'otro', relacionesClubes: {} }) === R.inicial, 'en un club donde jugó antes, también; en uno nuevo, de cero');
  Object.assign(p.usuario, { profeId: principal.id, relacionProfe: 90 });
  retirarse(p); iniciarComoAyudante(p, club.id);
  verificar(p.entrenador.principal.relacion === 70, 'y así empieza de ayudante');
}

console.log('4. Qué la mueve');
{
  const p = ayudante();
  const principal = principalDelAyudante(p);
  const nada = { consejos: { consejosSeguidos: 0, consejosIgnorados: 0 }, alumnos: alumnosDelEntrenador(p.mundo, p.entrenador), atendio: true, acompano: false, dejoSolos: false, titulos: [], podios: 0, curso: null };
  const cambia = (semana, caracter = 'equilibrado', trato = 55) => {
    principal.caracter = caracter; for (const a of nada.alumnos) a.relacionProfe = trato;
    p.entrenador.principal = { ...p.entrenador.principal, relacion: R.inicial, sinOcuparse: 5 };
    cerrarSemanaConElPrincipal(p, principal, { ...nada, ...semana });
    return p.entrenador.principal.relacion - R.inicial;
  };
  verificar(cambia({}) === 0, 'una semana normal no la mueve');
  const suben = { 'los alumnos contentos': cambia({}, 'equilibrado', 80), 'un campeón': cambia({ titulos: [{ titulo: 'superSeries' }] }), 'un podio': cambia({ podios: 1 }), 'acompañarlos': cambia({ acompano: true }), 'un curso': cambia({ curso: 'curso' }) };
  verificar(Object.values(suben).every((x) => x > 0), `la suben: ${Object.entries(suben).map(([k, v]) => `${k} (${v.toFixed(2)})`).join(', ')}`);
  const bajan = { 'los alumnos mal': cambia({}, 'equilibrado', 30), 'no ocuparse de ellos': cambia({ atendio: false }), 'dejarlos solos': cambia({ dejoSolos: true }) };
  verificar(Object.values(bajan).every((x) => x < 0), `la bajan: ${Object.entries(bajan).map(([k, v]) => `${k} (${v.toFixed(2)})`).join(', ')}`);
  verificar(cambia({ podios: 1 }, 'exigente') > cambia({ podios: 1 }, 'contenedor') && cambia({}, 'contenedor', 80) > cambia({}, 'exigente', 80), 'al exigente le importan más los resultados y al contenedor, el trato');
  verificar(cambia({ titulos: [{ titulo: 'tmt' }] }) === cambia({ podios: 1 }), 'un título del TMT cuenta como un podio');
  p.entrenador.principal.sinOcuparse = 0;
  cerrarSemanaConElPrincipal(p, principal, { ...nada, atendio: false });
  verificar(!p.entrenador.principal.ultimaSemana.some((c) => c.clave === 'nadaConEllos'), 'una sola semana tranquila no molesta');
}

console.log('5. Las situaciones con él');
{
  const suyos = EVENTOS.lista.filter((e) => e.cuando.ayudante);
  const p = ayudante();
  verificar(suyos.length === 4 && suyos.filter((e) => cumpleLasCondiciones(p, e)).length === 3, 'son 4; la charla a solas pide llevarse mal');
  p.entrenador.principal.relacion = 30;
  verificar(suyos.every((e) => cumpleLasCondiciones(p, e)), 'y con la relación baja puede salir');
  verificar(!suyos.some((e) => cumpleLasCondiciones(ayudante({ empezar: iniciarComoPrincipal }), e)), 'de principal no salen');
  aplicarEfectos(p, { relacionPrincipal: 5 });
  verificar(p.entrenador.principal.relacion === 35, 'lo que elige mueve la relación');
  jugarSemanaEntrenador(p, {});
  verificar(p.entrenador.principal.ultimaSemana.some((c) => c.clave === 'situacion' && c.puntos === 5) && p.entrenador.principal.situaciones === undefined, 'y queda contado en la semana');
}

console.log('6. Un club sin chicos');
{
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 26 });
  const suyo = p.usuario.clubId;
  retirarse(p);
  verificar(!propuestasIniciales(p).some((o) => o.conChicos), 'con chicos en su club no hace falta otro');
  for (const j of p.mundo.jugadores) if (j.clubId === suyo && j.edad <= 17) j.edad = 20;
  const ofertas = propuestasIniciales(p); const otra = ofertas.find((o) => o.conChicos);
  verificar(ofertas[0].clubId === suyo && ofertas[0].fija && otra && chicosParaUnAyudante(p.mundo, otra.clubId).length >= 2, 'si no tiene, además lo llama otro que sí');
}

console.log('7. La pantalla');
{
  const p = ayudante({ relacion: 64.8, mejora: 3 });
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = (pantalla) => juego.enviar({ tipo: 'ver', pantalla }).datos;
  const v = ver('puestoDePrincipal');
  verificar(v.disponible && v.clubes[0].esTuClub && v.clubes.length > 15 && v.clubes.every((c) => c.club && c.pide.length && c.texto) && !/undefined|NaN|null \{|\{n\}|\{tiene\}/.test(JSON.stringify(v)), `trae ${v.clubes.length} clubes, el suyo primero`);
  verificar(v.clubes[0].pide.length === 4 && v.clubes[0].pide.every((r) => r.cumple === !r.falta), `lo que pide un grande: ${v.clubes[0].pide.map((r) => `${r.texto} → ${r.falta ?? 'cumple'}`).join(' | ')}`);
  verificar(/64/.test(v.clubes[0].pide[0].falta), 'lo que casi cumple no parece cumplido');
  p.entrenador.semanasEnElRol = 0;
  verificar(/semanas/.test(ver('puestoDePrincipal').tiempo.texto) && ver('puestoDePrincipal').clubes.every((c) => !c.podriaLlamarte), `y el tiempo: ${ver('puestoDePrincipal').tiempo.texto}`);
  jugarSemanaEntrenador(p, decisionesDelEntrenador(p));
  const c = ver('consejosDelPrincipal');
  verificar(c.principal.porQueSeMovio.every((x) => x.texto && x.sube === x.puntos > 0) && c.puesto.pide.length === 4, `por qué se movió la relación: ${c.principal.porQueSeMovio.map((x) => `${x.texto} (${x.puntos})`).join(', ') || 'nada'}`);
  const q = ayudante({ curso: 1 }); q.entrenador.alumnosFormados = 1;
  q.ofertasPendientes.entrenador = [{ clubId: otros(q, 'grande')[0].id, rol: 'principal' }];
  verificar(/alumnos.* y porque formaste/.test(porQueTeLlaman(q, q.ofertasPendientes.entrenador[0])), `por qué lo llaman: ${porQueTeLlaman(q, q.ofertasPendientes.entrenador[0])}`);
  const vuelta = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(vuelta.entrenador.principal) === JSON.stringify(p.entrenador.principal) && vuelta.entrenador.mejorMejora === p.entrenador.mejorMejora, 'se guarda y se carga igual');
  delete vuelta.entrenador.principal; delete vuelta.entrenador.mejorMejora;
  verificar(jugarSemanaEntrenador(vuelta, {}) && comoVieneTrabajando(vuelta).relacion !== null, 'una partida anterior sigue sin problemas');
}

const anios = argumento(1, 0);
if (anios) {
  console.log(`8. ${anios} años de ayudante`);
  for (const tamano of ['grande', 'chico']) {
    for (const trabaja of [true, false]) {
      const p = crearPartida({ semilla, arranque: 'deGrande', edad: 26 });
      retirarse(p); iniciarComoAyudante(p, deNivel(p.mundo, tamano)[0].id);
      let desde = null;
      for (let s = 1; s <= anios * 52; s++) {
        p.economia.saldo = Math.max(p.economia.saldo, 3e6);
        jugarSemanaEntrenador(p, trabaja ? decisionesDelEntrenador(p) : {}); p.ofertasPendientes.entrenador = [];
        const como = comoVieneTrabajando(p);
        if (!desde && s >= 104 && clubesQueLoMiran(p).some((c) => loQuePideElClub(p, c, como).cumple)) desde = s;
      }
      const dice = `en un club ${tamano}, ${trabaja ? 'trabajando bien' : 'sin hacer nada'}: relación con el principal ${Math.round(p.entrenador.principal.relacion)}, ${desde ? `lo quieren desde la semana ${desde}` : 'no lo quiere nadie'}`;
      verificar(Boolean(desde) === trabaja, dice);
    }
  }
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
