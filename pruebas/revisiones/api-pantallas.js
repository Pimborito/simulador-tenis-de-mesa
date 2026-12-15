// Revisión de las pantallas y decisiones de la API (v0.49): las pide todas, decide con los mensajes (sin automatismos) y pasa la semana.
// Uso: node pruebas/revisiones/api-pantallas.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearJuego } from '../../api/juego.js';
import { PANTALLAS } from '../../api/pantallas.js';
import { argumento } from './comun.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const limpio = (r) => !/undefined|NaN|\[object|null"/.test(JSON.stringify(r.datos ?? {}));
const semilla = argumento(0, 7);

console.log('1. El jugador');
const j = crearJuego();
verificar(j.enviar({ tipo: 'estado' }).estado.estado === 'menu', 'sin partida: menú con opciones');
verificar(!j.enviar({ tipo: 'continuar' }).ok, 'continuar sin partida da un error claro');
j.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'media' });
for (let i = 0; i < 20; i++) { j.enviar({ tipo: 'decidir', automatico: true }); const r = j.enviar({ tipo: 'continuar' }); if (r.estado.estado === 'frenoPendiente') j.enviar({ tipo: 'responderTodos' }); }
for (const nombre of Object.entries(PANTALLAS).filter(([, d]) => d.para.includes('jugador')).map(([n]) => n)) {
  const r = j.enviar({ tipo: 'ver', pantalla: nombre });
  verificar(r.ok && limpio(r), `ver ${nombre}`);
}
verificar(!j.enviar({ tipo: 'ver', pantalla: 'plantel' }).ok, 'una pantalla del entrenador no se ve de jugador');
verificar(!j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'porCuenta' } }).ok, 'por cuenta sin ejercicios da error');
verificar(!j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'porCuenta', ejercicios: ['peloteoIrregular'] } }).ok, 'por cuenta con un ejercicio de compañero da error');
let r = j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'porCuenta', ejercicios: ['canastoSaques'] } });
verificar(r.ok, 'poner una actividad con ejercicios en una franja');
verificar(j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.dias[0].franjas[1].actividad.tipo === 'porCuenta', 'la plantilla ve el cambio sin haber jugado');
verificar(!j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'escuela' } }).ok, 'la escuela no se pone a mano');
j.enviar({ tipo: 'accion', id: 'dejarClases' });
verificar(!j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'clase', ejercicios: ['saqueTerceraBola'] } }).ok, 'la clase pide que el profe haya aceptado');
verificar(j.enviar({ tipo: 'accion', id: 'pedirClases' }).ok && j.enviar({ tipo: 'poner', dia: 'martes', franja: 'tarde', actividad: { tipo: 'clase', ejercicios: ['saqueTerceraBola'] } }).ok, 'y con el profe de acuerdo, sí');
verificar(!j.enviar({ tipo: 'poner', dia: 'feriado', franja: 'tarde', actividad: { tipo: 'libre' } }).ok, 'un día que no existe da error');
verificar(j.enviar({ tipo: 'pedirEjercicio', ejercicio: null }).ok && !j.enviar({ tipo: 'pedirEjercicio', ejercicio: 'inventado' }).ok, 'pedir ejercicio válido sí, inventado no');
const tmt = j.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.torneos.find((t) => t.tipo === 'tmt');
if (tmt) {
  verificar(j.enviar({ tipo: 'inscribir', clave: tmt.clave }).ok && j.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.anotados === 1, 'anotarse a un TMT');
  verificar(j.enviar({ tipo: 'inscribir', clave: tmt.clave, anotado: false }).ok && j.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.anotados === 0, 'y desanotarse');
}
verificar(!j.enviar({ tipo: 'inscribir', clave: 'noExiste' }).ok, 'un torneo que no existe da error');
verificar(!j.enviar({ tipo: 'prestamo', origen: 'banco', monto: 1e12 }).ok, 'un préstamo de más no se da');
const semanaAntes = j.enviar({ tipo: 'estado' }).estado.fecha.semana;
r = j.enviar({ tipo: 'continuar' });
verificar(r.ok && (r.estado.fecha.semana !== semanaAntes), 'pasa la semana con lo decidido a mano');
verificar(j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.cambiada === false, 'al jugar, lo decidido se borra');

console.log('2. El entrenador');
const e = crearJuego();
e.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
r = e.enviar({ tipo: 'accion', id: 'retirarse' });
verificar(r.ok && r.estado.etapa === 'entrenador', 'retirarse de jugador pasa a entrenador');
verificar(r.estado.estado === 'frenoPendiente' && r.estado.freno.tipo === 'sinClub', 'sin club: tiene que elegir una propuesta');
const aceptar = r.estado.freno.opciones[0].clave;
r = e.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: aceptar });
verificar(r.ok && r.estado.estado === 'decidiendoSemana' && r.estado.persona.rol === 'ayudante', 'acepta y empieza de ayudante');
r = e.enviar({ tipo: 'continuar' });
if (r.estado.estado === 'frenoPendiente') e.enviar({ tipo: 'responderTodos' });
for (const nombre of Object.entries(PANTALLAS).filter(([, d]) => d.para.includes('entrenador')).map(([n]) => n)) {
  const id = nombre === 'ficha' ? e.enviar({ tipo: 'ver', pantalla: 'plantel' }).datos.alumnos[0].id : undefined;
  const v = e.enviar({ tipo: 'ver', pantalla: nombre, id });
  verificar(v.ok && limpio(v) && v.marco, `ver ${nombre}`);
}
const alumno = e.enviar({ tipo: 'ver', pantalla: 'plantel' }).datos.alumnos.find((a) => a.edad >= 15);
verificar(e.enviar({ tipo: 'alternar', clave: 'charlas', id: alumno.id }).ok, 'alternar una charla');
verificar(e.enviar({ tipo: 'ver', pantalla: 'ficha', id: alumno.id }).datos.acciones.usadas === 1, 'la ficha cuenta la acción gastada');
verificar(e.enviar({ tipo: 'alternar', clave: 'charlas', id: alumno.id }).ok && e.enviar({ tipo: 'ver', pantalla: 'ficha', id: alumno.id }).datos.acciones.usadas === 0, 'y la devuelve al deshacerla');
verificar(!e.enviar({ tipo: 'alternar', clave: 'charlas', id: 'no-es-tuyo' }).ok, 'un alumno que no es tuyo da error');
verificar(e.enviar({ tipo: 'plan', cuando: 'inicial', plan: 'agresivo' }).ok && !e.enviar({ tipo: 'plan', cuando: 'inicial', plan: 'inventado' }).ok, 'elegir plan válido sí, inventado no');
verificar(e.enviar({ tipo: 'aceptarTodos' }).ok, 'aceptar todos los pedidos');
verificar(!e.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'libre' } }).ok, 'una decisión de jugador no vale en el entrenador');
r = e.enviar({ tipo: 'continuar' });
verificar(r.ok, 'pasa la semana del entrenador');

console.log('3. El club propio y el mundo');
const c = crearJuego();
c.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deGrande', edad: 24, estilo: 'defensor' });
let v = c.enviar({ tipo: 'ver', pantalla: 'mundo', cuantos: 5 });
verificar(v.ok && limpio(v) && v.datos.clubes.activos.length > 5 && v.datos.rankingMundial.filas.length === 5, 'el mundo se ve de jugador (clubes y ranking mundial)');
verificar(c.enviar({ tipo: 'ver', pantalla: 'mundo', sexo: 'f', division: 'segunda', categoria: 'sub17' }).datos.rankingDeLaFederacion.division === 'segunda', 'el mundo acepta sexo, división y categoría');
verificar(!c.enviar({ tipo: 'ver', pantalla: 'club' }).ok, 'el club no se ve de jugador');
c.enviar({ tipo: 'accion', id: 'retirarse' });
v = c.enviar({ tipo: 'ver', pantalla: 'club' });
verificar(v.ok && limpio(v) && v.datos.tiene === false && v.datos.puedeTener === false && v.datos.enVenta.length > 0 && v.datos.fundar.zonas.length > 5, 'sin club: requisitos, academias en venta y costo de fundar');
verificar(v.datos.decisiones.every((d) => d.via === 'accion'), 'fundar y comprar figuran como acciones');
c.enviar({ tipo: 'responderTodos' });
const sinRequisitos = c.enviar({ tipo: 'estado' }).estado.acciones.filter((a) => ['fundarClub', 'comprarClub'].includes(a.id));
verificar(sinRequisitos.length === 2 && sinRequisitos.every((a) => !a.disponible && a.motivo), 'fundar y comprar figuran en gris, con el motivo, sin los requisitos');
verificar(!c.enviar({ tipo: 'accion', id: 'fundarClub', parametros: { nombre: 'X', zona: 'caba', mesas: 3 } }).ok, 'y no se pueden pedir');
const partidaC = c._partida();
Object.assign(partidaC.entrenador, { rol: 'principal', semanasEnElRol: 999, prestigio: 9 }); partidaC.entrenador.formacion.nivel = 1; partidaC.economia.saldo = 5e8;
Object.assign(partidaC.entrenador, { rol: 'principal', semanasEnElRol: 999, prestigio: 9 }); partidaC.entrenador.formacion.nivel = 1; partidaC.economia.saldo = 5e8;
const accionFundar = c.enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === 'fundarClub');
verificar(accionFundar.disponible && accionFundar.parametros.mesas.tipo === 'numero' && accionFundar.parametros.nombre.tipo === 'texto' && Array.isArray(accionFundar.parametros.zona), 'con los requisitos, fundar trae parámetros de texto, número y lista');
verificar(!c.enviar({ tipo: 'accion', id: 'fundarClub', parametros: { nombre: 'Club Nuevo', zona: 'caba', mesas: 3, aporte: 100, prestamo: 0 } }).ok, 'fundar sin plata para el costo da error');
verificar(!c.enviar({ tipo: 'accion', id: 'fundarClub', parametros: { nombre: 'Club Nuevo', zona: 'caba', mesas: 99, aporte: 5e7 } }).ok, 'fundar con mesas de más da error');
const fundacion = c.enviar({ tipo: 'accion', id: 'fundarClub', parametros: { nombre: 'Club Nuevo', zona: 'caba', mesas: 3, aporte: 2e7, prestamo: 0 } });
verificar(fundacion.ok && fundacion.resultado.club.nombre === 'Club Nuevo' && c.enviar({ tipo: 'ver', pantalla: 'club' }).datos.tiene, 'fundar un club por la API');
verificar(!c.enviar({ tipo: 'estado' }).estado.acciones.some((a) => a.id === 'fundarClub'), 'con club propio ya no se ofrece fundar ni comprar');
v = c.enviar({ tipo: 'ver', pantalla: 'club' });
verificar(v.ok && limpio(v) && v.datos.tiene === true && v.datos.caja.saldo.valor > 0 && v.datos.cuota.factor === 1, 'con club: caja, cuota, socios, personal y local');
verificar(v.datos.decisiones.every((d) => ['decidir', 'freno', 'faltaConectar'].includes(d.via)) && v.datos.decisiones.some((d) => d.via === 'decidir'), 'cada decisión dice su vía');
r = c.enviar({ tipo: 'decidir', decision: { club: { cuotaFactor: 1.2 } } });
verificar(r.ok && c.enviar({ tipo: 'ver', pantalla: 'club' }).datos.decisionesPuestas.cuotaFactor === 1.2, 'una decisión del club se anota y se ve en la pantalla');
r = c.enviar({ tipo: 'continuar' });
if (r.estado.estado === 'frenoPendiente') c.enviar({ tipo: 'responderTodos' });
verificar(c.enviar({ tipo: 'ver', pantalla: 'club' }).datos.cuota.factor === 1.2, 'al pasar la semana el motor aplicó la cuota');
const comprador = crearJuego();
comprador.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deGrande', edad: 24 }); comprador.enviar({ tipo: 'accion', id: 'retirarse' }); comprador.enviar({ tipo: 'responderTodos' });
const pc = comprador._partida(); Object.assign(pc.entrenador, { rol: 'principal', semanasEnElRol: 999, prestigio: 9 }); pc.entrenador.formacion.nivel = 1; pc.economia.saldo = 5e8;
const aComprar = comprador.enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === 'comprarClub');
verificar(aComprar.disponible && aComprar.parametros.clubId.length > 3, 'comprar ofrece las academias en venta con su precio');
verificar(!comprador.enviar({ tipo: 'accion', id: 'comprarClub', parametros: { clubId: 'river', aporte: 4e8 } }).ok, 'un club institucional no se puede comprar');
const compra = comprador.enviar({ tipo: 'accion', id: 'comprarClub', parametros: { clubId: aComprar.parametros.clubId[0].clave, aporte: 4e8, prestamo: 0 } });
verificar(compra.ok && compra.resultado.precio > 0 && comprador.enviar({ tipo: 'ver', pantalla: 'club' }).datos.origen === 'comprado', 'comprar una academia por la API');

console.log('4. El legado');
let l = comprador.enviar({ tipo: 'ver', pantalla: 'legado' });
verificar(l.ok && limpio(l) && l.datos.metas.total === 40 && l.datos.logros.total === 7 && l.datos.retiro?.puede === false, 'el legado se ve de entrenador: 40 metas, 7 logros y el estado del retiro');
verificar(l.datos.metas.lista.every((m) => m.progreso.length > 0 && typeof m.cumplida === 'boolean'), 'cada meta trae su progreso');
verificar(c.enviar({ tipo: 'ver', pantalla: 'legado' }).ok, 'y también con club propio');
pc.usuario.edad = 62;
const retiro = retirarseDeEntrenador(pc, { club: 'vender' });
l = comprador.enviar({ tipo: 'ver', pantalla: 'legado' });
verificar(retiro.ok && l.ok && l.datos.etapa === 'retirado' && l.datos.vidasAnteriores.length === 1 && l.datos.vidasAnteriores[0].puntaje >= 0, 'retirado: el legado muestra la vida que terminó');
verificar(l.datos.decisiones.some((d) => d.clave === 'renacer' && d.via === 'accion') && comprador.enviar({ tipo: 'estado' }).estado.acciones.some((a) => a.id === 'renacer'), 'y ofrece renacer, que es una acción');
verificar(!comprador.enviar({ tipo: 'ver', pantalla: 'club' }).ok, 'retirado no ve el club');
console.log('5. El scouting y reclutar');
const s = crearJuego();
s.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deGrande', edad: 24 }); s.enviar({ tipo: 'accion', id: 'retirarse' }); s.enviar({ tipo: 'responderTodos' });
const ps = s._partida(); ps.economia.saldo = 5e6;
let sv = s.enviar({ tipo: 'ver', pantalla: 'scouting' });
verificar(sv.ok && limpio(sv) && sv.datos.candidatos.length === 8 && sv.datos.candidatos.every((x) => x.informe === null), 'scouting: 8 candidatos de la semana, todavía sin informe');
verificar(sv.datos.candidatos.every((x) => !x.puedeReclutar && x.motivoDeNo), 'un ayudante no recluta: cada chico dice por qué');
const chico = sv.datos.candidatos[0].id;
s.enviar({ tipo: 'decidir', decision: { scouting: [chico] } });
sv = s.enviar({ tipo: 'ver', pantalla: 'scouting' });
verificar(sv.datos.candidatos[0].vasAMirarlo && sv.datos.acciones.usadasSinContarPresencia === sv.datos.acciones.costoDeMirar, 'la decisión de mirar se anota y cuenta las acciones');
s.enviar({ tipo: 'continuar' }); if (s.enviar({ tipo: 'estado' }).estado.estado === 'frenoPendiente') s.enviar({ tipo: 'responderTodos' });
sv = s.enviar({ tipo: 'ver', pantalla: 'scouting' });
const visto = [...sv.datos.candidatos, ...sv.datos.observadosAntes].find((x) => x.id === chico);
verificar(visto?.informe?.observaciones === 1 && visto.informe.potencial.desde < visto.informe.potencial.hasta, 'al pasar la semana quedó el informe con su rango de potencial');
ps.entrenador.rol = 'principal'; ps.entrenador.prestigio = 20;
sv = s.enviar({ tipo: 'ver', pantalla: 'scouting' });
verificar(sv.datos.esPrincipal && sv.datos.candidatos.some((x) => x.chanceDeAceptar > 0 && x.chanceDeAceptar <= 0.9), 'de principal, cada chico trae su chance de aceptar');
console.log('6. Los cursos');
let cv = crearJuego();
cv.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deGrande', edad: 24 });
let cu = cv.enviar({ tipo: 'ver', pantalla: 'cursos' });
verificar(cu.ok && limpio(cu) && cu.datos.niveles.length === 3 && cu.datos.proximos.length > 3 && cu.datos.niveles[0].enCurso, 'cursos de jugador: 3 niveles, el 1 en curso y el calendario de módulos');
verificar(cu.datos.niveles.every((n) => n.pide && n.cumple && n.costoPorModulo.valor > 0), 'cada nivel dice lo que pide, si lo cumple y cuánto cuesta');
verificar(!cu.datos.decisiones.some((d) => d.clave === 'capacitacion'), 'de jugador no hay capacitaciones');
verificar(cv.enviar({ tipo: 'decidir', decision: { curso: true } }).ok && cv.enviar({ tipo: 'ver', pantalla: 'cursos' }).datos.decisionesPuestas.curso === true, 'pedir el curso se anota y se ve');
cv.enviar({ tipo: 'accion', id: 'retirarse' }); cv.enviar({ tipo: 'responderTodos' });
cu = cv.enviar({ tipo: 'ver', pantalla: 'cursos' });
verificar(cu.ok && cu.datos.etapa === 'entrenador' && cu.datos.decisiones.some((d) => d.clave === 'capacitacion'), 'de entrenador sí hay capacitaciones');
verificar(cu.datos.proximos.every((x) => x.puedeAnotarse || x.motivoDeNo), 'lo que no se puede dice por qué');
console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
