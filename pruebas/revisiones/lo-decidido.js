// Revisión de lo que se decidió para la semana cuando se hace una acción de la carrera (v0.145.0, api/loDecidido.js): sigue en pie, y se pierde solo lo que esa acción vuelve
// imposible, dicho en `sePerdio`.
// Uso: node pruebas/revisiones/lo-decidido.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearJuego } from '../../api/juego.js';
import { DIAS } from '../../data/actividades.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { ocupacionDeLaSemana } from '../../engine/carrera/escuela.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { eventosDeLaSemana } from '../../engine/mundo.js';
import { turnosDelUsuario } from '../../engine/club/turnos.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const PEDIDO = 'multibolaReves';
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const semilla = argumento(0, 7);
const dicho = ({ sePerdio }) => (sePerdio.length ? sePerdio.map((x) => `${x.texto} (${x.motivo})`).join('; ') : 'nada');

/** Una partida abierta por la API, que tira si un mensaje sale mal. */
function abrir(p, guardado = null) {
  const juego = crearJuego({ partida: p, guardado, autoguardar: false });
  const enviar = (tipo, datos = {}) => { const r = juego.enviar({ tipo, ...datos }); if (r.ok === false) throw new Error(`${tipo} ${JSON.stringify(datos)}: ${r.motivo}`); return r; };
  const ver = (pantalla, datos = {}) => enviar('ver', { pantalla, ...datos }).datos;
  return {
    p, juego, enviar, ver, accion: (id, parametros = {}) => enviar('accion', { id, parametros }),
    anotados: () => ver('inscripciones').torneos.filter((t) => t.inscripto).map((t) => t.clave), pedido: () => ver('plantilla').pedidoAlProfe,
  };
}
/** Un jugador grande con plata, clases y la semana ya decidida: el que está federado, también anotado a la Súper Serie. */
function decidido({ federado = true } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 26, sexo: 'm' }); const { usuario, mundo } = p;
  if (federado) { usuario.tmt.perfil = null; while (!eventosDeLaSemana(mundo).some((e) => e.tipo === 'superSerieTC')) mundo.semana += 1; }
  usuario.vida = { ...usuario.vida, estudio: 'nada', trabajo: 'nada' }; p.economia.saldo = 5e6; p.profesDeClases = ['propio'];
  const j = abrir(p); const [turno] = turnosDelUsuario(mundo, usuario);
  if (federado) j.enviar('inscribir', { clave: 'superSerieTC' });
  j.enviar('poner', { ...turno, actividad: { tipo: 'club', intensidad: 'fuerte' } }); j.enviar('poner', { dia: 'lunes', franja: 'manana', actividad: { tipo: 'clase', ejercicios: [PEDIDO] } });
  j.enviar('poner', { dia: 'domingo', franja: 'noche', actividad: { tipo: 'hobby', hobby: 'series' } }); j.enviar('pedirEjercicio', { ejercicio: PEDIDO });
  return { ...j, turno };
}
/** Juega semanas contestando lo que venga por defecto. */
function jugar({ enviar }, semanas) {
  for (let i = 0; i < semanas; i++) { enviar('continuar'); for (let k = 0; k < 60 && enviar('estado').estado.estado === 'frenoPendiente'; k++) enviar('responderTodos'); }
}
const foto = (j) => JSON.stringify([j.anotados(), j.pedido(), j.ver('plantilla')]);

console.log('1. Lo que no toca la semana no pierde nada');
for (const [id, parametros] of [['cambiarBarba', { barba: 'candado' }], ['material', { calidad: 'bueno' }]]) {
  const j = decidido(); const antes = foto(j); const r = j.accion(id, parametros);
  verificar(foto(j) === antes && igual(r.sePerdio, []) && j.anotados().includes('superSerieTC') && j.pedido().ejercicio === PEDIDO, `${id}: siguen la inscripción, las franjas y el pedido`);
}

console.log('2. Se pierde solo lo que la acción vuelve imposible');
{
  const j = decidido(); const r = j.accion('dejarClases');
  verificar(r.sePerdio.length === 1 && r.sePerdio[0].clave === 'franja:lunes:manana' && j.anotados().length === 1 && j.pedido(), `dejar las clases: ${dicho(r)}`);
}
{
  const j = decidido(); const r = j.accion('estudiarYTrabajar', { trabajo: 'completo' }); 
  const ocupadas = DIAS.flatMap((dia) => ['manana', 'tarde', 'noche'].filter((f) => ocupacionDeLaSemana(j.p, dia, f)).map((f) => `franja:${dia}:${f}`));
  verificar(r.sePerdio.length > 0 && r.sePerdio.every((x) => ocupadas.includes(x.clave)) && j.anotados().length === 1 && j.pedido(), `trabajar: ${dicho(r)}`);
  const vuelta = j.accion('estudiarYTrabajar', { trabajo: 'nada' });
  verificar(igual(vuelta.sePerdio, []) && j.anotados().length === 1, 'dejar de trabajar no pierde nada más');
}
{
  const j = decidido({ federado: false }); const { mundo, usuario } = j.p; const entrena = (clubId) => turnosDelUsuario(mundo, { ...usuario, clubId }).some((t) => t.dia === j.turno.dia && t.franja === j.turno.franja);
  const r = j.accion('pedirPase', { clubId: mundo.clubes.find((c) => !c.cerrado && !entrena(c.id)).id });
  verificar(igual(r.sePerdio.map((x) => x.clave).sort(), ['pedido', 'franja:lunes:manana', `franja:${j.turno.dia}:${j.turno.franja}`].sort()), `el pase: ${dicho(r)}`);
  verificar(j.pedido() === null && j.accion('cambiarBarba', { barba: 'corta' }).sePerdio.length === 0, 'y no se vuelve a avisar en la acción que sigue');
}

console.log('3. Pasar a la federación');
for (const sigueEnTmt of ['no', 'si']) {
  const p = crearPartida({ semilla, arranque: 'deAdolescente' }); const { usuario, mundo } = p; p.economia.saldo = 5e6; usuario.tmt = { ...usuario.tmt, perfil: 'arranque', rating: 900 };
  const j = abrir(p); for (let i = 0; i < 12 && !mundo.tmt.proximos.length; i++) jugar(j, 1);
  const torneo = j.ver('inscripciones').torneos.find((t) => t.tipo === 'tmt' && t.puedeAnotarse);
  if (!torneo) { verificar(false, 'no hubo un TMT para probar'); continue; }
  j.enviar('inscribir', { clave: torneo.clave }); const r = j.accion('pasarAFetemba', { sigueEnTmt });
  verificar(sigueEnTmt === 'si' ? igual(r.sePerdio, []) && j.anotados().includes(torneo.clave) : r.sePerdio.length === 1 && r.sePerdio[0].clave === 'inscripcion:tmt' && !j.anotados().length, `${sigueEnTmt === 'si' ? 'siguiendo en' : 'dejando'} el TMT: ${dicho(r)}`);
}

console.log('4. De entrenador');
{
  const principal = () => {
    const p = crearPartida({ semilla, arranque: 'deGrande', edad: 34, sexo: 'm' }); retirarse(p); iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
    const j = abrir(p); j.enviar('ajustes', { partidosEnVivo: 'ninguno' }); jugar(j, 3); p.economia.saldo = 5e8;
    const alumnos = alumnosDelEntrenador(p.mundo, p.entrenador); const { quedan } = j.ver('ficha', { id: alumnos[0].id }).acciones;
    for (const a of alumnos.slice(0, quedan)) j.enviar('alternar', { clave: 'charlas', id: a.id }); j.enviar('plan', { id: alumnos[0].id, cuando: 'inicial', plan: 'agresivo' });
    return { ...j, alumnos, quedan, charlas: () => alumnos.filter((a) => j.ver('ficha', { id: a.id })?.haceres.find((h) => h.clave === 'charlas').hecho).length, plan: () => j.ver('ficha', { id: alumnos[0].id })?.plan.inicialClave };
  };
  for (const [id, parametros] of [['cambiarBarba', { barba: 'bigote' }], ['cambiarEnfoque', { estilo: 'defensor' }]]) {
    const j = principal(); const antes = j.charlas(); const r = j.accion(id, parametros);
    verificar(antes > 0 && j.charlas() === antes && j.plan() === 'agresivo' && igual(r.sePerdio, []), `${id}: siguen las ${antes} charlas y el plan`);
  }
  const enfoque = principal(); const accionDe = () => enfoque.enviar('estado').estado.acciones.find((a) => a.id === 'cambiarEnfoque');
  const especialidad = accionDe().parametros.especialidad.find((o) => o.clave !== accionDe().actual.especialidad).clave;
  enfoque.accion('cambiarEnfoque', { especialidad });
  const malo = enfoque.juego.enviar({ tipo: 'accion', id: 'cambiarEnfoque', parametros: { especialidad: 'magia' } });
  verificar(accionDe().actual.especialidad === especialidad && enfoque.p.entrenador.especialidad === especialidad && !malo.ok, `el enfoque puesto se ve en la acción y una especialidad que no existe no entra: ${malo.motivo}`);
  const j = principal(); const antes = j.charlas(); const { parametros } = j.enviar('estado').estado.acciones.find((a) => a.id === 'estudiarYTrabajar'); const r = j.accion('estudiarYTrabajar', { estudio: 'medio', carrera: parametros.carrera[0].clave });
  verificar(r.sePerdio.length > 0 && r.sePerdio.every((x) => x.clave.startsWith('charlas:')) && j.charlas() === antes - r.sePerdio.length && j.plan() === 'agresivo', `empezando una carrera queda menos tiempo: ${dicho(r)}`);
  for (const id of ['fundarClub', 'comprarClub']) {
    const f = principal(); Object.assign(f.p.entrenador, { prestigio: 90, semanasEnElRol: 500, formacion: { ...f.p.entrenador.formacion, nivel: 3 } });
    const { parametros } = f.enviar('estado').estado.acciones.find((x) => x.id === id);
    const con = f.accion(id, id === 'fundarClub' ? { nombre: 'Prueba', zona: parametros.zona[0].clave, mesas: parametros.mesas.minimo, aporte: 2e8, prestamo: 0 } : { clubId: parametros.clubId[0].clave, aporte: 4e8, prestamo: 0, alVendedor: 0 });
    const siguen = new Set(alumnosDelEntrenador(f.p.mundo, f.p.entrenador).map((x) => x.id)); const quedaron = f.alumnos.slice(0, f.quedan).filter((x) => !siguen.has(x.id)).map((x) => `charlas:${x.id}`);
    verificar(igual(con.sePerdio.filter((x) => x.clave.startsWith('charlas')).map((x) => x.clave).sort(), quedaron.sort()) && con.sePerdio.every((x) => x.motivo === 'Ya no es alumno tuyo'), `${id}: se pierde lo de los ${quedaron.length} alumnos que no lo siguen. ${dicho(con)}`);
  }
  const automatico = principal(); let perdidas = 0;
  for (let i = 0; i < 12; i++) { automatico.enviar('decidir', { automatico: true }); perdidas += automatico.accion('cambiarBarba', { barba: i % 2 ? 'corta' : 'completa' }).sePerdio.length; jugar(automatico, 1); }
  verificar(perdidas === 0, 'en 12 semanas decididas por el juego, cambiarse la barba no pierde nada');
}

console.log('5. Otra etapa, un error y lo que se guarda');
{
  const j = decidido(); const antes = foto(j); const mal = j.juego.enviar({ tipo: 'accion', id: 'material', parametros: { calidad: 'de oro' } });
  verificar(!mal.ok && foto(j) === antes, `una acción que sale mal no cambia nada: ${mal.motivo}`);
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() }); const g = abrir(j.p, guardado); g.enviar('pedirEjercicio', { ejercicio: PEDIDO }); g.accion('cambiarBarba', { barba: 'corta' });
  await g.juego.enviar({ tipo: 'guardar', ranura: 'manual1' }); await g.juego.enviar({ tipo: 'cargar', ranura: 'manual1' });
  verificar(g.pedido()?.ejercicio === PEDIDO, 'lo decidido se guarda y vuelve después de una acción');
  const r = j.accion('retirarse'); verificar(igual(r.sePerdio, []) && r.estado.etapa === 'entrenador', 'al dejar de jugar la semana empieza de cero');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
