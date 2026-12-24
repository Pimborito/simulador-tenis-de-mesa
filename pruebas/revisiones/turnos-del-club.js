// Revisión de los turnos de cada club (v0.75.0): cada club entrena solo en sus turnos (3 a 6 por semana) y eso vale solo para el usuario.
// Mira: que los turnos salgan del id del club (pura, sin guardar nada), que ningún club tenga menos de 3, que `poner` rechace `club` fuera de turno,
// que `ajustarPlantilla` cambie una sesión fuera de turno por una por cuenta con motivo, que `ver plantilla` muestre los turnos y cuáles ocupa la
// escuela, que el dueño de un club propio pueda elegir los suyos, que los jugadores del mundo no cambien y que el guardado no cambie de formato.
// Uso: node pruebas/revisiones/turnos-del-club.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida, VERSION_PARTIDA } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { crearJuego } from '../../api/juego.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { TURNOS } from '../../data/turnos.js';
import { turnosPorDefecto, turnosDelClub, esTurnoDelClub, turnosDelUsuario } from '../../engine/club/turnos.js';
import { ajustarPlantilla } from '../../engine/carrera/vida.js';
import { plantillaTipica } from '../../engine/semana.js';
import { crearAzar } from '../../engine/azar.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const nueva = (edad = 17) => { const p = crearPartida({ semilla, arranque: 'deChico', familia: 'pudiente' }); p.usuario.edad = edad; p.economia.saldo = 5e7; return p; };
const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
const clave = (t) => `${t.dia}:${t.franja}`;

console.log('1. Los turnos salen del club');
{
  const p = nueva();
  const clubes = p.mundo.clubes.filter((c) => !c.cerrado);
  const cantidades = clubes.map((c) => turnosPorDefecto(c).length);
  verificar(Math.min(...cantidades) >= TURNOS.minimo, `ningún club tiene menos de ${TURNOS.minimo} turnos (mínimo ${Math.min(...cantidades)}, máximo ${Math.max(...cantidades)})`);
  verificar(clubes.every((c) => JSON.stringify(turnosPorDefecto(c)) === JSON.stringify(turnosPorDefecto(c))), 'son los mismos cada vez que se piden (salen del id)');
  verificar(clubes.every((c) => new Set(turnosPorDefecto(c).map(clave)).size === turnosPorDefecto(c).length), 'sin turnos repetidos');
  verificar(new Set(clubes.map((c) => turnosPorDefecto(c).map(clave).join())).size > 1, 'los clubes no entrenan todos igual');
  const antes = JSON.stringify(p.mundo.clubes);
  clubes.forEach((c) => turnosDelClub(c));
  verificar(JSON.stringify(p.mundo.clubes) === antes, 'pedir los turnos no guarda nada en el club');
  verificar(VERSION_PARTIDA >= 22, 'el formato de guardado es el 22 o uno más nuevo');
}

console.log('\n2. Poner `club` a mano');
{
  const p = nueva();
  const turnos = turnosDelUsuario(p.mundo, p.usuario);
  verificar(Array.isArray(turnos) && turnos.length >= TURNOS.minimo, 'el usuario tiene los turnos de su club');
  const club = p.mundo.clubes.find((c) => c.id === p.usuario.clubId);
  const dia = DIAS.find((d) => FRANJAS.some((f) => !esTurnoDelClub(club, d, f)));
  const franja = FRANJAS.find((f) => !esTurnoDelClub(club, dia, f));
  const j = crearJuego({ partida: p });
  const fuera = j.enviar({ tipo: 'poner', dia, franja, actividad: { tipo: 'club' } });
  verificar(!fuera.ok && /turnos/.test(fuera.motivo), `fuera de turno se rechaza con el motivo (${fuera.motivo?.slice(0, 80)})`);
  const t = turnos.find((x) => !['manana'].includes(x.franja)) ?? turnos[0];
  const dentro = j.enviar({ tipo: 'poner', dia: t.dia, franja: t.franja, actividad: { tipo: 'club' } });
  verificar(dentro.ok || /ocupa|escuela|trabajo|facultad|ocupación/i.test(dentro.motivo ?? ''), `en un turno se acepta (o lo ocupa su ocupación) (${dentro.motivo ?? 'ok'})`);
  const otra = j.enviar({ tipo: 'poner', dia, franja, actividad: { tipo: 'porCuenta', ejercicios: ['canastoSaques'] } });
  verificar(otra.ok || /ocupa|escuela|trabajo|facultad/i.test(otra.motivo ?? ''), 'lo que no es del club se puede poner en cualquier franja');
}

console.log('\n3. La plantilla se ajusta');
{
  const p = nueva();
  const turnos = turnosDelUsuario(p.mundo, p.usuario);
  const pl = libre();
  const club = p.mundo.clubes.find((c) => c.id === p.usuario.clubId);
  for (const d of DIAS) for (const f of FRANJAS) pl[d][f] = { tipo: 'club', intensidad: 'fuerte' };
  const { plantilla, ajustes } = ajustarPlantilla(p.usuario, pl, new Set(), turnos);
  const motivos = ajustes.filter((a) => a.motivo === 'fuera del turno del club');
  verificar(motivos.length > 0, `con todo en club, las franjas fuera de turno se cambian (${motivos.length})`);
  verificar(DIAS.every((d) => FRANJAS.every((f) => (plantilla[d][f].tipo === 'club') === (esTurnoDelClub(club, d, f) && plantilla[d][f].tipo !== 'escuela'))
    || plantilla[d][f].tipo !== 'club' || esTurnoDelClub(club, d, f)), 'solo queda `club` en los turnos');
  const porCuenta = DIAS.flatMap((d) => FRANJAS.map((f) => plantilla[d][f])).filter((a) => a.tipo === 'porCuenta');
  verificar(porCuenta.length > 0 && porCuenta.every((a) => a.ejercicios?.length >= 1 && a.intensidad === 'fuerte'), 'lo cambiado entrena por cuenta con ejercicios y la misma intensidad');
  const sin = ajustarPlantilla(p.usuario, pl, new Set(), null);
  verificar(!sin.ajustes.some((a) => a.motivo === 'fuera del turno del club'), 'sin turnos (null) no se restringe nada');
  // Jugar una semana con una plantilla vieja llena de club no tira
  const q = nueva();
  q.usuario.plantilla = pl;
  let bien = true;
  try { for (let i = 0; i < 4; i++) jugarSemana(q, {}); } catch (e) { bien = false; console.log(e.message); }
  verificar(bien, 'se juegan semanas con una plantilla vieja llena de club');
  const cron = q.ultimaSemana.cronologia?.franjas.filter((x) => x.motivos.some((m) => /turno/.test(m.detalle ?? ''))) ?? [];
  verificar(cron.length > 0, `la cronología cuenta qué franjas se cambiaron por el turno (${cron.length})`);
}

console.log('\n4. `ver plantilla`');
{
  const p = nueva();
  const j = crearJuego({ partida: p });
  const v = j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos;
  verificar(v.club && v.club.turnos.length >= TURNOS.minimo, 'trae los turnos del club');
  verificar(v.club.turnos.every((t) => typeof t.ocupado === 'boolean' && typeof t.puesto === 'boolean'), 'cada turno dice si lo ocupa su ocupación y si ya tiene sesión puesta');
  verificar(v.dias.every((d) => d.franjas.every((f) => typeof f.turnoDelClub === 'boolean')), 'cada franja dice si es turno del club');
  verificar(v.catalogo.find((a) => a.tipo === 'club')?.soloEnTurnos === true, 'el catálogo marca que `club` solo va en turnos');
}

console.log('\n5. El dueño de un club propio elige los turnos');
{
  const p = nueva(30);
  p.etapa = 'entrenador';
  const club = p.mundo.clubes.find((c) => !c.cerrado && !c.turnos);
  p.club = { clubId: club.id };
  const { elegirTurnos } = await import('../../engine/club/turnos.js');
  verificar(!elegirTurnos(p, [{ dia: 'lunes', franja: 'tarde' }]).ok, 'menos del mínimo no vale');
  verificar(!elegirTurnos(p, Array.from({ length: 8 }, (_, i) => ({ dia: DIAS[i % 7], franja: FRANJAS[i % 3] }))).ok, 'más del máximo no vale');
  verificar(!elegirTurnos(p, [{ dia: 'lunes', franja: 'tarde' }, { dia: 'lunes', franja: 'tarde' }, { dia: 'martes', franja: 'tarde' }]).ok, 'repetidos no valen');
  verificar(!elegirTurnos(p, [{ dia: 'xx', franja: 'tarde' }, { dia: 'lunes', franja: 'tarde' }, { dia: 'martes', franja: 'tarde' }]).ok, 'un día inventado no vale');
  const elegidos = [{ dia: 'martes', franja: 'noche' }, { dia: 'jueves', franja: 'noche' }, { dia: 'domingo', franja: 'manana' }, { dia: 'lunes', franja: 'tarde' }];
  verificar(elegirTurnos(p, elegidos).ok && JSON.stringify(turnosDelClub(club)) === JSON.stringify(elegidos), 'los turnos elegidos reemplazan a los de su id');
}

console.log('\n6. El mundo no cambia');
{
  const a = nueva(); const b = nueva();
  for (const m of [a, b]) m.usuario.plantilla = plantillaTipica({ edad: 17, dedicacion: 4, azar: crearAzar(3) });
  const sinTurnos = plantillaTipica({ edad: 20, dedicacion: 4, azar: crearAzar(9) });
  const conNull = plantillaTipica({ edad: 20, dedicacion: 4, turnos: null, azar: crearAzar(9) });
  verificar(JSON.stringify(sinTurnos) === JSON.stringify(conNull), 'la semana tipo de los jugadores del mundo es la misma de siempre');
  const conTurnos = plantillaTipica({ edad: 20, dedicacion: 4, turnos: [{ dia: 'martes', franja: 'noche' }, { dia: 'jueves', franja: 'noche' }, { dia: 'sabado', franja: 'manana' }], azar: crearAzar(9) });
  verificar(conTurnos.martes.noche.tipo === 'club' && conTurnos.sabado.manana.tipo === 'club', 'con turnos, la semana tipo del usuario entrena en ellos');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
