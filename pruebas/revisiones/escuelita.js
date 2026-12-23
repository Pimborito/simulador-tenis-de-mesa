// Revisión de la escuelita de barrio del entrenador (v0.102.0): engine/entrenador/escuelita.js y api/vistas/escuelita.js.
// Uso: node pruebas/revisiones/escuelita.js [semilla] [años de la comparación]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira quién la puede abrir, lo que cuesta, cómo se llena, lo que hace su nombre en el barrio, el chico con
// talento (quién es, sumarlo, cuándo no se puede), la cuenta en rojo, cerrar, el legado, el guardado y los mensajes. Al final compara al mismo entrenador, con el
// decisor automático, con la escuelita llena y sin ella: los talentos tienen que ser pocos y no llenar el grupo.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { abrirEscuelita, cambiarEscuelita, cerrarEscuelita, sumarTalento, talentoQueEspera, costoDeAbrir, costoSemanalDeLaEscuelita, semanaDeLaEscuelita } from '../../engine/entrenador/escuelita.js';
import { nombreEnElBarrio } from '../../engine/entrenador/nombreEnElBarrio.js';
import { chanceDeReclutar, potencialReal } from '../../engine/entrenador/scouting.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { resumenDeEntrenador, puntajeDeLegado, resumenDeLegado } from '../../engine/carrera/legado.js';
import { distanciaKm } from '../../data/geografia.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { reputacionEn } from '../../engine/reputacion.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { ESCUELITA as E } from '../../data/escuelita.js';
import { LEGADO } from '../../data/retiro.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const cerca = (a, b, margen = 0.03) => Math.abs(a / b - 1) < margen;
const semilla = argumento(0, 8);
const aniosDeComparacion = argumento(1, 2);
function entrenador(iniciar = iniciarComoPrincipal) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  retirarse(p);
  iniciar(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  p.economia.saldo = 3e8;
  p.entrenador.prestigio = 40;
  return p;
}
const alumnosDe = (p) => alumnosDelEntrenador(p.mundo, p.entrenador);
const clubDe = (p) => p.mundo.clubes.find((c) => c.id === p.entrenador.clubId);
/** Adelanta solo la escuelita (sin el mundo) hasta que aparece un chico. */
function hastaQueAparezca(p) {
  for (let i = 0; i < 5000; i++) {
    const f = semanaDeLaEscuelita(p, { finDeAnio: false }).frenos.find((x) => x.tipo === 'talentoDeLaEscuelita');
    if (f) return p.mundo.jugadores.find((j) => j.id === f.jugadorId);
  }
  return null;
}

console.log('1. Abrirla');
{
  verificar(/principal/.test(abrirEscuelita(entrenador(iniciarComoAyudante)).motivo), 'el ayudante no puede');
  const p = entrenador();
  p.entrenador.prestigio = E.prestigioMinimo - 1;
  verificar(/prestigio/.test(abrirEscuelita(p).motivo), 'hace falta prestigio');
  p.entrenador.prestigio = 40;
  p.economia.saldo = costoDeAbrir(p.economia);
  verificar(/semanas/.test(abrirEscuelita(p).motivo), 'y plata guardada además de la apertura');
  p.economia.saldo = 3e8;
  verificar(!abrirEscuelita(p, { zona: 'marte' }).ok && !abrirEscuelita(p, { dias: 5 }).ok && !abrirEscuelita(p, { nombre: 'x' }).ok && !abrirEscuelita(p, { nombre: '<b>hola</b>' }).ok && !p.entrenador.escuelita && p.economia.saldo === 3e8, 'con una zona, unos días o un nombre que no van no se abre ni se cobra');
  verificar(abrirEscuelita(p, { zona: 'quilmes', nombre: '  Los   Topspin ', dias: 2 }).ok && p.entrenador.escuelita.nombre === 'Los Topspin' && 3e8 - p.economia.saldo === Math.round(costoDeAbrir(p.economia)), 'elige zona, nombre y días, y paga la apertura');
  verificar(!abrirEscuelita(p).ok, 'una sola a la vez');
  const libres = tiempoDeLaSemana(p).quedan;
  jugarSemanaEntrenador(p, {});
  verificar(cerca(p.economia.semana.gastos.escuelita, costoSemanalDeLaEscuelita(p.economia, 2)) && tiempoDeLaSemana(p).quedan === libres, `cuesta $ ${p.economia.semana.gastos.escuelita} por semana y no le lleva tiempo`);
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.entrenador.escuelita) === JSON.stringify(p.entrenador.escuelita), 'el guardado la conserva');
}

console.log('2. Los chicos y el nombre en el barrio');
{
  const p = entrenador();
  abrirEscuelita(p, { dias: 3 });
  const e = p.entrenador.escuelita;
  const tras = [];
  for (let s = 1; s <= 208; s++) { semanaDeLaEscuelita(p, { finDeAnio: false }); if (s % 52 === 0) tras.push([Math.round(e.chicos), Math.round(e.renombre)]); }
  verificar(tras[0][0] > 20 && tras[3][0] >= 35 && tras[0][1] < 50 && tras[3][1] > 80, `se llena de a poco: al año ${tras[0][0]} chicos y nombre ${tras[0][1]}; a los cuatro, ${tras[3][0]} y ${tras[3][1]}`);
  const deOtroClub = p.mundo.jugadores.filter((j) => j.esNpc && !j.retirado && j.clubId !== p.entrenador.clubId).sort((x, y) => distanciaKm(x.zona, e.zona) - distanciaKm(y.zona, e.zona));
  const conYSin = (j) => [p.entrenador, { ...p.entrenador, escuelita: undefined }].map((quien) => chanceDeReclutar(p.mundo, quien, j));
  const vecino = deOtroClub.find((j) => conYSin(j)[1] < 0.6);
  const lejano = deOtroClub.at(-1);
  const [con, sin] = conYSin(vecino);
  verificar(con > sin && nombreEnElBarrio(p.entrenador, vecino.zona) > 2 * nombreEnElBarrio(p.entrenador, lejano.zona), `un chico de cerca acepta venir más seguido (de ${Math.round(sin * 100)} a ${Math.round(con * 100)} %), y lejos pesa mucho menos`);
  const local = reputacionEn(p.usuario, 'local');
  semanaDeLaEscuelita(p, { finDeAnio: true });
  verificar(reputacionEn(p.usuario, 'local') > local || local === 100, `cada año suma reputación local (${local} → ${reputacionEn(p.usuario, 'local')})`);
  cambiarEscuelita(p, { dias: 1 });
  for (let s = 0; s < 20; s++) semanaDeLaEscuelita(p, { finDeAnio: false });
  verificar(Math.round(e.chicos) === E.dias[1].lugares && !cambiarEscuelita(p, { dias: 9 }).ok && !cambiarEscuelita(p, {}).ok && cambiarEscuelita(p, { nombre: 'La de Román' }).ok && e.nombre === 'La de Román', 'con menos días entran menos chicos; el nombre se cambia');
}

console.log('3. El chico con talento');
{
  const p = entrenador();
  abrirEscuelita(p, { dias: 3 });
  const cuantos = p.mundo.jugadores.length;
  const chico = hastaQueAparezca(p);
  verificar(chico && chico.edad >= E.talento.edades[0] && chico.edad <= E.talento.edades[1] && potencialReal(chico) > 55 && p.mundo.jugadores.length === cuantos + 1 && chico.tmt, `aparece ${chico.nombre}, ${chico.edad} años, potencial real ${Math.round(potencialReal(chico))}`);
  verificar(p.entrenador.informes[chico.id].observaciones === E.talento.observaciones && chico.clubId && chico.profeId !== p.entrenador.profeId, 'el entrenador ya lo conoce, y mientras tanto entrena en un club de la zona');
  const zona = p.entrenador.escuelita.zona;
  p.entrenador.escuelita.zona = 'escobar';
  clubDe(p).zona = 'laPlata';
  verificar(/lejos/.test(sumarTalento(p).motivo), 'con el club demasiado lejos no se puede sumar');
  Object.assign(p.entrenador.escuelita, { zona });
  clubDe(p).zona = zona;
  verificar(sumarTalento(p).ok && chico.profeId === p.entrenador.profeId && chico.clubId === p.entrenador.clubId && !talentoQueEspera(p) && !sumarTalento(p).ok, 'y si no, pasa a ser alumno suyo aunque el grupo esté completo');
  jugarSemanaEntrenador(p, {});
  verificar(alumnosDe(p).some((a) => a.id === chico.id), 'y sigue la semana que viene');
  p.mundo.anio += 1;
  const otro = hastaQueAparezca(p);
  p.mundo.anio += 1;
  semanaDeLaEscuelita(p, { finDeAnio: false });
  verificar(otro && !talentoQueEspera(p) && otro.clubId, 'si no se decide a tiempo, se queda en su barrio');
}

console.log('4. Sin plata, cerrar y el legado');
{
  const p = entrenador();
  abrirEscuelita(p, { dias: 2 });
  for (let s = 0; s < 60; s++) semanaDeLaEscuelita(p, { finDeAnio: false });
  p.economia.saldo = -100;
  const avisos = [];
  let semanas = 0;
  while (p.entrenador.escuelita && semanas < 100) { avisos.push(...semanaDeLaEscuelita(p, { finDeAnio: false }).frenos.map((f) => f.tipo)); semanas += 1; }
  verificar(avisos.join() === 'escuelitaSinClases,escuelitaCierra' && semanas > 8, `en rojo no hay clases: avisa y, si dura, a las ${semanas} semanas cierra`);
  p.economia.saldo = 3e8;
  verificar(abrirEscuelita(p, { nombre: 'La segunda' }).ok, 'después se puede abrir otra');
  for (let s = 0; s < 52 * 4; s++) semanaDeLaEscuelita(p, { finDeAnio: false });
  const suya = resumenDeEntrenador(p).escuelitas;
  const puntos = (escuelitas) => puntajeDeLegado({ ...resumenDeLegado(p), entrenador: { ...resumenDeEntrenador(p), escuelitas }, metas: [] });
  verificar(suya.length === 2 && suya[0].hasta && !suya[1].hasta && Math.abs(puntos(suya) - puntos([]) - LEGADO.porAnioDeEscuelita * (60 + 208) / 52) < 0.2, `el legado cuenta los años con clases de las dos (${Math.round((puntos(suya) - puntos([])) * 10) / 10} puntos)`);
  p.usuario.edad = 62;
  const vida = retirarseDeEntrenador(p).vida;
  verificar(vida.entrenador.escuelitas[1].nombre === 'La segunda' && vida.entrenador.escuelitas[1].hasta === null, 'al retirarse queda abierta con su nombre');
  const q = entrenador();
  abrirEscuelita(q);
  verificar(cerrarEscuelita(q).ok && !q.entrenador.escuelita && !cerrarEscuelita(q).ok, 'y se puede cerrar a mano');
}

console.log('5. Los mensajes');
{
  const p = entrenador();
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'escuelita' }).datos;
  let v = ver();
  verificar(!v.abierta && v.abrir.puede && v.abrir.zonas.length === 15 && v.abrir.zonas[0].km === 0 && v.dias.length === 3 && v.dias.every((d) => d.puedeAbrirla) && v.abrir.nombreSugerido, `antes de abrirla: ${v.abrir.costo.texto}, desde ${v.dias[0].costoSemanal.texto} por semana, "${v.abrir.nombreSugerido}"`);
  verificar(juego.enviar({ tipo: 'abrirEscuelita', zona: v.abrir.zonas[0].clave, dias: 3 }).ok && (v = ver()).abierta && v.escuelita.nombre && v.dias[2].elegido && !v.abrir, `abierta: ${v.escuelita.chicos} chicos en ${v.escuelita.zona.nombre}, "${v.escuelita.renombre.texto}"`);
  verificar(juego.enviar({ tipo: 'cambiarEscuelita', dias: 2 }).ok && ver().escuelita.lugares === E.dias[2].lugares && !juego.enviar({ tipo: 'sumarTalento' }).ok, 'cambia los días; sin nadie esperando no se suma a nadie');
  const talento = structuredClone(E.talento);
  E.talento.chancePorChico = 1;
  let freno = null;
  for (let i = 0; i < 40 && !freno; i++) {
    const estado = juego.enviar({ tipo: 'estado' }).estado;
    if (estado.estado !== 'frenoPendiente') juego.enviar({ tipo: 'continuar' }); else if (estado.freno.tipo === 'talentoDeLaEscuelita') freno = estado.freno;
    else juego.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' });
  }
  Object.assign(E.talento, talento);
  verificar(freno && freno.porDefecto === 'esperar' && freno.datos.chico.potencial.desde < freno.datos.chico.potencial.hasta, `el freno: "${freno?.texto}" (${freno?.opciones.map((o) => o.texto).join(' / ')})`);
  if (freno?.opciones.some((o) => o.clave === 'sumar')) verificar(juego.enviar({ tipo: 'responder', freno: freno.id, clave: 'sumar' }).ok && alumnosDe(p).some((a) => a.id === freno.datos.chico.id), 'y se suma desde ahí');
  else verificar(false, 'tenía que poder sumarlo');
  juego.enviar({ tipo: 'responderTodos' });
  v = ver();
  verificar(v.talentos[0].sumado && v.talentos[0].esTuAlumno && !v.talento, 'la pantalla cuenta a los que pasaron');
  const legado = juego.enviar({ tipo: 'ver', pantalla: 'legado' }).datos.vidaActual.entrenador.escuelitas;
  verificar(legado.length === 1 && legado[0].sigueAbierta && juego.enviar({ tipo: 'cerrarEscuelita' }).ok && ver().anteriores.length === 1, 'está en el legado, y cerrada pasa a las anteriores');
}

console.log(`6. ${aniosDeComparacion} años con la escuelita llena y sin ella`);
{
  const jugar = (con) => {
    const p = entrenador();
    if (con) { abrirEscuelita(p, { dias: 3 }); Object.assign(p.entrenador.escuelita, { chicos: 36, renombre: 80 }); }
    for (let s = 0; s < 52 * aniosDeComparacion && p.etapa === 'entrenador'; s++) {
      p.economia.saldo = 3e8;
      if (!con) delete p.entrenador.escuelita;
      const r = jugarSemanaEntrenador(p, decisionesDelEntrenador(p));
      responderFrenosDelEntrenador(p, r.frenos);
    }
    const alumnos = alumnosDe(p);
    const media = (f) => alumnos.reduce((s, a) => s + f(a), 0) / Math.max(1, alumnos.length);
    return { p, alumnos: alumnos.length, nivel: media(nivelGeneral), potencial: media(potencialReal), talentos: p.entrenador.escuelita?.talentos ?? [], prestigio: p.entrenador.prestigio, poblacion: p.mundo.jugadores.filter((j) => !j.retirado).length };
  };
  const [con, sin] = [jugar(true), jugar(false)];
  const linea = (x) => `${x.alumnos} alumnos, nivel ${x.nivel.toFixed(1)}, potencial ${x.potencial.toFixed(1)}, prestigio ${x.prestigio.toFixed(1)}`;
  console.log(`      con: ${linea(con)}; aparecieron ${con.talentos.length} (${con.talentos.filter((t) => t.sumado).length} sumados)`);
  console.log(`      sin: ${linea(sin)}`);
  verificar(con.talentos.length <= Math.ceil(aniosDeComparacion * 1.2), 'los talentos son pocos');
  verificar(con.poblacion <= sin.poblacion + 3, `la población del mundo no crece (${con.poblacion} y ${sin.poblacion})`);
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
