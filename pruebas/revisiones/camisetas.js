// Revisión de las camisetas del club propio (v0.175.0): el plazo de un club sin camisetas, el aviso al vencer, lo que paga el club y cada jugador, el
// auspiciante, los socios que se van si les sale caro, lo que pesan en la visibilidad, el diseño, la decisión de la semana, la pantalla y el decisor.
// Uso: node pruebas/revisiones/camisetas.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoAyudante, iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { recibirAlumno } from '../../engine/entrenador/profeDelUsuario.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { fundarClub, costoDeFundar } from '../../engine/club/fundar.js';
import { sociosDelClub } from '../../engine/club/lugar.js';
import { camisetasVencidas, semanaDeHoy, semanasDeCamisetas, visibilidadDeLasCamisetas, visibilidadDelClub } from '../../engine/club/camisetas.js';
import { cuentaDeCamisetas, encargarCamisetas } from '../../engine/club/encargoDeCamisetas.js';
import { decisionesDelClub } from '../../engine/club/decisorAutomatico.js';
import { PANTALLAS } from '../../api/pantallas.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);

function conClub(s = semilla) {
  const partida = crearPartida({ semilla: s, arranque: 'deGrande', edad: 24, estilo: 'atacante', familia: 'media' });
  retirarse(partida);
  iniciarComoAyudante(partida, partida.ofertasPendientes.entrenador[0].clubId);
  iniciarComoPrincipal(partida, partida.entrenador.clubId);
  Object.assign(partida.entrenador, { semanasEnElRol: 150, prestigio: 30 });
  partida.entrenador.formacion.nivel = 2;
  const delClub = partida.mundo.jugadores.filter((j) => j.clubId === partida.entrenador.clubId && !j.retirado && j.edad >= 8).slice(0, 14);
  for (const j of delClub) recibirAlumno(j, partida.entrenador, partida.azar);
  partida.economia.saldo = 60e6;
  const r = fundarClub(partida, { nombre: 'Club de prueba', zona: 'quilmes', mesas: 6, aporte: costoDeFundar(partida, 'quilmes', 6) + 8e6 });
  if (!r.ok) throw new Error(r.motivo);
  return partida;
}
const clubDe = (p) => p.mundo.clubes.find((c) => c.id === p.club.clubId);
const socios = (p) => sociosDelClub(p.mundo, p.club.clubId).length;

console.log('El plazo y el aviso');
const p = conClub();
verificar(semanasDeCamisetas(p) === null && visibilidadDeLasCamisetas(p) === 0, 'un club recién abierto no tiene las camisetas viejas');
jugarSemanaEntrenador(p, {});
verificar(p.club.camisetas?.marca === null && semanasDeCamisetas(p) > 40, `al cerrar la semana empieza a correr el plazo (${semanasDeCamisetas(p)} semanas)`);
p.club.camisetas.hasta = semanaDeHoy(p) + 1;
const frenos = [1, 2, 3].flatMap(() => jugarSemanaEntrenador(p, {}).frenos ?? []).filter((f) => f.tipo === 'camisetasVencidas');
verificar(frenos.length === 1 && camisetasVencidas(p), 'al vencer avisa una sola vez');
verificar(visibilidadDeLasCamisetas(p) < 0, 'con las camisetas viejas el club atrae menos');

console.log('El encargo');
const n = socios(p);
const c = cuentaDeCamisetas(p, 'nacional', 0.5);
verificar(c.cantidad === n && Math.abs(c.delClub + c.porJugador * n - c.total) < 1, `una por socio (${n}); club y jugadores suman el total`);
let saldo = p.club.caja.saldo;
let r = encargarCamisetas(p, { marca: 'nacional', parteDelClub: 0.5 });
verificar(r.ok && Math.abs(saldo - p.club.caja.saldo - c.delClub) < 2, 'la caja paga solo su parte');
verificar(semanasDeCamisetas(p) === 104 && visibilidadDeLasCamisetas(p) === 8 && !camisetasVencidas(p), 'la nacional dura dos años y da visibilidad');
verificar(visibilidadDelClub(p) === p.club.redes.visibilidad + 8, 'se suma a la de las redes');
r = encargarCamisetas(p, { marca: 'barrio', parteDelClub: 1 });
verificar(r.ok && r.porJugador === 0 && !r.seFueron.length && visibilidadDeLasCamisetas(p) === 5, 'regaladas: nadie se va y suman algo de visibilidad');
verificar(!encargarCamisetas(p, { marca: 'otra' }).ok && !encargarCamisetas(p, { marca: 'barrio', parteDelClub: 0.3 }).ok && !encargarCamisetas(p, { marca: 'barrio', patron: 'nada' }).ok, 'rechaza marca, reparto o diseño que no existen');
const colores = [...clubDe(p).identidad.camiseta.colores];
r = encargarCamisetas(p, { marca: 'barrio', patron: 'aros' });
verificar(r.ok && clubDe(p).identidad.camiseta.patron === 'aros' && clubDe(p).identidad.camiseta.colores.join() === colores.join(), 'cambia el diseño y no los colores');
saldo = p.club.caja.saldo;
p.club.caja.saldo = 0;
verificar(!encargarCamisetas(p, { marca: 'internacional', parteDelClub: 1 }).ok && encargarCamisetas(p, { marca: 'internacional', parteDelClub: 0 }).ok, 'sin caja no las puede pagar el club, pero sí los jugadores');
p.club.caja.saldo = saldo;

console.log('El auspiciante y los que se van');
let conAuspicio = 0;
let seFueron = 0;
let total = 0;
for (let s = 1; s <= 8; s++) {
  const q = conClub(s);
  // Solo se pueden ir los que no son alumnos suyos.
  for (const j of sociosDelClub(q.mundo, q.club.clubId)) if (j.esNpc) j.profeId = null;
  total += socios(q);
  const x = encargarCamisetas(q, { marca: 'internacional', parteDelClub: 0, auspiciante: true });
  if (x.auspiciante) conAuspicio += 1;
  seFueron += x.seFueron.length;
}
verificar(conAuspicio > 0 && conAuspicio < 8, `el auspiciante aparece a veces (${conAuspicio} de 8)`);
verificar(seFueron > 0 && seFueron < total * 0.2, `si salen caras se van algunos (${seFueron} de ${total})`);

console.log('La semana, la pantalla y el decisor');
const s = conClub();
const rs = jugarSemanaEntrenador(s, { club: { camisetas: { marca: 'nacional', parteDelClub: 1 } } });
verificar(rs.acciones.club.hechos.includes('camisetas') && s.club.camisetas.marca === 'nacional', 'se encargan con la decisión de la semana');
verificar(s.club.caja.anual.gastos.camisetas > 0, 'quedan anotadas en la caja del año');
const vista = PANTALLAS.club.datos(s, {});
verificar(vista.camisetas.opciones.length === 3 && vista.camisetas.marca === 'nacional' && vista.costoDeInscripcionPorAnio.liga.valor > 0, 'la pantalla del club las muestra, y lo que cuestan la Liga y la Copa');
s.club.camisetas.hasta = semanaDeHoy(s);
verificar(Boolean(decisionesDelClub(s).camisetas), 'el decisor las encarga cuando vencen');

console.log(`errores ${errores}`);
