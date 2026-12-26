// Revisión de la escuela en el calendario (v0.121.0): cuándo hay clases, qué pasa con las mañanas en las vacaciones, los campamentos en época de clases, elegir
// cuándo estudiar (v0.138.0) y cuánto cambia el nivel aprovechar las vacaciones. Mira engine/carrera/escuela.js, data/escuela.js y engine/carrera/campamento.js.
// Uso: node pruebas/revisiones/escuela.js [personas]   (1 o 2 minutos con 8)
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0". En la tabla, usar las mañanas de vacaciones de los 10 a los 18 casi no mueve el nivel
// (menos de 2 puntos a los 18 y de 0,8 a los 28, aun entrenando las cinco): lo que suma la sesión se lo lleva el cansancio.

import { EXAMENES, FALTAR_A_LA_ESCUELA } from '../../data/escuela.js';
import { EVENTOS } from '../../data/eventosDeVida.js';
import { cumpleLasCondiciones } from '../../engine/eventos.js';
import { DIAS } from '../../data/actividades.js';
import { crearAzar } from '../../engine/azar.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { profeDelJugador } from '../../engine/carrera/profe.js';
import { puedeIrDeCampamento } from '../../engine/carrera/campamento.js';
import { hayClases, semanasDeVacaciones, sePoneAlDia } from '../../engine/carrera/escuela.js';
import { planDelProfe } from '../../engine/carrera/planDelProfe.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { nivelGrupoClub } from '../../engine/mundo.js';
import { plantillaTipica, simularSemana } from '../../engine/semana.js';
import { crearJuego } from '../../api/juego.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const personas = argumento(0, 8);
const chico = (familia = 'pudiente', edad = 14, semana = 3) => {
  const p = crearPartida({ semilla: 5, arranque: 'deChico', zona: 'caba', familia, mundo: { cantidadJugadores: 200 } });
  p.usuario.edad = edad; p.mundo.semana = semana; p.economia.saldo = 5e6;
  return p;
};
const ver = (p, pantalla) => crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla }).datos;
const mananas = (p) => ver(p, 'plantilla').dias.slice(0, 5).map((d) => d.franjas[0]);
const jugado = (p) => p.ultimaSemana.cronologia.franjas;

console.log('1. El calendario');
const sinClases = Array.from({ length: 52 }, (_, i) => i + 1).filter((s) => !hayClases(s));
verificar(sinClases.length === 11 && EXAMENES.semanas.every(hayClases), `semanas sin clases: ${sinClases.join(', ')}; los exámenes caen todos con clases`);
verificar(semanasDeVacaciones(chico('pudiente', 14, 52)) === 9 && semanasDeVacaciones(chico('pudiente', 14, 8)) === 1 && semanasDeVacaciones(chico('pudiente', 14, 20)) === 0, 'cuenta las que quedan, también al pasar de año');
verificar(semanasDeVacaciones(chico('pudiente', 19)) === 0, 'al que ya terminó la escuela no le cambia nada');

console.log('\n2. Las mañanas');
{
  const p = chico('pudiente', 14, 7);
  verificar(mananas(p).every((f) => !f.fija) && mananas(chico('pudiente', 14, 20)).every((f) => f.fija), 'en vacaciones son suyas y con clases son de la escuela');
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'poner', dia: 'martes', franja: 'manana', actividad: { tipo: 'hobby', hobby: 'series' } });
  juego.enviar({ tipo: 'poner', dia: 'lunes', franja: 'noche', actividad: { tipo: 'descanso' } });
  juego.enviar({ tipo: 'continuar' });
  const q = juego._partida();
  const manana = (dia) => jugado(q).find((f) => f.dia === dia && f.franja === 'manana');
  verificar(q.mundo.semana === 8 && manana('martes').realizado.tipo === 'hobby' && manana('lunes').realizado.tipo === 'libre' && !manana('lunes').motivos.length, 'juega lo que puso, sin escuela y sin avisos de más');
  verificar(mananas(q)[1].actividad.tipo === 'hobby', 'la semana siguiente de vacaciones sigue igual');
  jugarSemana(q, {});
  jugarSemana(q, {});
  verificar(DIAS.slice(0, 5).every((d) => manana(d).realizado.tipo === 'escuela' && !manana(d).motivos.length) && jugado(q).find((f) => f.dia === 'lunes' && f.franja === 'noche').realizado.tipo === 'descanso', 'cuando empiezan las clases vuelve la escuela sola y el resto de su semana queda');
  const v = desempaquetar(empaquetar(q));
  v.mundo.semana = 29;
  verificar(mananas(v)[1].actividad.tipo === 'hobby', 'y en las próximas vacaciones, guardada y cargada, recupera lo que hacía');
  const { escuela } = ver(chico('pudiente', 14, 7), 'inicioJugador');
  verificar(escuela.deVacaciones && escuela.semanasDeVacaciones === 2 && ver(chico('pudiente', 19), 'inicioJugador').escuela === null, `lo dice: "${escuela.texto}"`);
  const descansado = chico('pudiente', 16, 3);
  descansado.usuario.carga = { ...descansado.usuario.carga, habitual: 60 };
  const plan = planDelProfe(descansado);
  verificar(['fisico', 'porCuenta'].some((t) => DIAS.slice(0, 5).some((d) => plan.plantilla[d].manana.tipo === t)) && plan.motivos.some((m) => m.clave === 'vacaciones'), `el plan del profe también las usa (${DIAS.slice(0, 5).map((d) => plan.plantilla[d].manana.tipo).join(', ')})`);
}

{
  const examenes = EVENTOS.lista.find((e) => e.id === 'epocaDeExamenes');
  verificar(cumpleLasCondiciones(chico('pudiente', 14, 20), examenes) && !cumpleLasCondiciones(chico('pudiente', 14, 5), examenes), 'el evento de los exámenes no sale en vacaciones');
}

console.log('\n3. Los campamentos con clases');
{
  const puede = (...a) => puedeIrDeCampamento(chico(...a), 'tecnico');
  verificar(puede('media', 14, 5).ok && puede('pudiente', 14, 20).ok && puede('media', 20, 20).ok, 'en vacaciones va cualquiera; con clases, si la familia lo deja; de grande, como siempre');
  verificar(puede('media', 14, 20).motivo === FALTAR_A_LA_ESCUELA.motivos.familia && EXAMENES.semanas.every((s) => puede('apretada', 14, s).motivo === FALTAR_A_LA_ESCUELA.motivos.examenes), 'la familia que pone el estudio primero no lo deja, y en exámenes ninguna');
  const p = chico('pudiente', 14, 20);
  verificar(Boolean(ver(p, 'plantilla').campamento.faltaALaEscuela) && ver(chico(), 'plantilla').campamento.faltaALaEscuela === null, `lo avisa antes: "${ver(p, 'plantilla').campamento.faltaALaEscuela}"`);
  jugarSemana(p, { campamento: 'tecnico' });
  const horas = [];
  for (let i = 0; i < 3; i++) { p.usuario.estado.lesion = null; const toca = sePoneAlDia(p); jugarSemana(p, {}); horas.push([toca, jugado(p).filter((f) => f.realizado.tipo === 'estudiar').length]); }
  verificar(JSON.stringify(horas) === JSON.stringify([[true, 2], [true, 2], [false, 0]]), `después se pone al día dos semanas (${horas.map((h) => h[1]).join(', ')} franjas)`);
  p.mundo.semana = 40;
  verificar(puedeIrDeCampamento(p, 'tecnico').motivo === FALTAR_A_LA_ESCUELA.motivos.yaFalto, 'y ese año ya no puede faltar de nuevo');
  p.mundo.anio += 1; p.mundo.semana = 20;
  verificar(puedeIrDeCampamento(p, 'tecnico').ok, 'al año siguiente, sí');
  const antes = chico('pudiente', 14, 28);
  jugarSemana(antes, { campamento: 'tecnico' });
  const enReceso = sePoneAlDia(antes); antes.mundo.semana = 31;
  verificar(!enReceso && sePoneAlDia(antes), 'si faltó justo antes del receso, se pone al día a la vuelta');
  const deVacaciones = chico('media', 14, 5);
  jugarSemana(deVacaciones, { campamento: 'tecnico' });
  verificar(!deVacaciones.usuario.faltoALaEscuela && deVacaciones.usuario.ultimoCampamento, 'en vacaciones no debe nada');
}

console.log('\n4. Elegir cuándo estudiar');
{
  const abrir = (p) => { const juego = crearJuego({ partida: p, autoguardar: false }); juego.enviar({ tipo: 'ajustes', ajustes: { modo: 'ninguno' } }); return {
    p, juego, plantilla: () => juego.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos, estudiar: (dia, franja) => juego.enviar({ tipo: 'poner', dia, franja, actividad: { tipo: 'estudiar' } }),
    semana: () => { let r = juego.enviar({ tipo: 'continuar' }); for (let i = 0; i < 50 && r.ok && r.estado.estado === 'frenoPendiente'; i++) r = juego.enviar({ tipo: 'responderTodos' }); return r; },
  }; };
  const franja = (v, dia, f) => v.dias.find((d) => d.dia === dia).franjas.find((x) => x.franja === f);
  const estudio = (p) => p.ultimaSemana.cronologia.franjas.filter((f) => f.realizado.tipo === 'estudiar').map((f) => `${f.dia}:${f.franja}`).join();
  const enExamenes = (semana = 26) => abrir(chico('media', 14, semana));

  const sin = abrir(chico('media', 14, 20));
  verificar(sin.plantilla().estudio === null && !sin.plantilla().catalogo.some((c) => c.tipo === 'estudiar') && !sin.estudiar('lunes', 'noche').ok, `las semanas que no le toca, no se puede: "${sin.estudiar('lunes', 'noche').motivo}"`);

  const solo = enExamenes();
  const antes = solo.plantilla();
  const dice = antes.estudio.automaticas.map((x) => `${x.dia}:${x.franja}`).join();
  verificar(antes.estudio.automaticas.length === 2 && antes.estudio.automaticas.every((x) => franja(antes, x.dia, x.franja).estudio === 'automatico' && franja(antes, x.dia, x.franja).actividad.tipo !== 'estudiar') && antes.catalogo.some((c) => c.tipo === 'estudiar'), `sin elegir, dice cuáles usa: "${antes.estudio.texto}"`);
  solo.semana();
  verificar(estudio(solo.p) === dice, 'y son las que después usa');

  const j = enExamenes();
  const era = franja(j.plantilla(), 'martes', 'noche').texto;
  verificar(j.estudiar('martes', 'noche').ok && franja(j.plantilla(), 'martes', 'noche').estudio === 'elegido' && j.plantilla().estudio.automaticas.length === 1, `elige una: "${j.plantilla().estudio.texto}"`);
  verificar(j.estudiar('sabado', 'tarde').ok && !j.plantilla().estudio.automaticas.length && j.plantilla().cambiada, `elige las dos: "${j.plantilla().estudio.texto}"`);
  verificar(!j.estudiar('lunes', 'noche').ok && !j.estudiar('lunes', 'manana').ok, `ni de más ni en la escuela: "${j.estudiar('lunes', 'noche').motivo}"; "${j.estudiar('lunes', 'manana').motivo}"`);
  verificar(j.juego.enviar({ tipo: 'quitarEstudio', dia: 'martes', franja: 'noche' }).ok && franja(j.plantilla(), 'martes', 'noche').texto === era && !j.juego.enviar({ tipo: 'quitarEstudio', dia: 'martes', franja: 'noche' }).ok, `la saca y vuelve a lo que tenía: ${era}`);
  j.juego.enviar({ tipo: 'poner', dia: 'sabado', franja: 'tarde', actividad: { tipo: 'descanso' } });
  verificar(franja(j.plantilla(), 'sabado', 'tarde').actividad.tipo === 'descanso' && !j.plantilla().estudio.elegidas.length, 'si ahí pone otra cosa, deja de estudiar ahí');
  j.estudiar('martes', 'noche');
  verificar(j.juego.enviar({ tipo: 'descartarPlantilla' }).ok && !j.plantilla().estudio.elegidas.length && !j.plantilla().cambiada, 'descartar los cambios también saca el estudio');
  j.estudiar('martes', 'noche'); j.estudiar('jueves', 'noche');
  j.semana();
  verificar(estudio(j.p) === 'martes:noche,jueves:noche' && j.p.ultimaSemana.cronologia.franjas.filter((f) => f.realizado.tipo === 'estudiar').every((f) => f.previsto.tipo === 'estudiar' && !f.motivos.length), 'estudia cuando eligió, y la cronología no lo cuenta como un cambio');
  j.p.usuario.estado.lesion = null;
  const v = j.plantilla();
  verificar(franja(v, 'martes', 'noche').texto === era && !v.estudio.elegidas.length && !DIAS.some((d) => Object.values(j.p.usuario.plantilla[d]).some((a) => a.tipo === 'estudiar')), 'vale solo esa semana: la siguiente vuelve a lo que tenía');

  const conCurso = enExamenes();
  conCurso.estudiar('sabado', 'manana');
  conCurso.juego.enviar({ tipo: 'decidir', decision: { curso: true } });
  verificar(!conCurso.plantilla().estudio.elegidas.length && conCurso.plantilla().estudio.automaticas.length === 2 && !conCurso.estudiar('domingo', 'manana').ok, 'el fin de semana del curso no cuenta como estudio');
  const alDia = abrir(chico('pudiente', 14, 20));
  jugarSemana(alDia.p, { campamento: 'tecnico' });
  alDia.p.usuario.estado.lesion = null;
  verificar(alDia.estudiar('domingo', 'noche').ok && alDia.plantilla().estudio.motivo === 'a ponerse al día con la escuela', 'también al ponerse al día después de un campamento');
  const conPlan = enExamenes();
  conPlan.p.usuario.semanaDelProfe = true;
  conPlan.estudiar('martes', 'noche'); conPlan.estudiar('jueves', 'noche');
  conPlan.semana();
  verificar(estudio(conPlan.p) === 'martes:noche,jueves:noche', 'y con la semana armada por el profe');
}

console.log(`\n5. Cuánto suma aprovechar las vacaciones (${personas} personas, 4 sesiones por semana en un club mediano)`);
{
  const FISICO = { tipo: 'fisico', ejercicios: ['fisicoFondo'], intensidad: 'normal' };
  const SOLO = { tipo: 'porCuenta', ejercicios: ['canastoSaques'], intensidad: 'normal' };
  const USOS = {
    'con escuela todo el año (como antes)': null,
    'mañanas libres': {},
    'dos mañanas': { martes: FISICO, jueves: SOLO },
    'las cinco': { lunes: SOLO, martes: FISICO, miercoles: SOLO, jueves: FISICO, viernes: SOLO },
  };
  const llega = (uso, semilla) => {
    const { usuario: u, mundo } = crearPartida({ semilla, arranque: 'deChico', zona: 'caba', familia: 'media', sexo: 'm', estilo: 'allround' });
    const azar = crearAzar(semilla * 31);
    Object.assign(u, { clubId: 'fenix', profeId: null });
    const club = mundo.clubes.find((c) => c.id === 'fenix');
    const base = plantillaTipica({ edad: 15, dedicacion: 4, estilo: u.estilo, azar: crearAzar(4) });
    const libre = uso && Object.fromEntries(DIAS.map((d, i) => [d, i < 5 ? { ...base[d], manana: uso[d] ?? { tipo: 'libre' } } : base[d]]));
    const niveles = {}; let lesiones = 0;
    for (let semana = 0; semana < 52 * 18; semana++) {
      const deVacaciones = uso && u.edad < 18 && !hayClases((semana % 52) + 1);
      simularSemana(u, deVacaciones ? libre : base, { azar, club, profe: profeDelJugador(club, u), nivelSparring: nivelGrupoClub(mundo, 'fenix') });
      if (u.estado.lesion) { lesiones += 1; u.estado.lesion = null; }
      if (semana % 52 === 51) { u.edad += 1; if ([14, 18, 28].includes(u.edad)) niveles[u.edad] = nivelGeneral(u); }
    }
    return { ...niveles, lesiones };
  };
  const filas = Object.entries(USOS).map(([nombre, uso]) => {
    const todas = Array.from({ length: personas }, (_, i) => llega(uso, i + 1));
    const media = (k) => todas.reduce((s, x) => s + x[k], 0) / personas;
    const fila = { 14: media(14), 18: media(18), 28: media(28) };
    console.log(`      ${nombre.padEnd(38)} a los 14: ${fila[14].toFixed(1)} | a los 18: ${fila[18].toFixed(1)} | a los 28: ${fila[28].toFixed(1)} | lesiones ${media('lesiones').toFixed(1)}`);
    return fila;
  });
  verificar(filas.every((f) => f[18] - filas[0][18] < 2 && Math.abs(f[28] - filas[0][28]) < 0.8), 'casi no mueve el nivel de chico ni a dónde llega de grande');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
