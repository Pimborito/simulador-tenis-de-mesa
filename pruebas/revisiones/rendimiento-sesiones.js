// Revisión del rendimiento por sesión (v0.67.0): lo que pasó en el entrenamiento de la última semana jugada sale por la API
// (pantalla `entrenamientoDeLaSemana`): cada sesión con su estado del día y sus ganancias, las franjas que no se hicieron y por qué.
// Uso: node pruebas/revisiones/rendimiento-sesiones.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { simularSemana } from '../../engine/semana.js';
import { crearAzar } from '../../engine/azar.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { vistaDeUnEntrenamiento } from '../../api/vistas/jugador.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const plantillaVacia = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
const entrenando = () => {
  const p = plantillaVacia();
  for (const dia of ['lunes', 'martes', 'jueves']) { p[dia].tarde = { tipo: 'porCuenta', ejercicios: ['canastoSaques'] }; p[dia].noche = { tipo: 'porCuenta', ejercicios: ['canastoSaques'] }; }
  return p;
};
const nueva = (edad = 17) => { const p = crearPartida({ semilla, arranque: 'deChico', familia: 'pudiente' }); p.usuario.edad = edad; return p; };

console.log('1. Una semana de entrenamiento');
{
  const p = nueva();
  const r = jugarSemana(p, { plantilla: entrenando() });
  const e = p.ultimaSemana.entrenamiento;
  verificar(e && e.anio > 0 && e.semana > 0 && e.sesiones.length === r.entrenamiento.sesionesHechas && e.sesiones.length > 0, `la partida guarda las ${e?.sesiones.length} sesiones hechas, con la semana en que se jugaron`);
  verificar(new Set(e.sesiones.map((s) => `${s.dia}-${s.franja}`)).size === e.sesiones.length, 'cada sesión tiene su franja: dos el mismo día quedan separadas');
  verificar(e.sesiones.some((s, i) => e.sesiones.some((t, j) => i !== j && s.dia === t.dia)), 'y la prueba tiene dos sesiones en un mismo día');
  const suma = {};
  for (const s of e.sesiones) for (const [k, g] of Object.entries(s.ganancias)) suma[k] = (suma[k] ?? 0) + g;
  verificar(Object.entries(r.entrenamiento.ganancias).every(([k, g]) => Math.abs((suma[k] ?? 0) - g) < 1e-9), 'la suma de las ganancias por sesión es la de la semana (nada recalculado ni perdido)');
}

console.log('\n2. Los tres estados del día');
{
  const p = nueva();
  const vistos = new Set();
  for (let i = 0; i < 40 && vistos.size < 3; i++) {
    p.usuario.estado.lesion = null; p.usuario.estado.cansancio = 0; p.usuario.estado.estres = 0;
    jugarSemana(p, { plantilla: entrenando() });
    for (const s of p.ultimaSemana.entrenamiento.sesiones) vistos.add(s.estadoDia);
  }
  verificar(['malo', 'normal', 'inspirado'].every((x) => vistos.has(x)), `salen los tres estados: ${[...vistos].join(', ')}`);
}

console.log('\n3. Lo que no se hizo');
{
  const p = nueva();
  p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  jugarSemana(p, { plantilla: entrenando() });
  const e = p.ultimaSemana.entrenamiento;
  verificar(e.sesiones.length === 0 && e.omitidas.length === 6 && e.omitidas.every((o) => o.motivo === 'lesion'), 'lesionado: ninguna sesión y sus 6 franjas figuran omitidas por lesión (no como de bajo rendimiento)');
  const p2 = nueva();
  jugarSemana(p2, { plantilla: entrenando() });
  verificar(p2.ultimaSemana.entrenamiento.omitidas.length === 0, 'sin lesión no hay franjas omitidas');
  const j = nueva(9).usuario;
  const plan = plantillaVacia();
  plan.lunes.tarde = { tipo: 'preparador' };
  plan.martes.tarde = { tipo: 'clase', profeId: 'no-existe', ejercicios: ['canastoSaques'] };
  const r = simularSemana(j, plan, { azar: crearAzar(1), buscarProfe: () => null });
  verificar(r.omitidas.length === 2 && r.omitidas[0].motivo === 'edad' && r.omitidas[1].motivo === 'sinProfe' && r.sesiones.length === 0, 'el preparador sin la edad y la clase sin profe quedan omitidas, con su motivo');
}

console.log('\n4. La pantalla de la API');
{
  const p = nueva();
  const juego = crearJuego({ partida: p, autoguardar: false });
  const antes = juego.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' });
  verificar(antes.ok && antes.datos.semana === null && antes.datos.sesiones.length === 0, 'sin semana jugada: vacía, sin errores');
  jugarSemana(p, { plantilla: entrenando() });
  const foto = JSON.stringify([p.usuario, p.azar.obtenerEstado(), p.ultimaSemana]);
  const a = juego.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' });
  const b = juego.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' });
  verificar(foto === JSON.stringify([p.usuario, p.azar.obtenerEstado(), p.ultimaSemana]) && JSON.stringify(a.datos) === JSON.stringify(b.datos), 'verla dos veces da lo mismo y no cambia el jugador, el azar ni la partida');
  const d = a.datos;
  const ids = d.sesiones.map((s) => s.id);
  verificar(d.sesiones.length > 0 && new Set(ids).size === ids.length && ids.every((x) => x.startsWith(`${d.semana.anio}-${d.semana.semana}-`)), 'cada sesión trae un id estable (año, semana, día y franja)');
  verificar(d.sesiones.every((s) => ['malo', 'normal', 'inspirado'].includes(s.estadoDia) && s.estadoDiaTexto && s.tipoTexto && s.ejercicios.length > 0 && s.ejercicios.every((x) => x.nombre !== x.id) && s.ganancias.every((g) => g.valor > 0 && g.nombre)), 'con estado del día, textos, ejercicios con nombre y ganancias por atributo');
  const exactas = p.ultimaSemana.entrenamiento.sesiones;
  const sumaDe = (lista) => lista.reduce((t, s) => { for (const [k, g] of Object.entries(s.ganancias)) t[k] = (t[k] ?? 0) + g; return t; }, {});
  const coincide = (vistas, lista) => {
    const esperado = Object.entries(sumaDe(lista)).filter(([, g]) => g > 0);
    return vistas.length === esperado.length && esperado.every(([k, g]) => vistas.find((x) => x.atributo === k)?.valor === Math.round(g * 1000) / 1000);
  };
  verificar(d.acumulado.ganancias.length > 0 && coincide(d.acumulado.ganancias, exactas), 'el acumulado de la semana suma las ganancias exactas y redondea al final (v0.80.1)');
  verificar(d.acumulado.porTipo.reduce((n, x) => n + x.sesiones, 0) === exactas.length && d.acumulado.porTipo.every((x) => x.tipoTexto && coincide(x.ganancias, exactas.filter((s) => s.tipo === x.tipo))), 'y lo mismo por tipo de sesión, sin perder ninguna');
  verificar(antes.datos.acumulado.ganancias.length === 0 && antes.datos.acumulado.porTipo.length === 0, 'sin semana jugada, el acumulado viene vacío');
  const mezcla = vistaDeUnEntrenamiento({ anio: 2027, semana: 1, omitidas: [], ajustes: [], pedido: null, sesiones: [['lunes', 'club'], ['martes', 'club'], ['jueves', 'fisico']].map(([dia, tipo]) => ({ dia, franja: 'tarde', tipo, ejercicios: [], estadoDia: 'normal', ganancias: { saque: 0.0014 } })) });
  verificar(mezcla.acumulado.ganancias[0].valor === 0.004 && mezcla.sesiones.reduce((n, s) => n + s.ganancias[0].valor, 0) < 0.0035 && mezcla.acumulado.porTipo.length === 2 && mezcla.acumulado.porTipo[0].sesiones === 2 && mezcla.acumulado.porTipo[0].ganancias[0].valor === 0.003, 'tres sesiones de 0,0014 acumulan 0,004 (sumando redondeadas darían 0,003), separadas en dos tipos');
  const crudo = JSON.stringify(d);
  verificar(!/undefined|NaN|\[object|talento|techo|precocidad|chance/.test(crudo), 'sin valores rotos ni atributos ocultos (talento, techo, precocidad) ni la chance del pedido');
  const q = nueva();
  q.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  const jq = crearJuego({ partida: q, autoguardar: false });
  jugarSemana(q, { plantilla: entrenando() });
  const o = jq.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' }).datos;
  verificar(o.sesiones.length === 0 && o.omitidas.length === 6 && o.omitidas.every((x) => x.motivoTexto.startsWith('Lesionado')), 'por la API, una semana de lesión muestra las franjas omitidas con su motivo escrito');
  verificar(!jq.enviar({ tipo: 'ver', pantalla: 'plantel' }).ok, 'y la pantalla es solo del jugador (el entrenador no la ve)');
}

console.log('\n5. Guardar, cargar y repetir');
{
  const p = nueva();
  jugarSemana(p, { plantilla: entrenando() });
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.ultimaSemana.entrenamiento) === JSON.stringify(p.ultimaSemana.entrenamiento), 'guardada y cargada, la partida muestra exactamente el mismo entrenamiento');
  const x = nueva(); const y = nueva();
  jugarSemana(x, { plantilla: entrenando() }); jugarSemana(y, { plantilla: entrenando() });
  verificar(JSON.stringify(x.ultimaSemana.entrenamiento) === JSON.stringify(y.ultimaSemana.entrenamiento), 'rehacer la semana desde el mismo punto da el mismo resultado, sesión por sesión');
  const vieja = nueva(); vieja.ultimaSemana = { anio: 2026, semana: 3, frenos: [] };
  const v = crearJuego({ partida: vieja, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' });
  verificar(v.ok && v.datos.semana === null, 'una partida anterior a la v0.67.0 (sin ese dato) lo muestra vacío, sin romper');
}
console.log('\n6. Antes del primer partido en vivo (v0.67.1)');
{
  const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
  const a = crearJuego({ guardado, autoguardar: false });
  await a.enviar({ tipo: 'ajustes', partidosEnVivo: 'todos' });
  await a.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deAdolescente', familia: 'media' });
  let estado = (await a.enviar({ tipo: 'estado' })).estado;
  for (let i = 0; i < 200 && !(estado.estado === 'frenoPendiente' && estado.freno.tipo === 'partidoEnVivo'); i++) {
    if (estado.estado === 'frenoPendiente') estado = (await a.enviar({ tipo: 'responder', freno: estado.freno.id, clave: 'porDefecto' })).estado;
    else { await a.enviar({ tipo: 'decidir', automatico: true }); estado = (await a.enviar({ tipo: 'continuar' })).estado; }
  }
  const primero = estado.freno;
  const e1 = primero.datos.entrenamientoDeLaSemana;
  verificar(primero.tipo === 'partidoEnVivo' && e1?.semana && e1.sesiones.length > 0, `el primer freno de partido trae el entrenamiento de la semana (${e1?.sesiones.length} sesiones)`);
  verificar(!/\b(marcador|ganador|resultado)\b/.test(JSON.stringify(e1)), 'y no trae nada de los partidos');
  const clave = primero.opciones.map((o) => o.clave).find((c) => c !== 'simular');
  const sig = (await a.enviar({ tipo: 'responder', freno: primero.id, clave })).estado;
  verificar(sig.estado === 'frenoPendiente' && JSON.stringify(sig.freno.datos.entrenamientoDeLaSemana) === JSON.stringify(e1), 'el siguiente freno de la semana trae el mismo, con los mismos id (la interfaz no repite escenas)');
  await a.enviar({ tipo: 'guardar', ranura: 'manual1' });
  const b = crearJuego({ guardado, autoguardar: false });
  const cargo = await b.enviar({ tipo: 'cargar', ranura: 'manual1' });
  verificar(cargo.ok && JSON.stringify(cargo.estado.freno?.datos?.entrenamientoDeLaSemana) === JSON.stringify(e1), 'guardando a mitad de partido y cargando en otro juego, vuelve exactamente lo mismo');
  let e = (await a.enviar({ tipo: 'estado' })).estado;
  for (let i = 0; i < 400 && e.estado === 'frenoPendiente'; i++) {
    const f = e.freno;
    const c = f.tipo === 'partidoEnVivo' ? 'simular' : 'porDefecto';
    e = (await a.enviar({ tipo: 'responder', freno: f.id, clave: c })).estado;
  }
  const final = (await a.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' })).datos;
  const { atributos, ...entrenado } = final;
  verificar(JSON.stringify(entrenado) === JSON.stringify(e1) && atributos.length > 0, 'al cerrar la semana, la pantalla muestra exactamente lo que se vio antes del partido, más el cambio de cada atributo');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
