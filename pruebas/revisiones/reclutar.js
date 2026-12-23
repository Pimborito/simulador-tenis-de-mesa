// Revisión de los lugares para reclutar (v0.102.1): lugaresParaReclutar y reclutar de engine/entrenador/scouting.js y la pantalla `scouting`.
// Uso: node pruebas/revisiones/reclutar.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que los lugares sean aparte del grupo que da el club, que suban con el curso, que se ocupen y se
// liberen, los motivos por los que no se puede, el guardado y lo que muestran las pantallas.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { alumnosDelEntrenador, cupoDeAlumnos } from '../../engine/entrenador/profeDelUsuario.js';
import { lugaresParaReclutar, motivoDeNoReclutar, reclutar } from '../../engine/entrenador/scouting.js';
import { cambiarDeClub, libroDePasesAbierto } from '../../engine/carrera/pases.js';
import { juegaFederacion } from '../../engine/tmt.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { SCOUTING } from '../../data/entrenador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 8);
function entrenador(iniciar) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  retirarse(p);
  iniciar(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  p.entrenador.prestigio = 80;
  return p;
}
const { lugares: base, lugaresPorNivel } = SCOUTING.reclutar;

console.log('1. Los lugares');
const ayudante = entrenador(iniciarComoAyudante);
verificar(lugaresParaReclutar(ayudante.mundo, ayudante.entrenador).total === 0 && /principal/.test(motivoDeNoReclutar(ayudante.mundo, ayudante.entrenador, ayudante.mundo.jugadores[0])), 'el ayudante no recluta');
const p = entrenador(iniciarComoPrincipal);
const { mundo, entrenador: e, azar } = p;
const lugares = () => lugaresParaReclutar(mundo, e);
const alumnos = () => alumnosDelEntrenador(mundo, e);
e.formacion.nivel = 0;
verificar(lugares().total === base && lugares().ocupados === 0, `sin cursos son ${base}, y los chicos que da el club no ocupan ninguno (${alumnos().length} alumnos, cupo ${cupoDeAlumnos(e)})`);
e.formacion.nivel = 3;
verificar(lugares().total === base + 3 * lugaresPorNivel, `con el curso nivel 3 son ${lugares().total}`);

console.log('2. Reclutar');
while (alumnos().length <= cupoDeAlumnos(e)) mundo.jugadores.find((j) => j.esNpc && !j.retirado && j.clubId === e.clubId && j.profeId !== e.profeId).profeId = e.profeId;
const antes = alumnos().length;
const libres = mundo.jugadores.filter((j) => j.esNpc && !j.retirado && !j.residencia && j.edad <= SCOUTING.edadMaxima && j.clubId !== e.clubId && !motivoDeNoReclutar(mundo, e, j));
const traidos = [];
for (const j of libres) { if (!lugares().quedan) break; if (reclutar(mundo, azar, e, j).ok) traidos.push(j); }
verificar(traidos.length === lugares().total && alumnos().length === antes + traidos.length, `con el grupo pasado del cupo se pueden traer ${traidos.length}`);
verificar(/lugares/.test(reclutar(mundo, azar, e, libres.at(-1)).motivo), 'y ninguno más');
const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
verificar(lugaresParaReclutar(cargada.mundo, cargada.entrenador).ocupados === traidos.length, 'el guardado lo conserva');
cambiarDeClub(mundo, traidos[0], mundo.clubes.find((c) => c.id !== e.clubId && !c.cerrado).id);
verificar(lugares().quedan === 1, 'si uno se va, queda su lugar');
jugarSemanaEntrenador(p, {});
verificar(lugares().ocupados === traidos.length - 1, 'y al pasar la semana sigue igual');
const cerrado = Array.from({ length: 52 }, (_, i) => i + 1).find((s) => !libroDePasesAbierto(s));
const federado = mundo.jugadores.find((j) => j.esNpc && !j.retirado && juegaFederacion(j) && j.clubId !== e.clubId);
verificar(/libro/.test(motivoDeNoReclutar({ ...mundo, semana: cerrado }, e, federado)), 'el que compite en la federación espera al libro de pases');

console.log('3. Las pantallas');
const juego = crearJuego({ partida: p, autoguardar: false });
const v = juego.enviar({ tipo: 'ver', pantalla: 'scouting' }).datos;
verificar(v.lugaresParaReclutar.quedan === 1 && v.grupo.lugares === 1 && v.candidatos.some((c) => c.puedeReclutar) === v.candidatos.some((c) => !c.motivoDeNo), `scouting: ${JSON.stringify(v.lugaresParaReclutar)}`);
const deFicha = (id) => juego.enviar({ tipo: 'ver', pantalla: 'ficha', id }).datos.reclutado;
verificar(deFicha(traidos[1].id) === true && deFicha(alumnos().find((a) => !a.alumnoDe?.reclutado).id) === false, 'la ficha dice a quién reclutó');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
