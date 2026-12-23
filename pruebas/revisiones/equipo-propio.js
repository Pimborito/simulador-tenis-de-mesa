// Revisión del equipo propio del entrenador (v0.99.0): engine/entrenador/equipoPropio.js y api/vistas/equipoPropio.js.
// Uso: node pruebas/revisiones/equipo-propio.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira quién puede contratar, qué hace cada uno, que cobren, que se vayan si la cuenta queda en rojo, que
// sigan al cambiar de club, el guardado, que sin equipo no quede nada nuevo y los mensajes. Al final compara al mismo grupo un año con los tres y con nadie:
// tiene que notarse, pero no cambiar de nivel al grupo.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { propuestaDeLaSemana } from '../../engine/entrenador/propuestaDeLaSemana.js';
import { contratarEnSuEquipo, despedirDeSuEquipo, sueldoDe } from '../../engine/entrenador/equipoPropio.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { riesgoPorEstado } from '../../engine/lesiones.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { EQUIPO_PROPIO as E, PUESTOS_DEL_EQUIPO } from '../../data/equipoPropio.js';
import { ROLES } from '../../data/entrenador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 8);
function entrenador(iniciar = iniciarComoPrincipal) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  retirarse(p);
  iniciar(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  p.economia.saldo = 5e7;
  return p;
}
const alumnosDe = (p) => alumnosDelEntrenador(p.mundo, p.entrenador);

console.log('1. Contratar');
const ayudante = entrenador(iniciarComoAyudante);
verificar(/principal/.test(contratarEnSuEquipo(ayudante, 'asistente').motivo), 'el ayudante no puede');
const p = entrenador();
verificar(p.entrenador.equipo === undefined, 'sin equipo no se guarda nada nuevo');
p.economia.saldo = sueldoDe(p.economia, 'asistente') * E.semanasParaContratar - 1;
verificar(/guardadas/.test(contratarEnSuEquipo(p, 'asistente').motivo), 'hay que tener guardadas unas semanas de su sueldo');
p.economia.saldo = 5e7;
verificar(contratarEnSuEquipo(p, 'asistente').ok && !contratarEnSuEquipo(p, 'asistente').ok && !contratarEnSuEquipo(p, 'cocinero').ok, 'uno de cada puesto, y solo los que hay');

console.log('2. Qué hace cada uno');
const base = ROLES.principal.accionesPorSemana;
const charlas = { charlas: alumnosDe(p).map((a) => a.id) };
verificar(tiempoDeLaSemana(p).total === base + E.asistente.acciones && propuestaDeLaSemana(p).tiempo.total === base + E.asistente.acciones, `el asistente: de ${base} a ${base + E.asistente.acciones} acciones, también en la propuesta`);
let r = jugarSemanaEntrenador(p, charlas);
verificar(r.acciones.charlas === Math.min(alumnosDe(p).length, base + E.asistente.acciones), `y el motor las deja usar (${r.acciones.charlas} charlas)`);
verificar(Math.abs(p.economia.semana.gastos.equipoPropio / sueldoDe(p.economia, 'asistente') - 1) < 0.02, `cobra su sueldo ($ ${p.economia.semana.gastos.equipoPropio})`);
contratarEnSuEquipo(p, 'preparador');
const sano = () => alumnosDe(p).find((a) => !a.estado.lesion && !a.estado.volviendo && !(a.estado.kine > 0) && !a.residencia);
const antes = riesgoPorEstado(sano());
jugarSemanaEntrenador(p, {});
verificar(antes === 1 && Math.abs(riesgoPorEstado(sano()) - E.preparador.riesgoLesion) < 1e-9, `el preparador: el riesgo de lesión baja a ${E.preparador.riesgoLesion}`);
{
  const [con, sin] = [entrenador(), entrenador()];
  contratarEnSuEquipo(con, 'analista');
  const suyo = alumnosDe(con).find((a) => a.edad >= 14 && a.techos.lecturaTactica - a.atributos.lecturaTactica > 5).id;
  const lectura = (x) => new Map(alumnosDe(x).map((a) => [a.id, a.atributos.lecturaTactica]));
  // La misma semana con y sin video en cada partida: la diferencia es lo que dejó el video.
  const conVideo = (x) => { const y = desempaquetar(empaquetar(x)); jugarSemanaEntrenador(x, { videos: [suyo] }); jugarSemanaEntrenador(y, {}); const b = lectura(y); return [...lectura(x)].filter(([id, v]) => v - b.get(id) > 1e-6).map(([id, v]) => [id, v - b.get(id)]); };
  const [a, b] = [conVideo(con), conVideo(sin)];
  verificar(b.length === 1 && a.length === 1 + E.analista.alumnosDeMas, `el analista: un video le llega a ${a.length} alumnos y no a ${b.length}`);
  verificar(a.find(([id]) => id === suyo)[1] > b[0][1] * 1.3, 'y rinde más');
  const cumple = (x) => x.mundo.jugadores.find((j) => j.id === suyo).planDelEntrenador.cumple;
  verificar(cumple(con) > cumple(sin), `y cumple mejor el plan (${cumple(sin).toFixed(2)} a ${cumple(con).toFixed(2)})`);
}

console.log('3. Se quedan o se van');
const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
verificar(JSON.stringify(cargada.entrenador.equipo) === JSON.stringify(p.entrenador.equipo), 'el guardado los conserva');
iniciarComoPrincipal(p, p.mundo.clubes.find((c) => !c.cerrado && c.id !== p.entrenador.clubId).id);
jugarSemanaEntrenador(p, {});
verificar(p.entrenador.equipo.asistente && p.entrenador.equipo.preparador && tiempoDeLaSemana(p).total === base + E.asistente.acciones, 'si cambia de club, van con él');
verificar(despedirDeSuEquipo(p, 'preparador').ok && !p.entrenador.equipo.preparador && !despedirDeSuEquipo(p, 'preparador').ok, 'se los puede despedir');
contratarEnSuEquipo(p, 'analista');
p.economia.saldo = -5e5;
r = jugarSemanaEntrenador(p, {});
const seVa = r.frenos.find((f) => f.tipo === 'equipoSeVa');
verificar(seVa?.quienes.length === 2 && Object.keys(p.entrenador.equipo).length === 0 && !p.economia.semana.gastos.equipoPropio, 'con la cuenta en rojo se van todos, sin cobrar, y se avisa');

console.log('4. Los mensajes');
const juego = crearJuego({ partida: entrenador(), autoguardar: false });
const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'equipoPropio' }).datos;
const alumno = alumnosDe(juego._partida())[0].id;
juego.enviar({ tipo: 'alternar', clave: 'charlas', id: alumno });
verificar(ver().disponible && ver().gente.length === 3 && ver().gente.every((g) => g.puedeContratarlo && g.efecto && g.sueldo.valor > 0), 'la pantalla trae a los tres con lo que hacen y lo que cobran');
verificar(juego.enviar({ tipo: 'equipoPropio', puesto: 'asistente' }).ok && ver().gente[0].contratado && ver().acciones.total === base + E.asistente.acciones && ver().acciones.usadas === 1, 'contratar suma las acciones y no borra lo decidido en la semana');
verificar(ver().sueldosPorSemana.valor > 0 && ver().semanasQueAlcanza > 100, `dice cuánto se va por semana (${ver().sueldosPorSemana.texto}) y para cuántas alcanza`);
verificar(!juego.enviar({ tipo: 'equipoPropio', puesto: 'asistente' }).ok && juego.enviar({ tipo: 'equipoPropio', puesto: 'asistente', contratar: false }).ok && !ver().gente[0].contratado, 'y despedir lo saca');
juego.enviar({ tipo: 'equipoPropio', puesto: 'analista' });
juego._partida().economia.saldo = -5e5;
const avisos = [];
let e = juego.enviar({ tipo: 'continuar' });
while (e.ok && e.estado.freno) { avisos.push(e.estado.freno); e = juego.enviar({ tipo: 'responder', freno: e.estado.freno.id, clave: 'porDefecto' }); }
verificar(/analista/.test(avisos.find((f) => f.tipo === 'equipoSeVa')?.texto), `el aviso: "${avisos.find((f) => f.tipo === 'equipoSeVa')?.texto}"`);

console.log('5. El mismo grupo un año con los tres y con nadie');
const unAnio = (puestos) => {
  const x = entrenador();
  const grupo = alumnosDe(x);
  const al = (f) => grupo.reduce((s, a) => s + f(a), 0) / grupo.length;
  const [nivel, lectura] = [al(nivelGeneral), al((a) => a.atributos.lecturaTactica)];
  for (let s = 0; s < 52; s++) {
    x.economia.saldo = 4e6; // sin plata de sobra, el decisor no beca ni contrata por su cuenta
    const d = { ...decisionesDelEntrenador(x), beca: null, giras: [], reclutar: [] };
    x.economia.saldo = 5e7;
    x.entrenador.equipo = Object.fromEntries(puestos.map((q) => [q, { desde: { anio: 2027, semana: 1 } }]));
    jugarSemanaEntrenador(x, d);
  }
  return { nivel: al(nivelGeneral) - nivel, lectura: al((a) => a.atributos.lecturaTactica) - lectura };
};
const [con, sin] = [unAnio(PUESTOS_DEL_EQUIPO), unAnio([])];
console.log(`   nivel: +${con.nivel.toFixed(2)} con los tres y +${sin.nivel.toFixed(2)} con nadie; lectura del juego: +${con.lectura.toFixed(2)} y +${sin.lectura.toFixed(2)}`);
verificar(con.nivel - sin.nivel < 1.5, 'ayuda, pero no cambia de nivel al grupo');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
