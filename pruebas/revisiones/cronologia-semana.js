// Revisión de la cronología de la semana del jugador (v0.69.0, y el costo por franja del catálogo de `ver plantilla`, v0.74.0): para cada franja, lo previsto, lo realizado, el motivo del cambio y lo que costó
// o pagó, por la API (pantalla `cronologiaDeLaSemana`). Lo central: la suma de lo que cuesta cada franja cuadra, peso por peso, con lo que asentó la
// economía esa semana, también con campamento, sin plata, semana de ajuste y lesión; y mirar la semana no cambia nada de lo que pasa.
// Uso: node pruebas/revisiones/cronologia-semana.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { precioDeLaActividad } from '../../engine/economia/semanaDelJugador.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const nueva = (edad = 17) => { const p = crearPartida({ semilla, arranque: 'deChico', familia: 'pudiente' }); p.usuario.edad = edad; p.economia.saldo = 5e7; return p; };
const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
const variada = () => {
  const p = libre();
  p.lunes.tarde = { tipo: 'club' }; p.martes.tarde = { tipo: 'club' }; p.miercoles.noche = { tipo: 'psicologo' };
  p.jueves.tarde = { tipo: 'preparador', ejercicios: ['canastoSaques'] }; p.jueves.noche = { tipo: 'nutricionista' };
  p.viernes.noche = { tipo: 'hobby', hobby: 'amigos' }; p.sabado.tarde = { tipo: 'hobby', hobby: 'amigos' };
  p.sabado.manana = { tipo: 'kinesiologia' }; p.domingo.manana = { tipo: 'porCuenta', ejercicios: ['canastoSaques'] };
  p.domingo.tarde = { tipo: 'manoEnElClub' }; p.martes.noche = { tipo: 'clase', ejercicios: ['canastoSaques'] };
  return p;
};
/** La suma de la cronología contra lo que asentó la cuenta en la semana (`cuenta.semana`). */
const cuadra = (p) => {
  const c = p.ultimaSemana.cronologia;
  const g = p.economia.semana.gastos; const i = p.economia.semana.ingresos;
  const gasto = ['clasesParticulares', 'viajes', 'psicologo', 'preparador', 'nutricionista', 'kinesiologia', 'salidas'].reduce((s, k) => s + (g[k] ?? 0), 0);
  const ingreso = ['trabajo', 'darClases', 'manoEnElClub'].reduce((s, k) => s + (i[k] ?? 0), 0);
  return { ok: c.totales.gasto === gasto && c.totales.ingreso === ingreso, c: c.totales, cuenta: { gasto, ingreso } };
};

console.log('1. Una semana variada');
{
  const p = nueva();
  jugarSemana(p, { plantilla: variada() });
  const c = p.ultimaSemana.cronologia;
  const e = p.ultimaSemana.entrenamiento;
  verificar(c.franjas.length === 21 && c.anio === e.anio && c.semana === e.semana, 'trae las 21 franjas y la misma semana que el entrenamiento');
  const k = cuadra(p);
  verificar(k.ok && c.totales.gasto > 0, `lo que cuesta cada franja suma lo asentado por la economía (${JSON.stringify(k.c)} contra ${JSON.stringify(k.cuenta)})`);
  const f = (d, fr) => c.franjas.find((x) => x.dia === d && x.franja === fr);
  verificar(f('miercoles', 'noche').gasto > 0 && f('miercoles', 'noche').realizado.tipo === 'psicologo', 'el psicólogo cuesta en su franja');
  verificar(f('viernes', 'noche').gasto > 0 && f('viernes', 'noche').realizado.hobby === 'amigos', 'la salida con amigos cuesta en su franja');
  verificar(f('domingo', 'tarde').ingreso > 0, 'dar una mano en el club paga en su franja');
  verificar(f('domingo', 'manana').gasto === 0 && f('domingo', 'manana').ingreso === 0, 'una franja que no cuesta figura en cero');
  const cambiadas = c.franjas.filter((x) => x.motivos.length);
  verificar(cambiadas.every((x) => x.motivos.every((m) => m.clave === 'ajuste')), `lo único que se reemplazó son ajustes de la plantilla (su ocupación) (${cambiadas.length} franjas)`);
  verificar(c.franjas.filter((x) => !x.motivos.length).every((x) => x.previsto.tipo === x.realizado.tipo && x.previsto.hobby === x.realizado.hobby), 'sin motivo, lo previsto es lo realizado');
  verificar(c.aparte.campamento === 0 && c.aparte.curso === 0, 'sin campamento ni curso, nada aparte');
}

console.log('\n2. Sin plata');
{
  const p = nueva();
  p.economia.saldo = 0;
  jugarSemana(p, { plantilla: variada() });
  const c = p.ultimaSemana.cronologia;
  const sinPlata = c.franjas.filter((x) => x.motivos.some((m) => m.clave === 'sinPlata'));
  verificar(sinPlata.length > 0 && sinPlata.every((x) => x.gasto === 0 && x.realizado.tipo === 'libre'), `las franjas que no pudo pagar (${sinPlata.length}) pasaron a libre y no cuestan`);
  verificar(sinPlata.some((x) => x.previsto.tipo === 'psicologo' && x.motivos.some((m) => m.detalle === 'psicologo')), 'figura qué no pudo pagar');
  verificar(cuadra(p).ok, 'y la suma sigue cuadrando con la economía');
}

console.log('\n3. Campamento');
{
  const p = nueva();
  jugarSemana(p, { plantilla: variada(), campamento: 'tecnico' });
  const c = p.ultimaSemana.cronologia;
  verificar(c.franjas.filter((x) => x.realizado.tipo === 'campamento').length === 10 && c.franjas.some((x) => x.motivos.some((m) => m.clave === 'campamento')), 'las 10 sesiones de campamento figuran y la rutina que pisan trae su motivo');
  verificar(c.aparte.campamento > 0 && c.aparte.campamento === p.economia.semana.gastos.campamento, 'el campamento se cobra entero y figura aparte, igual a lo asentado');
  verificar(cuadra(p).ok, 'lo que cuesta por franja sigue cuadrando (sin contar el campamento)');
}

console.log('\n4. Semana de ajuste');
{
  const p = nueva();
  p.economia.enAjuste = true;
  jugarSemana(p, { plantilla: libre() });
  const c = p.ultimaSemana.cronologia;
  const changas = c.franjas.filter((x) => x.motivos.some((m) => m.clave === 'changa'));
  verificar(changas.length > 0 && changas.every((x) => x.realizado.tipo === 'manoEnElClub' && x.ingreso > 0), `las franjas libres pasaron a changa y pagan (${changas.length})`);
  verificar(cuadra(p).ok, 'cuadra con lo asentado');
}

console.log('\n5. Lesión');
{
  const p = nueva();
  p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'leve', semanasRestantes: 3 };
  jugarSemana(p, { plantilla: variada() });
  const c = p.ultimaSemana.cronologia;
  const lesionadas = c.franjas.filter((x) => x.motivos.some((m) => m.clave === 'lesion'));
  verificar(lesionadas.length > 0 && lesionadas.every((x) => x.realizado.tipo === 'descanso' && x.gasto === 0), `lo que no pudo entrenar pasó a descanso, sin costo (${lesionadas.length} franjas)`);
  verificar(lesionadas.length === p.ultimaSemana.entrenamiento.omitidas.length, 'son las mismas franjas que las omitidas del entrenamiento');
  verificar(cuadra(p).ok, 'cuadra con lo asentado');
  const q = nueva(9);
  q.usuario.vida = q.usuario.vida ?? {};
  const pl = libre(); pl.jueves.tarde = { tipo: 'preparador' }; pl.sabado.manana = { tipo: 'kinesiologia' };
  jugarSemana(q, { plantilla: pl });
  const chico = q.ultimaSemana.cronologia.franjas;
  verificar(chico.some((x) => x.motivos.some((m) => m.clave === 'ajuste' && /desde los/.test(m.detalle ?? ''))) && cuadra(q).ok, 'una actividad que pide más edad figura reemplazada, con su motivo, y cuadra');
}

console.log('\n6. Mirar la semana no la cambia');
{
  const a = nueva(); const b = nueva();
  jugarSemana(a, { plantilla: variada() });
  jugarSemana(b, { plantilla: variada() });
  verificar(a.economia.saldo === b.economia.saldo && JSON.stringify(a.ultimaSemana.cronologia) === JSON.stringify(b.ultimaSemana.cronologia), 'repetir la semana desde el mismo punto da lo mismo');
  const sinVer = nueva();
  jugarSemana(sinVer, { plantilla: variada() });
  verificar(sinVer.economia.saldo === a.economia.saldo && JSON.stringify(sinVer.usuario.atributos) === JSON.stringify(a.usuario.atributos), 'el saldo y los atributos son los mismos');
}

console.log('\n7. Pantalla, guardado y partidas viejas');
{
  const p = nueva();
  jugarSemana(p, { plantilla: variada() });
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.ultimaSemana.cronologia) === JSON.stringify(p.ultimaSemana.cronologia), 'guardada y cargada, muestra lo mismo');
  const v = crearJuego({ partida: cargada, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'cronologiaDeLaSemana' });
  const d = v.datos;
  verificar(v.ok && d.franjas.length === 21 && d.franjas[0].id === `${d.semana.anio}-${d.semana.semana}-lunes-manana`, 'la pantalla trae las 21 franjas con el mismo id que las sesiones');
  const ent = crearJuego({ partida: cargada, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' }).datos;
  verificar(ent.sesiones.every((s) => d.franjas.some((f) => f.id === s.id && f.realizado.tipo === s.tipo)), 'cada sesión del entrenamiento está en su franja de la cronología');
  verificar(d.totales.neto.valor === d.totales.ingreso.valor - d.totales.gasto.valor && d.franjas.every((f) => f.previsto.texto && f.realizado.texto), 'los montos y los textos vienen listos');
  const vieja = nueva(); vieja.ultimaSemana = { anio: 2026, semana: 3, frenos: [] };
  const w = crearJuego({ partida: vieja, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'cronologiaDeLaSemana' });
  verificar(w.ok && w.datos.semana === null && w.datos.franjas.length === 0, 'una partida anterior (sin ese dato) la muestra vacía');
}

console.log('Costo por franja en el catálogo de ver plantilla (v0.74.0)');
{
  const p = nueva();
  const catalogo = () => crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.catalogo;
  const pagas = ['clase', 'psicologo', 'preparador', 'nutricionista', 'kinesiologia'];
  const c = catalogo();
  const entre = (tipo) => c.find((a) => a.tipo === tipo);
  verificar(pagas.filter((t) => entre(t)).every((t) => entre(t).costo.valor === Math.round(precioDeLaActividad(p.economia, t)) && /\$/.test(entre(t).costo.texto)), 'el costo de cada actividad paga sale del mismo precio que usa la economía, en número y texto');
  verificar(['psicologo', 'preparador', 'nutricionista', 'kinesiologia'].every((t) => entre(t)) && ['club', 'porCuenta', 'descanso', 'libre'].every((t) => entre(t).costo === null), 'las actividades gratis traen costo null y las pagas, su precio');
  const amigos = c.find((a) => a.tipo === 'hobby' && a.hobby === 'amigos');
  verificar(amigos.costo.valor === Math.round(precioDeLaActividad(p.economia, 'hobby', 'amigos')) && c.filter((a) => a.tipo === 'hobby' && a.hobby !== 'amigos').every((a) => a.costo === null), 'el hobby con plata trae su costo y los otros, null');
  // Lo que anuncia el catálogo es lo que asienta la semana: una franja de cada una cuesta exactamente su precio.
  const q = nueva();
  const una = (tipo, extra = {}) => { const pl = libre(); pl.martes.tarde = { tipo, ...extra }; return pl; };
  const anunciado = Math.round(precioDeLaActividad(q.economia, 'psicologo')); // antes de jugar: al cerrar la semana la inflación se mueve
  jugarSemana(q, { plantilla: una('psicologo') });
  verificar(q.economia.semana.gastos.psicologo === anunciado, 'una franja de psicólogo asienta lo que anunciaba el catálogo');
  // La inflación se ve en el catálogo sin tocar ningún precio.
  const antesDeInflar = entre('psicologo').costo.valor;
  p.economia.indice *= 1.5;
  verificar(Math.abs(catalogo().find((a) => a.tipo === 'psicologo').costo.valor / antesDeInflar - 1.5) < 0.01, 'con la inflación el costo del catálogo sube solo');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
