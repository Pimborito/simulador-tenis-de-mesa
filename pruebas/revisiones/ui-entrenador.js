// Revisión de las pantallas del entrenador (v0.46), sin navegador: la sesión del motor (los mensajes que le manda la pantalla),
// las vistas (los datos que dibuja cada pantalla) y el dibujo (los textos HTML del kit). Mira que una vista no cambie la
// partida, que las respuestas se puedan copiar entre el trabajador y la pantalla, que lo decidido en la semana gaste
// acciones con su tope y se aplique al jugar la semana, que los avisos aparezcan y que ningún texto salga roto o sin escapar.
// Uso: node pruebas/revisiones/ui-entrenador.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearSesion, partidaDeMuestra, atender } from '../../ui/motor/sesion.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { esc } from '../../ui/kit/kit.js';
import { dibujarInicio } from '../../ui/pantallas/entrenador/inicio.js';
import { dibujarPlantel } from '../../ui/pantallas/entrenador/plantel.js';
import { dibujarFicha } from '../../ui/pantallas/entrenador/ficha.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const vista = (s, pantalla, id) => atender(s, { tipo: 'vista', pantalla, id });
const decidir = (s, clave, id) => atender(s, { tipo: 'decidir', clave, id });

console.log('1. La partida de muestra y la primera vista');
const semilla = argumento(0, 5);
const partida = partidaDeMuestra(semilla);
const s = crearSesion(partida);
const alumnos = alumnosDelEntrenador(partida.mundo, partida.entrenador);
verificar(partida.etapa === 'entrenador' && partida.entrenador.rol === 'ayudante' && alumnos.length === 2, 'la muestra es un ayudante con 2 alumnos');
const antes = JSON.stringify(partida);
const inicio = vista(s, 'inicio');
const plantel = vista(s, 'plantel');
const ficha = vista(s, 'ficha', alumnos[0].id);
verificar(JSON.stringify(partida) === antes, 'pedir vistas no cambia la partida');
verificar(inicio.datos.acciones.quedan === 8 && inicio.datos.alumnos.tiene === 2 && inicio.datos.alumnos.cupo === 2, 'inicio: 8 de 8 acciones y 2 de 2 alumnos');
verificar(/^\$/.test(inicio.datos.sueldo) && inicio.marco.fecha.startsWith('Semana '), `sueldo y fecha con formato (${inicio.datos.sueldo}, ${inicio.marco.fecha})`);
verificar(inicio.marco.ticker === null, 'antes de jugar una semana el ticker no tiene novedades');
const copia = structuredClone({ inicio, plantel, ficha });
verificar(JSON.stringify(copia) === JSON.stringify({ inicio, plantel, ficha }), 'las respuestas se copian sin perder nada (sin funciones ni objetos del motor)');

console.log('2. Lo que necesita atención');
const [a1, a2] = alumnos;
a1.estado.estres = 80;
a2.estado.lesion = { zona: 'tobillo', gravedad: 'leve', semanasRestantes: 2, recaida: false };
const conAvisos = vista(s, 'inicio');
const titulos = conAvisos.datos.avisos.map((a) => a.titulo);
verificar(titulos.some((t) => t.includes('está al límite')) && titulos.some((t) => t.includes('se lesionó: tobillo leve')), `avisos de estrés y lesión: ${titulos.join(' | ')}`);
verificar(conAvisos.datos.avisos.slice(0, 2).every((a) => a.urgente) && conAvisos.marco.avisos === conAvisos.datos.avisos.length, 'los urgentes van primero y la insignia cuenta todos');
const orden = vista(s, 'plantel').datos.alumnos;
verificar(orden.every((a) => a.avisos.some((x) => x.urgente)) || orden[0].avisos.length >= orden[orden.length - 1].avisos.length, 'el plantel pone primero a los que necesitan algo');
const fichaLesionada = vista(s, 'ficha', a2.id).datos;
verificar(fichaLesionada.lesion?.zona === 'Tobillo' && fichaLesionada.lesion.texto.includes('2 semanas'), `la ficha cuenta la lesión (${fichaLesionada.lesion?.texto})`);
a1.estado.estres = 18; a2.estado.lesion = null;

console.log('3. Decidir en la ficha: acciones, tope y plata');
a1.edad = 10; a2.edad = 10;
const f0 = vista(s, 'ficha', a1.id).datos;
verificar(f0.haceres.find((h) => h.clave === 'videos').disponible === false && f0.haceres.find((h) => h.clave === 'kinesiologia').disponible === false, 'con 10 años no se puede video ni kinesiología (edades mínimas del motor)');
decidir(s, 'videos', a1.id);
verificar(s.decisiones.videos.length === 0, 'la sesión tampoco deja pasar un video a un chico de 10 años');
a1.edad = 16; a2.edad = 16;
verificar(f0.haceres.find((h) => h.clave === 'psicologo').costo.startsWith('$'), `el psicólogo muestra su costo (${f0.haceres.find((h) => h.clave === 'psicologo').costo})`);
let f = decidir(s, 'charlas', a1.id).datos;
verificar(f.haceres.find((h) => h.clave === 'charlas').hecho && f.acciones.quedan === 7, 'una charla gasta una acción');
f = decidir(s, 'charlas', a1.id).datos;
verificar(!f.haceres.find((h) => h.clave === 'charlas').hecho && f.acciones.quedan === 8, 'tocar de nuevo la deshace y devuelve la acción');
partida.entrenador.rol = 'principal'; // 5 acciones por semana: así se llega al tope con pocos toques
for (const [clave, id] of [['charlas', a1.id], ['psicologo', a1.id], ['charlas', a2.id], ['psicologo', a2.id]]) decidir(s, clave, id);
verificar(vista(s, 'ficha', a1.id).datos.acciones.quedan === 1, 'con 5 acciones y 4 decididas queda 1');
decidir(s, 'videos', a1.id); // la quinta entra
f = vista(s, 'ficha', a2.id).datos;
verificar(f.acciones.quedan === 0 && f.acciones.total === 5, 'la quinta gasta la última acción (el tope sale del rol)');
decidir(s, 'charlas', a1.id); // sin acciones: es deshacer una hecha, devuelve una
decidir(s, 'charlas', a1.id); // la vuelve a hacer
const sextaCuenta = s.decisiones.charlas.length + s.decisiones.psicologo.length + s.decisiones.videos.length;
decidir(s, 'kinesiologia', a2.id); // ya no hay acciones: no entra
verificar(s.decisiones.kinesiologia.length === 0 && sextaCuenta === 5, 'sin acciones libres una decisión nueva no entra');
partida.entrenador.rol = 'ayudante';
s.decisiones = { charlas: [], psicologo: [], videos: [], kinesiologia: [], aceptarPedidos: [] };

console.log('4. Pedidos: aceptar no gasta acciones y apaga el aviso');
const conPedido = alumnos.find((a) => a.pedidoAlProfe);
verificar(Boolean(conPedido), 'hay un alumno con pedido en la muestra');
const antesAviso = vista(s, 'inicio').datos.avisos.filter((a) => a.titulo.includes('pidió')).length;
f = decidir(s, 'aceptarPedidos', conPedido.id).datos;
verificar(f.pedido.aceptado && f.acciones.quedan === 8, 'aceptar un pedido no gasta acciones');
verificar(vista(s, 'inicio').datos.avisos.filter((a) => a.titulo.includes('pidió')).length === antesAviso - 1, 'el pedido aceptado deja de ser aviso');
decidir(s, 'aceptarPedidos', conPedido.id);

console.log('5. Jugar la semana con lo decidido');
const semanaAntes = partida.mundo.semana;
const relacionAntes = conPedido.relacionProfe;
decidir(s, 'charlas', conPedido.id);
const despues = atender(s, { tipo: 'continuar' });
verificar(partida.mundo.semana === semanaAntes + 1 && despues.marco.fecha.includes(`Semana ${partida.mundo.semana}`), `la semana avanza (${semanaAntes} → ${partida.mundo.semana})`);
verificar(Array.isArray(despues.marco.ticker), 'el ticker pasa a ser la lista de novedades de la semana');
verificar(despues.datos.acciones.quedan === 8 && s.decisiones.charlas.length === 0, 'las decisiones se limpian y vuelven las 8 acciones');
verificar(conPedido.relacionProfe >= relacionAntes - 1, `la charla no bajó la relación (${Math.round(relacionAntes)} → ${Math.round(conPedido.relacionProfe)})`);

console.log('5a. La evolución y las semanas con vos');
const e1 = alumnosDelEntrenador(partida.mundo, partida.entrenador)[0];
verificar(Object.keys(e1.alumnoDe.atributosAlLlegar).length === Object.keys(e1.atributos).length && e1.alumnoDe.atributosAlLlegar !== e1.atributos, 'el alumno guarda una copia de sus atributos al llegar');
const llego = e1.alumnoDe.atributosAlLlegar.derecha;
e1.atributos.derecha = llego + 3.2;
let fe = vista(s, 'ficha', e1.id).datos;
const planos = (f) => f.grupos.flatMap((g) => g.atributos);
verificar(planos(fe).length === 12 && planos(fe).every((a) => Object.keys(e1.atributos).includes(a.clave)), 'la ficha muestra los 12 atributos del motor, agrupados');
verificar(planos(fe).find((a) => a.clave === 'derecha').cambio === Math.round(llego + 3.2) - Math.round(llego) && fe.semanas === e1.alumnoDe.semanas, `muestra el cambio desde la llegada y las semanas (${fe.semanas})`);
e1.atributos.derecha = llego;
verificar(planos(vista(s, 'ficha', e1.id).datos).every((a) => a.cambio === Math.round(e1.atributos[a.clave]) - Math.round(e1.alumnoDe.atributosAlLlegar[a.clave])), 'el cambio de cada atributo es lo de hoy menos lo de la llegada');
verificar(dibujarFicha(fe).includes('id="evolucion-celu"') && dibujarFicha(fe).includes('id="lesion-celu"'), 'en celular "Evolución" y "Lesiones" abren su panel');
verificar(dibujarFicha(fe).includes('Evolución') && dibujarFicha(fe).includes('Semanas con vos'), 'la ficha dibuja "Evolución" y "Semanas con vos"');

console.log('5b. El plan del time-out');
const g1 = alumnosDelEntrenador(partida.mundo, partida.entrenador)[0];
let fp = atender(s, { tipo: 'plan', id: g1.id, cuando: 'inicial', plan: 'agresivo' }).datos;
verificar(fp.plan.inicialClave === 'agresivo' && fp.plan.siPierdeClave === (g1.planDelEntrenador?.siPierde ?? 'auto') && fp.plan.pendiente, 'elegir "al empezar" deja la otra parte como estaba y queda pendiente');
fp = atender(s, { tipo: 'plan', id: g1.id, cuando: 'siPierde', plan: 'seguro' }).datos;
verificar(fp.plan.inicialClave === 'agresivo' && fp.plan.siPierdeClave === 'seguro', 'elegir "si pierde" no pisa "al empezar"');
const hf = dibujarFicha(fp);
verificar(hf.includes('plan-ficha') && hf.includes('"plan":"atacarReves"'.replace(/"/g, '&quot;')) , 'la ficha dibuja el selector con los planes');
const pg = atender(s, { tipo: 'plan', id: null, cuando: 'inicial', plan: 'seguro' }).datos;
verificar(pg.planGeneral.inicialClave === 'seguro' && pg.planGeneral.siPierdeClave === 'auto' && Object.keys(s.decisiones.planes).length === 0, 'elegir para todos deja el plan general y borra lo elegido por alumno');
for (const malo of [{ tipo: 'plan', id: g1.id, cuando: 'luego', plan: 'seguro' }, { tipo: 'plan', id: g1.id, cuando: 'inicial', plan: 'volar' }, { tipo: 'plan', id: 'j-nadie', cuando: 'inicial', plan: 'seguro' }]) {
  let fallo = null; try { atender(s, malo); } catch (e) { fallo = e; }
  verificar(Boolean(fallo), `rechaza ${JSON.stringify(malo)}`);
}
atender(s, { tipo: 'plan', id: g1.id, cuando: 'inicial', plan: 'atacarReves' });
atender(s, { tipo: 'plan', id: g1.id, cuando: 'siPierde', plan: 'agresivo' });
atender(s, { tipo: 'continuar' });
verificar(g1.planDelEntrenador.inicial === 'atacarReves' && g1.planDelEntrenador.siPierde === 'agresivo', 'al jugar la semana el alumno queda con el plan elegido');
verificar(vista(s, 'ficha', g1.id).datos.plan.pendiente === false && vista(s, 'ficha', g1.id).datos.plan.inicialClave === 'atacarReves', 'y la semana siguiente sigue con ese plan sin decidir de nuevo');

console.log('6. Errores y casos raros');
verificar(vista(s, 'ficha', 'j-que-no-existe').datos === null, 'la ficha de un alumno que no está da null (la pantalla avisa)');
for (const malo of [{ tipo: 'volar' }, { tipo: 'vista', pantalla: 'luna' }, { tipo: 'decidir', clave: 'sueldo', id: 'x' }]) {
  let fallo = null;
  try { atender(s, malo); } catch (e) { fallo = e; }
  verificar(Boolean(fallo), `rechaza ${JSON.stringify(malo)}`);
}

console.log('7. El dibujo');
const final = { inicio: vista(s, 'inicio').datos, plantel: vista(s, 'plantel').datos, ficha: vista(s, 'ficha', alumnosDelEntrenador(partida.mundo, partida.entrenador)[0].id).datos };
const html = { inicio: dibujarInicio(final.inicio), plantel: dibujarPlantel(final.plantel), ficha: dibujarFicha(final.ficha) };
for (const [nombre, texto] of Object.entries(html)) verificar(texto.length > 300 && !/undefined|NaN|\[object/.test(texto), `${nombre}: dibuja sin textos rotos (${texto.length} caracteres)`);
verificar(esc('<b>Ana & "Co"</b>') === '&lt;b&gt;Ana &amp; &quot;Co&quot;&lt;/b&gt;', 'esc escapa los signos de HTML');
const raro = { ...final.ficha, nombre: '<img src=x onerror=alert(1)>', apellido: "O'Brien" };
verificar(!dibujarFicha(raro).includes('<img'), 'un nombre con HTML no se cuela en la pantalla');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
