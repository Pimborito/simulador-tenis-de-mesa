// Revisión de las pantallas y decisiones de la API (v0.49): las pide todas, decide con los mensajes (sin automatismos) y pasa la semana.
// Uso: node pruebas/revisiones/api-pantallas.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearJuego } from '../../api/juego.js';
import { PANTALLAS } from '../../api/pantallas.js';
import { argumento } from './comun.js';
import { abrirUnClub } from '../../engine/club/decisorAutomatico.js';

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
verificar(v.datos.decisiones.every((d) => d.via === 'faltaConectar'), 'fundar y comprar figuran como "falta conectar"');
c.enviar({ tipo: 'responderTodos' });
const partidaC = c._partida();
Object.assign(partidaC.entrenador, { rol: 'principal', semanasEnElRol: 999, prestigio: 9 }); partidaC.entrenador.formacion.nivel = 1; partidaC.economia.saldo = 5e8;
verificar(abrirUnClub(partidaC, 'fundar') !== null, 'se abre un club (por el motor, mientras la API no lo conecte)');
v = c.enviar({ tipo: 'ver', pantalla: 'club' });
verificar(v.ok && limpio(v) && v.datos.tiene === true && v.datos.caja.saldo.valor > 0 && v.datos.cuota.factor === 1, 'con club: caja, cuota, socios, personal y local');
verificar(v.datos.decisiones.every((d) => ['decidir', 'freno', 'faltaConectar'].includes(d.via)) && v.datos.decisiones.some((d) => d.via === 'decidir'), 'cada decisión dice su vía');
r = c.enviar({ tipo: 'decidir', decision: { club: { cuotaFactor: 1.2 } } });
verificar(r.ok && c.enviar({ tipo: 'ver', pantalla: 'club' }).datos.decisionesPuestas.cuotaFactor === 1.2, 'una decisión del club se anota y se ve en la pantalla');
r = c.enviar({ tipo: 'continuar' });
if (r.estado.estado === 'frenoPendiente') c.enviar({ tipo: 'responderTodos' });
verificar(c.enviar({ tipo: 'ver', pantalla: 'club' }).datos.cuota.factor === 1.2, 'al pasar la semana el motor aplicó la cuota');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
