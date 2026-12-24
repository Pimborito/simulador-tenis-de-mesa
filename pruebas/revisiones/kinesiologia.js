// Revisión de la kinesiología (v0.39): la sesión protege y acorta lesiones y vueltas con sus topes, la franja de la semana (edad, costo,
// bloqueo con deuda, tope de sesiones útiles), la derivación de un alumno y el kinesiólogo del club (sueldo, sesiones gratis), los
// decisores automáticos y que se guarda, se carga y se migra del formato 8 al 9.
// Uso: node pruebas/revisiones/kinesiologia.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { alumnosDelEntrenador, recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { fundarClub } from '../../engine/club/fundar.js';
import { gastosFijosDelClub } from '../../engine/club/caja.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { ponerKinesiologo, sesionesDelKinesiologo } from '../../engine/club/personal.js';
import { aplicarLesion, sesionDeKinesiologia, riesgoPorEstado } from '../../engine/lesiones.js';
import { DIAS } from '../../data/actividades.js';
import { KINESIOLOGIA, LESIONES } from '../../data/lesiones.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

const lesionada = (p, gravedad, semanas, zona = 'muneca') => { p.usuario.estado.lesion = { zona, gravedad, semanasRestantes: semanas, recaida: false }; };

console.log('1. Una sesión');
const a = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
verificar(a.usuario.estado.kine === 0 && riesgoPorEstado(a.usuario) === 1, 'sano y sin cuidado: sin protección y riesgo normal');
const acorto0 = sesionDeKinesiologia(a.usuario);
verificar(!acorto0 && a.usuario.estado.kine === KINESIOLOGIA.semanasDeProteccion && riesgoPorEstado(a.usuario) === KINESIOLOGIA.riesgoSana, 'una sesión sano protege y baja el riesgo');
a.usuario.estado.kine = 0;
a.usuario.estado.volviendo = { zona: 'codo', semanasRestantes: 4 };
verificar(riesgoPorEstado(a.usuario) === LESIONES.riesgoVolviendo, 'volviendo sin cuidado: riesgo alto');
a.usuario.estado.kine = 1;
verificar(riesgoPorEstado(a.usuario) === KINESIOLOGIA.riesgoVolviendo && KINESIOLOGIA.riesgoVolviendo < LESIONES.riesgoVolviendo, 'volviendo con cuidado: el riesgo baja');
a.usuario.estado.volviendo = null; a.usuario.estado.kine = 0;

lesionada(a, 'media', 5);
const r1 = sesionDeKinesiologia(a.usuario);
verificar(!r1 && a.usuario.estado.lesion.semanasRestantes === 5, 'la primera sesión no acorta (suma progreso)');
const r2 = sesionDeKinesiologia(a.usuario);
verificar(r2 && a.usuario.estado.lesion.semanasRestantes === 4 && a.usuario.estado.lesion.acortadas === 1, 'la segunda acorta una semana');
for (let i = 0; i < 12; i++) sesionDeKinesiologia(a.usuario);
verificar(a.usuario.estado.lesion.acortadas === KINESIOLOGIA.maximoAcortado.media && a.usuario.estado.lesion.semanasRestantes === 3, 'una lesión media se acorta como mucho 2 semanas por más sesiones que haga');
lesionada(a, 'leve', 2);
for (let i = 0; i < 6; i++) sesionDeKinesiologia(a.usuario);
verificar(a.usuario.estado.lesion.semanasRestantes === 1, 'una lesión nunca baja de una semana');
lesionada(a, 'grave', 20);
for (let i = 0; i < 30; i++) sesionDeKinesiologia(a.usuario);
verificar(a.usuario.estado.lesion.acortadas === KINESIOLOGIA.maximoAcortado.grave && a.usuario.estado.lesion.semanasRestantes === 14, 'una grave se acorta como mucho 6 semanas');
a.usuario.estado.lesion = null;
a.usuario.estado.volviendo = { zona: 'codo', semanasRestantes: 5 };
for (let i = 0; i < 20; i++) sesionDeKinesiologia(a.usuario);
verificar(a.usuario.estado.volviendo.semanasRestantes === 5 - KINESIOLOGIA.maximoAcortadoVuelta, 'la vuelta se acorta hasta su tope');

console.log('2. La franja de la semana');
const b = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
b.economia.saldo = 5e6;
const conKine = (plantilla, n) => {
  let puestas = 0;
  for (const d of DIAS) for (const f of ['manana', 'tarde', 'noche']) if (puestas < n && ['libre', 'hobby', 'descanso'].includes(plantilla[d][f].tipo)) { plantilla[d][f] = { tipo: 'kinesiologia' }; puestas += 1; }
  return plantilla;
};
lesionada(b, 'media', 6);
const saldoAntes = b.economia.saldo;
const dec = decisionesDeLaSemana(b);
conKine(dec.plantilla, 4);
const rs = jugarSemana(b, dec);
verificar(b.usuario.estado.lesion?.semanasRestantes <= 4, `4 sesiones con una lesión media de 6 semanas la dejan en ${b.usuario.estado.lesion?.semanasRestantes} (restó el cierre de la semana)`);
verificar(b.economia.saldo < saldoAntes, 'las sesiones cuestan plata');
responderFrenos(b, rs.frenos);

const c = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
c.economia.saldo = 5e6;
const decC = decisionesDeLaSemana(c);
conKine(decC.plantilla, 6);
jugarSemana(c, decC);
verificar(c.usuario.estado.kine >= 1, 'sano, una semana con sesiones deja la protección activa');

const chico = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' });
chico.usuario.edad = 10;
const decH = decisionesDeLaSemana(chico);
conKine(decH.plantilla, 2);
const saldoH = chico.economia.saldo;
jugarSemana(chico, decH);
verificar(chico.usuario.estado.kine === 0, 'a los 10 años no hace kinesiología (la franja queda libre)');

const sinPlata = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
sinPlata.economia.saldo = -sinPlata.economia.indice * 5e9;
lesionada(sinPlata, 'media', 6);
const decS = decisionesDeLaSemana(sinPlata);
conKine(decS.plantilla, 4);
const rS = jugarSemana(sinPlata, decS);
verificar(rS.frenos.some((f) => f.tipo === 'sinPlata') && (sinPlata.usuario.estado.lesion?.acortadas ?? 0) === 0, 'con deuda grave se bloquea la kinesiología y la lesión no se acorta');

const tope = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
tope.economia.saldo = 5e7;
lesionada(tope, 'grave', 25);
const decT = decisionesDeLaSemana(tope);
conKine(decT.plantilla, 8);
jugarSemana(tope, decT);
verificar((tope.usuario.estado.lesion?.acortadas ?? 0) <= Math.ceil(KINESIOLOGIA.sesionesUtilesPorSemana * KINESIOLOGIA.progresoPorSesion), `las sesiones que pasan del tope útil no suman (acortó ${tope.usuario.estado.lesion?.acortadas})`);

console.log('3. El decisor automático del jugador');
const d = crearPartida({ semilla, arranque: 'deGrande', edad: 22, estilo: 'defensor', familia: 'media' });
d.economia.saldo = 5e6;
const nKine = (dec) => DIAS.flatMap((x) => ['manana', 'tarde', 'noche'].map((f) => dec.plantilla[x][f].tipo)).filter((t) => t === 'kinesiologia').length;
verificar(nKine(decisionesDeLaSemana(d)) === 0, 'sano no pone kinesiología');
lesionada(d, 'leve', 2);
verificar(nKine(decisionesDeLaSemana(d)) === 0, 'con una lesión leve tampoco');
lesionada(d, 'media', 4);
verificar(nKine(decisionesDeLaSemana(d)) === 2, 'con una lesión media pone 2 sesiones');
d.usuario.estado.lesion = null; d.usuario.estado.volviendo = { zona: 'codo', semanasRestantes: 2 };
verificar(nKine(decisionesDeLaSemana(d)) === 2, 'volviendo de una media también');
d.economia.saldo = -1000;
verificar(nKine(decisionesDeLaSemana(d)) === 0, 'sin plata no pone');

console.log('4. Alumnos y club');
function entrenador() {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
  retirarse(p);
  iniciarComoAyudante(p, p.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(p, p.entrenador.clubId);
  Object.assign(p.entrenador, { semanasEnElRol: 150, prestigio: 8 });
  p.entrenador.formacion.nivel = 1;
  for (const j of p.mundo.jugadores.filter((x) => x.clubId === p.entrenador.clubId && !x.retirado && x.edad >= 12).slice(0, 8)) recibirAlumno(j, p.entrenador, p.azar);
  p.economia.saldo = 6e6;
  return p;
}
const e = entrenador();
const alumnos = alumnosDelEntrenador(e.mundo, e.entrenador);
verificar(alumnos.length >= 3, 'el entrenador tiene alumnos para probar');
const lesionadoA = alumnos[0];
lesionadoA.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 6, recaida: false };
const decisiones = decisionesDelEntrenador(e);
verificar(decisiones.kinesiologia?.includes(lesionadoA.id), 'el decisor deriva al alumno con una lesión media');
const sano = alumnos.find((x) => x.id !== lesionadoA.id);
verificar(!decisiones.kinesiologia.includes(sano.id), 'y no al sano');
const gastoAntes = e.economia.anual?.gastos?.kinesiologiaDeAlumnos ?? 0;
const semanasAntes = lesionadoA.estado.lesion.semanasRestantes;
jugarSemanaEntrenador(e, { ...decisiones, kinesiologia: [lesionadoA.id] });
verificar((e.economia.anual?.gastos?.kinesiologiaDeAlumnos ?? 0) > gastoAntes, 'derivar a un alumno cuesta plata (kinesiologiaDeAlumnos)');
verificar(lesionadoA.estado.kine >= 1 || !lesionadoA.estado.lesion, 'el alumno quedó con la protección o ya se curó');
verificar(!lesionadoA.estado.lesion || lesionadoA.estado.lesion.semanasRestantes <= semanasAntes - 1, 'y la lesión avanzó al menos la semana normal');
const e2 = entrenador();
const al2 = alumnosDelEntrenador(e2.mundo, e2.entrenador)[0];
al2.estado.lesion = { zona: 'tobillo', gravedad: 'media', semanasRestantes: 6, recaida: false };
sesionDeKinesiologia(al2); sesionDeKinesiologia(al2);
verificar(al2.estado.lesion.semanasRestantes === 5, 'dos sesiones a un alumno le acortan una semana');

const clubP = entrenador();
clubP.economia.saldo = 5e7;
clubP.economia.recientes = Array(8).fill(1000000);
const rf = fundarClub(clubP, { nombre: 'Club de prueba', zona: 'berazategui', mesas: 6, aporte: 2e7, prestamo: 0 });
verificar(rf.ok && clubP.club && clubP.club.kinesiologo === false, `un club recién fundado no tiene kinesiólogo${rf.ok ? '' : ` (${rf.motivo})`}`);
const gastoSin = gastosFijosDelClub(clubP);
ponerKinesiologo(clubP, true);
verificar(gastosFijosDelClub(clubP) > gastoSin, 'con kinesiólogo los gastos fijos del club suben por su sueldo');
const sociosLesionados = clubP.mundo.jugadores.filter((j) => j.clubId === clubP.club.clubId && !j.retirado).slice(0, 3);
for (const j of sociosLesionados) j.estado.lesion = { zona: 'codo', gravedad: 'media', semanasRestantes: 5, recaida: false };
const atendidos = sesionesDelKinesiologo(clubP);
verificar(atendidos >= 3 && sociosLesionados.every((j) => j.estado.kine === KINESIOLOGIA.semanasDeProteccion), `el kinesiólogo atiende a los socios lesionados (${atendidos})`);
ponerKinesiologo(clubP, false);
verificar(sesionesDelKinesiologo(clubP) === 0, 'sin kinesiólogo no atiende a nadie');
const sociosDelPropio = () => clubP.mundo.jugadores.filter((j) => j.clubId === clubP.club.clubId && !j.retirado).length;
clubP.club.caja.saldo = 5e9;
verificar(sociosDelPropio() < 25 && decisionesDelClub(clubP).kinesiologo === undefined, 'el decisor del club no lo contrata con pocos socios aunque tenga plata');
for (const j of clubP.mundo.jugadores.filter((x) => x.clubId !== clubP.club.clubId && !x.retirado).slice(0, 30)) j.clubId = clubP.club.clubId;
verificar(decisionesDelClub(clubP).kinesiologo === true, 'con 25 socios o más y la caja llena lo contrata');
clubP.club.caja.saldo = 0;
verificar(decisionesDelClub(clubP).kinesiologo !== true, 'con la caja vacía no');
ponerKinesiologo(clubP, true);
const rj = jugarSemanaEntrenador(clubP, { ...decisionesDelEntrenador(clubP), club: { kinesiologo: true } });
responderFrenosDelEntrenador(clubP, rj.frenos);
verificar(clubP.club.kinesiologo === true && clubP.club.caja.anual.gastos.kinesiologo > 0, 'la caja del club registra el sueldo del kinesiólogo');
const rsin = jugarSemanaEntrenador(clubP, { ...decisionesDelEntrenador(clubP), club: { kinesiologo: false } });
verificar(clubP.club.kinesiologo === false, 'la decisión del dueño lo saca');

console.log('5. Guardado y migración');
const copia = desempaquetar(empaquetar(c));
verificar(copia.usuario.estado.kine === c.usuario.estado.kine && copia.version === VERSION_PARTIDA, 'guardar y cargar conserva la protección');
delete c.usuario.estado.kine;
for (const j of c.mundo.jugadores) delete j.estado.kine;
const migrada = desempaquetar(empaquetar({ ...c, version: 8 }));
verificar(migrada.version === VERSION_PARTIDA && migrada.usuario.estado.kine === 0 && migrada.mundo.jugadores.every((j) => j.estado.kine === 0), 'una partida del formato 8 se migra a la actual con protección 0');
delete clubP.club.kinesiologo;
for (const j of clubP.mundo.jugadores) delete j.estado.kine;
delete clubP.usuario.estado.kine;
const migradaClub = desempaquetar(empaquetar({ ...clubP, version: 8 }));
verificar(migradaClub.club.kinesiologo === false, 'el club propio de una partida del formato 8 queda sin kinesiólogo');

console.log('\nUna lesión grave no le termina la carrera a un chico (v0.118.0)');
{
  const siempre = { chance: () => true };
  const lesionar = (edad, esNpc) => {
    const j = { edad, esNpc, estado: { animo: 50, estres: 30 }, historial: { lesiones: 0 } };
    aplicarLesion(j, { zona: 'hombro', gravedad: 'grave', semanasRestantes: 20 }, siempre);
    return j;
  };
  const [chico, grande, delMundo] = [lesionar(17, false), lesionar(18, false), lesionar(12, true)];
  verificar(!chico.estado.lesion.terminaCarrera && chico.estado.lesion.semanasRestantes === 30, 'a los 17 la vuelta le lleva la mitad más de tiempo y sigue jugando');
  verificar(!delMundo.retirado && lesionar(30, true).retirado, 'lo mismo para los del mundo');
  verificar(grande.estado.lesion.terminaCarrera && grande.estado.lesion.semanasRestantes === 20, 'desde los 18, como antes');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
