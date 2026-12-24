// Revisión de la semana que arma el profe (v0.81): engine/carrera/planDelProfe.js y sus mensajes de la API (`usarPlanDelProfe`,
// `repetirPlanDelProfe` y la pantalla `planDelProfe`).
// Uso: node pruebas/revisiones/plan-del-profe.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Mira que el plan sea válido y puro, que se adapte
// al estado, que respete compromisos, que lo pago quede como sugerencia, que repetir no pise la semana propia y que rinda sin fundir al jugador.
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { ajustarPlantilla } from '../../engine/carrera/vida.js';
import { planDelProfe, avisoDelPlan, plantillaDeArranque, esLaMismaSemana } from '../../engine/carrera/planDelProfe.js';
import { registrarSeguimiento, profeDelConsejo } from '../../engine/carrera/consejos.js';
import { turnosDelUsuario } from '../../engine/club/turnos.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { PRECIOS } from '../../data/economia.js';
import { precio } from '../../engine/economia/cuenta.js';
import { PLAN_DEL_PROFE } from '../../data/planDelProfe.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const PAGAS = ['clase', 'preparador', 'psicologo', 'kinesiologia', 'nutricionista'];
const pagas = (plantilla) => franjas(plantilla).filter((f) => PAGAS.includes(f.tipo) || PRECIOS.hobby[f.hobby]).length;
const franjas = (plantilla) => DIAS.flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja, ...plantilla[dia][franja] })));
const cuantas = (plantilla, ...tipos) => franjas(plantilla).filter((f) => tipos.includes(f.tipo)).length;
const entrena = (plantilla) => cuantas(plantilla, 'club', 'fisico', 'porCuenta');
const nueva = (edad = 16, arranque = 'deAdolescente') => {
  const p = crearPartida({ semilla, arranque, familia: 'pudiente' });
  p.usuario.edad = edad;
  p.usuario.carga = { habitual: 60, semana: 0 };
  Object.assign(p.usuario.estado, { cansancio: 10, estres: 10, ritmo: 70 });
  p.mundo.semana = 1;
  return p;
};

console.log('1. El plan es válido, puro y siempre el mismo');
{
  for (const edad of [8, 12, 16, 20, 40]) {
    const p = nueva(edad);
    if (edad >= 18) Object.assign(p.usuario.vida, edad === 20 ? { estudio: 'completo', carrera: 'otra' } : { trabajo: 'completo' });
    const foto = JSON.stringify([p.usuario, p.azar.obtenerEstado()]);
    const plan = planDelProfe(p);
    const { ajustes } = ajustarPlantilla(p.usuario, plan.plantilla, new Set(), turnosDelUsuario(p.mundo, p.usuario));
    verificar(ajustes.length === 0, `con ${edad} años el motor no le tiene que corregir nada (${entrena(plan.plantilla)} entrenamientos)`);
    verificar(foto === JSON.stringify([p.usuario, p.azar.obtenerEstado()]) && esLaMismaSemana(plan.plantilla, planDelProfe(p).plantilla) && esLaMismaSemana(plan.plantilla, planDelProfe(p, plan.plantilla).plantilla), '   no cambia nada ni gasta azar, y pedirlo de nuevo (también sobre sí mismo) da lo mismo');
    verificar(pagas(plan.plantilla) === 0 && plan.motivos.length > 0 && plan.motivos.every((m) => m.texto && !/[{}]|undefined/.test(m.texto)), '   no mete nada pago y explica por qué');
  }
}

console.log('\n2. Se adapta a cómo está');
{
  const con = (estado, cambiar = () => {}) => { const p = nueva(); Object.assign(p.usuario.estado, estado); cambiar(p); return planDelProfe(p); };
  const normal = con({});
  const fundido = con({ cansancio: 100 });
  const lesionado = con({ lesion: { zona: 'hombro', gravedad: 'media', semanasRestantes: 4 } });
  const volviendo = con({ volviendo: { zona: 'hombro', semanasRestantes: 3 } });
  const estresado = con({ estres: 100 });
  verificar(normal.modo === 'normal' && fundido.modo === 'fundido' && entrena(fundido.plantilla) < entrena(normal.plantilla) && cuantas(fundido.plantilla, 'descanso') > cuantas(normal.plantilla, 'descanso'), `fundido entrena menos y descansa más (${entrena(normal.plantilla)} → ${entrena(fundido.plantilla)} entrenamientos)`);
  verificar(lesionado.modo === 'lesionado' && entrena(lesionado.plantilla) === 0 && lesionado.sugerencias.some((s) => s.clave === 'kinesiologia'), 'lesionado no entrena y le sugiere kinesiología');
  verificar(volviendo.modo === 'volviendo' && franjas(volviendo.plantilla).filter((f) => f.tipo === 'club').every((f) => f.intensidad === 'suave'), 'volviendo de una lesión, todo suave');
  verificar(cuantas(estresado.plantilla, 'charlaProfe') === 1 && estresado.sugerencias.some((s) => s.clave === 'psicologo'), 'estresado, suma una charla y le sugiere el psicólogo');
  const semanaDeSlam = EVENTOS_CALENDARIO.find((e) => e.tipo === 'grandSlam').semana;
  const torneo = con({}, (p) => { p.usuario.tmt.rating = 1200; pasarAFetemba(p); p.mundo.semana = semanaDeSlam; });
  verificar(torneo.modo === 'torneo' && !franjas(torneo.plantilla).some((f) => ['sabado', 'domingo'].includes(f.dia) && ['club', 'fisico', 'porCuenta'].includes(f.tipo)) && /Grand Slam/.test(torneo.motivos[0].texto), `la semana del Grand Slam baja la carga y no entrena el fin de semana ("${torneo.motivos[0].texto}")`);
  const pocaCarga = con({}, (p) => { p.usuario.carga.habitual = 15; });
  verificar(entrena(pocaCarga.plantilla) < entrena(normal.plantilla) && pocaCarga.motivos.some((m) => m.clave === 'cargaDeAPoco'), 'quien viene con poca carga la sube de a poco');
}

console.log('\n2b. Las salidas con amigos se sugieren (v0.91.0)');
{
  const con = (salidas, { estres = 10, favorito = 'series' } = {}) => {
    const p = nueva();
    p.usuario.hobbyFavorito = favorito;
    p.usuario.estado.estres = estres;
    p.economia.saldo = salidas * precio(p.economia, PRECIOS.hobby.amigos);
    const plan = planDelProfe(p);
    return { plan, dias: plan.sugerencias.filter((s) => s.clave === 'amigos').map((s) => s.dia).join() };
  };
  verificar(con(9).dias === 'sabado' && con(9, { estres: 100 }).dias === 'sabado,domingo', 'una por semana y, estresado, dos');
  verificar(con(0.9).dias === '' && con(1, { estres: 100 }).dias === 'sabado' && con(-3).dias === '', 'solo las que alcanza a pagar');
  const favoritos = ['amigos', 'series', 'videojuegos', 'redes'].map((favorito) => ({ favorito, noches: franjas(con(9, { favorito }).plan.plantilla).filter((f) => f.tipo === 'hobby').map((f) => f.hobby) }));
  verificar(favoritos.every(({ noches }) => noches.length > 4 && !noches.includes('amigos') && Math.max(...['series', 'videojuegos', 'redes'].map((h) => noches.filter((n) => n === h).length)) <= 3), `las noches van con hobbies gratis y ninguno más de tres veces (${favoritos.map((f) => `${f.favorito}: ${f.noches.join(' ')}`).join('; ')})`);
  verificar(favoritos.filter((f) => f.favorito !== 'amigos').every(({ favorito, noches }) => noches.filter((n) => n === favorito).length === 3), 'y el favorito sigue siendo el que más va');
}

console.log('\n3. Depende del profe');
{
  const conCaracter = (caracter) => {
    let fundidos = 0;
    for (let cansancio = 50; cansancio <= 95; cansancio++) {
      const p = nueva();
      p.usuario.estado.cansancio = cansancio;
      profeDelConsejo(p).caracter = caracter;
      if (['cansado', 'fundido'].includes(planDelProfe(p).modo)) fundidos += 1;
    }
    return fundidos;
  };
  const [exigente, contenedor] = [conCaracter('exigente'), conCaracter('contenedor')];
  verificar(exigente < contenedor, `con el mismo cansancio, el exigente baja la carga menos veces que el contenedor (${exigente} contra ${contenedor} de 46)`);
}

console.log('\n4. Compromisos y seguimiento');
{
  const p = nueva(22);
  Object.assign(p.usuario.vida, { estudio: 'nada', trabajo: 'nada' });
  p.usuario.plantilla = Object.fromEntries(DIAS.map((dia) => [dia, { manana: { tipo: 'libre' }, tarde: { tipo: 'libre' }, noche: { tipo: 'libre' } }]));
  p.usuario.plantilla.martes.noche = { tipo: 'darClases' };
  const plan = planDelProfe(p);
  verificar(plan.plantilla.martes.noche.tipo === 'darClases' && plan.motivos.some((m) => m.clave === 'compromisos'), 'respeta las clases que ya da');
  const consejo = { tema: 'estres', prioridad: 70, cumple: { franjas: { descanso: 0 } } };
  const suma = (conElPlan) => { const q = nueva(); const antes = (q.usuario.relacionProfe = 50); registrarSeguimiento(q, [consejo], { plantilla: plan.plantilla, pico: 1, pedido: null, campamento: null, sesionesDeClub: 3, conElPlan }); return q.usuario.relacionProfe - antes; };
  verificar(suma(true) > 0 && Math.abs(suma(true) - suma(false) * PLAN_DEL_PROFE.relacionPorConsejoSeguido) < 1e-9, 'seguir los consejos porque los puso el plan suma menos a la relación que seguirlos solo');
}

console.log('\n5. Los mensajes de la API');
{
  const p = nueva();
  const juego = crearJuego({ partida: p, autoguardar: false });
  const ver = (pantalla) => juego.enviar({ tipo: 'ver', pantalla });
  const foto = JSON.stringify([p.usuario, p.azar.obtenerEstado()]);
  const vista = ver('planDelProfe').datos;
  verificar(foto === JSON.stringify([p.usuario, p.azar.obtenerEstado()]) && !ver('plantilla').datos.cambiada, 'mirar el plan no cambia la partida ni la semana');
  verificar(vista.disponible && !vista.repite && !vista.enUso && vista.dias.length === 7 && vista.dias.every((d) => d.franjas.length === 3 && d.franjas.every((f) => f.texto)) && vista.resumen.reduce((n, r) => n + r.franjas, 0) === 21, 'trae las 21 franjas escritas y el resumen');
  verificar(!/undefined|NaN|\[object|techo|talento|habitual/.test(JSON.stringify(vista)), 'sin valores rotos ni datos ocultos');
  verificar(juego.enviar({ tipo: 'usarPlanDelProfe' }).ok && JSON.stringify(ver('plantilla').datos.dias) === JSON.stringify(vista.dias) && ver('planDelProfe').datos.enUso, 'usarlo deja la semana igual a la que mostró');
  const libre = vista.dias.flatMap((d) => d.franjas.map((f) => ({ dia: d.dia, ...f }))).find((f) => f.actividad.tipo === 'hobby');
  verificar(juego.enviar({ tipo: 'poner', dia: libre.dia, franja: libre.franja, actividad: { tipo: 'descanso' } }).ok && !ver('planDelProfe').datos.enUso, 'después se puede tocar una franja, y deja de ser el plan tal cual');
  juego.enviar({ tipo: 'descartarPlantilla' });

  // Las sugerencias se suman con el `poner` que traen.
  p.economia.saldo = 1e6;
  p.usuario.estado.estres = 100;
  juego.enviar({ tipo: 'usarPlanDelProfe' });
  const sugerencias = ver('planDelProfe').datos.sugerencias;
  verificar(sugerencias.filter((s) => s.clave === 'amigos' && s.nombre === 'Juntarse con amigos').length === 2 && sugerencias.every((s) => s.costo?.valor > 0 && s.texto && juego.enviar({ tipo: 'poner', ...s.poner }).ok), `cada sugerencia trae su costo y el mensaje que la suma (${sugerencias.map((s) => `${s.clave} ${s.costo.texto}`).join(', ')})`);
  juego.enviar({ tipo: 'descartarPlantilla' });
  p.usuario.estado.estres = 10;

  // Repetir: la arma el profe cada semana y la propia queda guardada.
  const propia = Object.fromEntries(DIAS.map((dia) => [dia, { manana: { tipo: 'libre' }, tarde: { tipo: 'descanso' }, noche: { tipo: 'hobby', hobby: 'series' } }]));
  p.usuario.plantilla = structuredClone(propia);
  verificar(!juego.enviar({ tipo: 'repetirPlanDelProfe' }).ok && juego.enviar({ tipo: 'repetirPlanDelProfe', activar: true }).ok && ver('plantilla').datos.armaElProfe && ver('planDelProfe').datos.enUso, 'repetir se prende con `activar` y la semana ya arranca con el plan');
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(cargada.usuario.semanaDelProfe === true && esLaMismaSemana(plantillaDeArranque(cargada), plantillaDeArranque(p)), 'queda guardado con la partida y al cargar da el mismo plan');
  let iguales = 0;
  for (let i = 0; i < 6; i++) { const plan = planDelProfe(p); const r = jugarSemana(p, {}); const previstas = franjas(plan.plantilla).filter((f) => f.tipo === 'club').length; if (r.entrenamiento.sesionesDeClub === previstas || p.usuario.estado.lesion) iguales += 1; }
  verificar(iguales === 6 && esLaMismaSemana(p.usuario.plantilla, propia), 'seis semanas sin tocar nada: jugó lo que armó el profe y su semana propia sigue intacta');
  juego.enviar({ tipo: 'repetirPlanDelProfe', activar: false });
  verificar(esLaMismaSemana(plantillaDeArranque(p), propia) && !ver('plantilla').datos.armaElProfe, 'al apagarlo vuelve a su semana');

  p.usuario.residencia = { pais: 'portugal' };
  const enEuropa = ver('planDelProfe').datos;
  verificar(!juego.enviar({ tipo: 'usarPlanDelProfe' }).ok && !juego.enviar({ tipo: 'repetirPlanDelProfe', activar: true }).ok && enEuropa.delCentro && enEuropa.enUso, 'viviendo en Europa la semana es la del centro y ya está puesta (v0.82, ver semana-del-centro.js)');
  delete p.usuario.residencia;
}

console.log('\n6. El aviso cuando la semana quedó vieja (v0.81.1)');
{
  const p = nueva();
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const aviso = () => juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.avisoDelPlan;
  const pasar = () => { juego.enviar({ tipo: 'continuar' }); juego.enviar({ tipo: 'responderTodos' }); };
  const estar = (cansancio) => { Object.assign(p.usuario.estado, { cansancio, estres: 10, lesion: null, volviendo: null }); p.mundo.semana = 2; };
  estar(100);
  verificar(aviso() === null, 'quien nunca usó el plan no recibe el aviso');
  juego.enviar({ tipo: 'usarPlanDelProfe' });
  verificar(aviso() === null, 'recién usado, tampoco');
  pasar(); estar(100);
  verificar(p.usuario.modoDelPlan === 'fundido' && aviso() === null, 'mientras sigue igual de cansado, no molesta');
  estar(0);
  const foto = JSON.stringify([p.usuario, p.azar.obtenerEstado()]);
  const a = aviso();
  verificar(a?.antes === 'fundido' && a.ahora === 'normal' && a.accion.mensaje === 'usarPlanDelProfe' && foto === JSON.stringify([p.usuario, p.azar.obtenerEstado()]), `recuperado, avisa sin cambiar nada ("${a?.texto}")`);
  verificar(JSON.stringify(juego.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.avisoDelPlan) === JSON.stringify(a), 'también en la pantalla de la semana');
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(avisoDelPlan(cargada)) === JSON.stringify(avisoDelPlan(p)), 'y sigue después de guardar y cargar');
  verificar(juego.enviar({ tipo: a.accion.mensaje }).ok && aviso() === null, 'al armarla de nuevo se va');
  juego.enviar({ tipo: 'descartarPlantilla' });
  verificar(aviso() !== null, 'si la descarta, vuelve');
  juego.enviar({ tipo: 'poner', dia: 'lunes', franja: 'noche', actividad: { tipo: 'descanso' } });
  verificar(aviso() !== null, 'retocar una franja de la semana vieja no lo saca');
  juego.enviar({ tipo: 'descartarPlantilla' });
  juego.enviar({ tipo: 'repetirPlanDelProfe', activar: true });
  verificar(aviso() === null, 'con la repetición prendida no hace falta');
  juego.enviar({ tipo: 'repetirPlanDelProfe', activar: false });
  for (const [modo, estado] of [['cansado', { cansancio: 65 }], ['fundido', { cansancio: 100 }], ['volviendo', { volviendo: { zona: 'hombro', semanasRestantes: 3 } }], ['lesionado', { lesion: { zona: 'hombro', gravedad: 'leve', semanasRestantes: 2 } }]]) {
    estar(0); Object.assign(p.usuario.estado, estado);
    const x = avisoDelPlan(p, 'normal'); estar(0); const vuelta = avisoDelPlan(p, modo);
    verificar(x && ['cansado', 'fundido', modo].includes(x.ahora) && x.texto && vuelta?.texto && !/[{}]|undefined/.test(x.texto + vuelta.texto), `avisa al pasar de normal a ${modo} y al revés`);
  }
  verificar(avisoDelPlan(p, 'ritmo') === null, 'entre normal y ritmo no avisa');
  estar(0); p.mundo.semana = EVENTOS_CALENDARIO.find((e) => e.tipo === 'grandSlam').semana; p.usuario.tmt.rating = 1200; pasarAFetemba(p);
  verificar(planDelProfe(p).modo === 'torneo' && avisoDelPlan(p, 'normal') === null, 'un torneo cerca no dispara el aviso');
  estar(0);
  juego.enviar({ tipo: 'decidir', automatico: true });
  verificar(aviso() === null, 'si arma otra semana entera, ya no es la del profe y no avisa');
  pasar();
  verificar(p.usuario.modoDelPlan === undefined, 'y queda olvidado al jugarla');
}

console.log('\n7. Un año con el plan');
{
  const p = nueva(15);
  p.usuario.semanaDelProfe = true;
  const antes = nivelGeneral(p.usuario);
  let cansancio = 0; let semanas = 0;
  for (let i = 0; i < 52 && p.etapa === 'jugador'; i++) { jugarSemana(p, {}); cansancio += p.usuario.estado.cansancio; semanas += 1; }
  const mejora = nivelGeneral(p.usuario) - antes;
  verificar(mejora > 1, `mejora en el año (${antes.toFixed(1)} → ${(antes + mejora).toFixed(1)})`);
  verificar(cansancio / semanas < 50, `sin vivir fundido (cansancio medio ${(cansancio / semanas).toFixed(0)})`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
