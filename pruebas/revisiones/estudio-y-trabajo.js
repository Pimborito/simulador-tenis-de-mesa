// Revisión del estudio y el trabajo (v0.117.0): las combinaciones, el avance de la carrera, dejarla y retomarla, estudiar de grande y de entrenador, lo que da cada
// título, salir de una deuda trabajando, las partidas viejas y los mensajes.
// Mira engine/carrera/estudioYTrabajo.js, data/estudioYTrabajo.js y api/vistas/estudioYTrabajo.js.
// Uso: node pruebas/revisiones/estudio-y-trabajo.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearJuego } from '../../api/juego.js';
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { avanzarEnLaCarrera, efectoDelTitulo, estudiarYTrabajar, formasDeTrabajarMas, franjasDeLaCombinacion, loQueHace, ocupacionEscrita, ocupacionFija, terminarLaEscuela } from '../../engine/carrera/estudioYTrabajo.js';
import { vistaDelEstudioYElTrabajo } from '../../api/vistas/estudioYTrabajo.js';
import { ajustarPlantilla } from '../../engine/carrera/vida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { ventasDeMaterial, resultadoDelTmt } from '../../engine/entrenador/negocios.js';
import { nivelDeEntrenador, alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { cerrarLaCuenta } from '../../engine/economia/cierre.js';
import { margenDeDeuda } from '../../engine/economia/cuenta.js';
import { costoDelModulo } from '../../engine/economia/costos.js';
import { gastosFijosDelClub } from '../../engine/club/caja.js';
import { fundarClub } from '../../engine/club/fundar.js';
import { avanzarLesion, riesgoPorEstado } from '../../engine/lesiones.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { migrar } from '../../guardado/migraciones.js';
import { CARRERAS, FRANJAS_DE_LA_CARRERA, FRANJAS_FIJAS } from '../../data/estudioYTrabajo.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 6);
const IDS = Object.keys(CARRERAS);
/** Uno que empezó de grande y todavía no trabaja (de grande se empieza trabajando: ver empezar.js). */
const grande = (edad = 20, mas = {}) => {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad, zona: 'cabaNorte', familia: 'media', mundo: { cantidadJugadores: 200 }, ...mas });
  p.usuario.vida.trabajo = 'nada';
  return p;
};
const chico = () => crearPartida({ semilla, arranque: 'deAdolescente', zona: 'cabaNorte', familia: 'media', mundo: { cantidadJugadores: 200 } });
const recibir = (p, ...titulos) => { p.usuario.formacion.titulos = titulos; return p; };
const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
function principal(...titulos) {
  const p = recibir(grande(30, { mundo: undefined }), ...titulos); // con el mundo entero, para que tenga alumnos
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  p.economia.saldo = 3e8;
  return p;
}

console.log('1. Las combinaciones');
{
  const p = grande();
  let bien = true;
  for (const clave of Object.keys(FRANJAS_FIJAS)) {
    const [estudio, trabajo] = clave.split('+');
    estudiarYTrabajar(p, { estudio, trabajo, carrera: 'otra' });
    const { plantilla } = ajustarPlantilla(p, libre(), new Set());
    const cuantas = (tipo) => DIAS.flatMap((d) => FRANJAS.map((f) => plantilla[d][f].tipo)).filter((t) => t === tipo).length;
    const pide = franjasDeLaCombinacion(estudio, trabajo);
    if (cuantas('facultad') !== { nada: 0, medio: 3, completo: 6 }[estudio] || cuantas('trabajo') !== { nada: 0, medio: 4, completo: 7 }[trabajo] || cuantas('facultad') !== pide.facultad || cuantas('trabajo') !== pide.trabajo) bien = false;
  }
  verificar(bien, 'cada una ocupa sus franjas: 3 o 6 de facultad y 4 o 7 de trabajo, sin pisarse');
  verificar(estudiarYTrabajar(p, { estudio: 'completo', trabajo: 'completo' }).motivo === 'dosCompletos' && estudiarYTrabajar(chico(), { trabajo: 'medio' }).motivo === 'edad', 'las dos completas no, y antes de los 18 tampoco');
  estudiarYTrabajar(p, { estudio: 'medio', trabajo: 'medio' });
  verificar(ocupacionEscrita(p.usuario) === 'Facultad a medio ritmo y medio trabajo' && loQueHace(p.usuario).join() === 'facultad,trabajo' && loQueHace(chico().usuario).join() === 'escuela', ocupacionEscrita(p.usuario));
  jugarSemana(p, {});
  verificar(p.economia.semana.ingresos.trabajo === 4 * 18000 && p.usuario.vida.avances.otra === 3, 'una semana así paga $ 72.000 y suma 3 franjas a la carrera');
}

console.log('\n2. La carrera');
{
  const p = grande(32);
  const semanasHasta = (estudio) => { estudiarYTrabajar(p, { estudio, carrera: 'kinesiologia' }); p.usuario.vida.avances = {}; const porSemana = franjasDeLaCombinacion(estudio, 'nada').facultad; let n = 0; while (n < 2000) { n += 1; if (avanzarEnLaCarrera(p.usuario, porSemana)) break; } p.usuario.formacion.titulos = []; return n / 52; };
  const [completo, medio] = [semanasHasta('completo'), semanasHasta('medio')];
  verificar(completo > 4.5 && completo < 5.1 && medio > 9 && medio < 10.1, `a cualquier edad: ${completo.toFixed(1)} años completa y ${medio.toFixed(1)} a medio ritmo`);
  estudiarYTrabajar(p, { estudio: 'completo', carrera: 'kinesiologia' });
  avanzarEnLaCarrera(p.usuario, 600);
  estudiarYTrabajar(p, { estudio: 'nada', trabajo: 'completo' });
  avanzarEnLaCarrera(p.usuario, 600);
  verificar(p.usuario.vida.avances.kinesiologia === 600 && p.usuario.vida.dejoLosEstudios, 'al dejarla queda en pausa donde estaba');
  estudiarYTrabajar(p, { estudio: 'medio', trabajo: 'nada', carrera: 'otra' });
  avanzarEnLaCarrera(p.usuario, 30);
  estudiarYTrabajar(p, { estudio: 'completo', carrera: 'kinesiologia' });
  verificar(p.usuario.vida.avances.kinesiologia === 600 && p.usuario.vida.avances.otra === 30 && !p.usuario.vida.dejoLosEstudios, 'y al retomarla sigue desde ahí, cada carrera con lo suyo');
  p.usuario.vida.avances.kinesiologia = FRANJAS_DE_LA_CARRERA - 1;
  const r = jugarSemana(p, {});
  const f = r.frenos.find((x) => x.tipo === 'seRecibio');
  verificar(f?.carrera === 'kinesiologia' && p.usuario.formacion.titulos.join() === 'kinesiologia' && p.usuario.vida.estudio === 'nada' && f.opciones.length === 2, 'se recibe jugando la semana y puede ponerse a trabajar');
  verificar(estudiarYTrabajar(p, { estudio: 'medio', carrera: 'kinesiologia' }).motivo === 'yaRecibido' && estudiarYTrabajar(p, { estudio: 'medio', carrera: 'otra' }).ok, 'no repite la misma, pero puede hacer otra');
}

console.log('\n3. Lo que da cada título, de jugador');
{
  const semana = (...titulos) => { const p = recibir(grande(25), ...titulos); estudiarYTrabajar(p, { trabajo: 'medio' }); const pl = libre(); pl.sabado.manana = { tipo: 'darClases' }; jugarSemana(p, { plantilla: pl }); return p; };
  const [sin, ...con] = [semana(), ...IDS.map((id) => semana(id))].map((p) => p.economia.semana.ingresos);
  verificar(con[0].darClases === sin.darClases * 1.5 && con[0].trabajo === sin.trabajo, `Educación Física: las clases, de ${sin.darClases} a ${con[0].darClases}`);
  verificar(con[2].trabajo === sin.trabajo * 1.25 && Math.round(con[3].trabajo) === Math.round(sin.trabajo * 1.6), `el trabajo: ${sin.trabajo}, con Administración ${con[2].trabajo} y con otra ${con[3].trabajo}`);
  const dos = semana('administracion', 'otra');
  verificar(Math.round(dos.economia.semana.ingresos.trabajo) === Math.round(con[3].trabajo) && dos.ultimaSemana.cronologia.totales.ingreso === dos.economia.semana.ingresos.trabajo + dos.economia.semana.ingresos.darClases, 'con dos títulos vale el mejor, y la cronología cuadra');
  const [sano, kine] = [grande(25), recibir(grande(25), 'kinesiologia')].map((p) => p.usuario);
  verificar(Math.abs(riesgoPorEstado(kine) / riesgoPorEstado(sano) - 0.85) < 1e-9, 'Kinesiología: 15 % menos de riesgo de lesión');
  const semanas = (j) => { j.estado.lesion = { zona: 'hombro', gravedad: 'grave', semanasRestantes: 20 }; let n = 0; while (j.estado.lesion) { avanzarLesion(j); n += 1; } return n; };
  const [a, b] = [semanas(sano), semanas(kine)];
  verificar(a === 20 && b < a && b >= 14, `y una lesión de ${a} semanas dura ${b}`);
}

console.log('\n4. De entrenador');
{
  const sin = principal();
  const con = (id) => principal(id);
  verificar(nivelDeEntrenador(con('educacionFisica').entrenador) - nivelDeEntrenador(sin.entrenador) === 5 && costoDelModulo(sin.economia, 2, con('educacionFisica').entrenador.formacion) * 2 === costoDelModulo(sin.economia, 2, sin.entrenador.formacion), 'Educación Física: mejor profe y cursos a mitad de precio');
  const kine = con('kinesiologia');
  for (const p of [kine, kine, sin, sin]) jugarSemanaEntrenador(p, {}); // la primera semana todavía no tiene alumnos
  const alumnos = (p) => alumnosDelEntrenador(p.mundo, p.entrenador);
  verificar(alumnos(kine).length > 0 && alumnos(kine).every((x) => x.estado.conProfeKinesiologo > 0) && alumnos(sin).every((x) => !x.estado.conProfeKinesiologo), 'Kinesiología: cuida a los alumnos');
  const gastos = (...titulos) => { const p = principal(...titulos); p.entrenador.formacion.nivel = 3; p.entrenador.prestigio = 90; p.entrenador.semanasEnElRol = 600; p.usuario.edad = 45; const r = fundarClub(p, { nombre: 'Club de Prueba', zona: 'caba', mesas: 6, aporte: 2e8, prestamo: 0 }); return r.ok ? gastosFijosDelClub(p) : r.motivo; };
  const [comun, admin] = [gastos(), gastos('administracion')];
  verificar(admin < comun && admin > comun * 0.88, `Administración: el club gasta ${comun} o ${admin} por semana`);
  verificar(estudiarYTrabajar(sin, { trabajo: 'medio' }).motivo === 'deEntrenador' && estudiarYTrabajar(con('otra'), { trabajo: 'completo' }).motivo === 'deEntrenador', 'solo con el título de otra carrera puede tener medio trabajo');
  const otra = con('otra');
  estudiarYTrabajar(otra, { trabajo: 'medio', estudio: 'completo', carrera: 'administracion' });
  const antes = tiempoDeLaSemana(otra, {});
  jugarSemanaEntrenador(otra, {});
  const { tiempo, efectivas } = otra.ultimaSemana.acciones;
  verificar(antes.usadas === 4 && tiempo.usadas === 4 && efectivas.map((e) => e.tipo).join() === 'estudio,trabajo' && otra.usuario.vida.avances.administracion === 6 && otra.economia.semana.ingresos.trabajo === 60000, 'estudiar (2 acciones) y el medio trabajo de principal (2) le llevan tiempo, y le paga $ 60.000');
  const ayudante = con('otra'); ayudante.entrenador.rol = 'ayudante'; estudiarYTrabajar(ayudante, { trabajo: 'medio' });
  verificar(tiempoDeLaSemana(ayudante, {}).usadas === 1, 'de ayudante el medio trabajo lleva 1 acción');
  const sinTitulo = vistaDelEstudioYElTrabajo(sin).combinaciones.filter((c) => c.trabajo !== 'nada');
  verificar(sinTitulo.length > 0 && sinTitulo.every((c) => !c.puede && !c.pideCarrera), 'sin el título, la pantalla no ofrece ninguna combinación con trabajo');
  // La misma partida sin y con el título, para que no cambien los precios.
  const conYSin = (hacer) => [[], ['administracion']].map((titulos) => { sin.entrenador.formacion.titulos = titulos; return hacer(); });
  const [ventaComun, ventaAdmin] = conYSin(() => ventasDeMaterial(sin.economia, sin.entrenador, alumnos(sin)));
  verificar(Math.abs(ventaAdmin / ventaComun - 1.25) < 0.001, 'Administración: la reventa deja un 25 % más');
  const [tmtComun, tmtAdmin] = conYSin(() => resultadoDelTmt(sin, 30));
  sin.entrenador.formacion.titulos = [];
  verificar(Math.abs((tmtAdmin.ingreso - tmtAdmin.gasto) / (tmtComun.ingreso - tmtComun.gasto) - 1.25) < 0.001 && tmtAdmin.gasto === tmtComun.gasto, 'Administración: el TMT deja un 25 % más');
  otra.usuario.vida.avances.administracion = FRANJAS_DE_LA_CARRERA - 1;
  verificar(jugarSemanaEntrenador(otra, {}).frenos.some((f) => f.tipo === 'seRecibio') && otra.entrenador.formacion.titulos.length === 2, 'y se recibe siendo entrenador');
  const trabajaba = grande(30); estudiarYTrabajar(trabajaba, { trabajo: 'completo' }); retirarse(trabajaba);
  verificar(trabajaba.usuario.vida.trabajo === 'nada', 'al pasar a entrenador deja el trabajo de jugador');
}

console.log('\n5. Salir de una deuda');
{
  const p = grande(28);
  estudiarYTrabajar(p, { estudio: 'completo', carrera: 'otra' });
  verificar(formasDeTrabajarMas(p).map((o) => o.clave).join() === 'medio,mitadYMitad,deNoche,completo', 'al que estudia se le ofrecen las cuatro formas de trabajar, tres sin dejar la carrera');
  const margen = margenDeDeuda(p.economia);
  const cierra = (margenes) => { p.economia.saldo = -margen * margenes; return cerrarLaCuenta(p, p.mundo.anio, { puedeQuebrar: true }).map((f) => f.tipo); };
  const avisos = [1.1, 1.2, 1.6, 1.7, 3].map(cierra).map((t) => (t.includes('salirDeLaDeuda') ? 'aviso' : t.includes('quiebra') ? 'quiebra' : '-'));
  verificar(avisos.join() === 'aviso,-,aviso,-,quiebra', `avisa al entrar en ajuste y otra vez antes de quebrar (${avisos.join(', ')})`);
  const q = grande(28); estudiarYTrabajar(q, { trabajo: 'completo' }); q.economia.saldo = -margen * 1.2;
  verificar(!cerrarLaCuenta(q, q.mundo.anio, { puedeQuebrar: true }).some((f) => f.tipo === 'salirDeLaDeuda'), 'al que ya trabaja completo no le ofrece nada');
}

console.log('\n6. Los mensajes');
{
  const p = grande(28);
  const juego = crearJuego({ partida: p, autoguardar: false });
  const pedir = (parametros) => juego.enviar({ tipo: 'accion', id: 'estudiarYTrabajar', parametros });
  const { datos } = await juego.enviar({ tipo: 'ver', pantalla: 'estudioYTrabajo' });
  verificar(datos.carreras.length === 4 && datos.combinaciones.length === 8 && datos.combinaciones.every((c) => c.puede && c.texto) && !/undefined|NaN|null \(/.test(JSON.stringify(datos)), `la pantalla: ${datos.combinaciones[5].texto}`);
  verificar((await pedir({ estudio: 'medio', trabajo: 'medio' })).motivo === 'Elegí qué carrera estudiar' && !(await pedir({ estudio: 'mucho' })).ok && !(await pedir({ carrera: 'astronomia' })).ok, 'lo que no se puede se contesta con el motivo');
  const r = await pedir({ estudio: 'medio', trabajo: 'medio', carrera: 'kinesiologia' });
  const plantilla = (await juego.enviar({ tipo: 'ver', pantalla: 'plantilla' })).datos;
  verificar(r.ok && plantilla.ocupacion === 'Facultad a medio ritmo y medio trabajo' && plantilla.dias.flatMap((d) => d.franjas).filter((f) => f.fija).length === 7, 'se cambia cuando uno quiere y la semana lo muestra');
  const conFamilia = (familia, edad, vida, etapa = 'jugador') => { const q = chico(); q.usuario.familia = familia; q.economia.familia.tipo = familia; Object.assign(q.usuario, { edad, vida: { avances: {}, carrera: 'otra', ...vida } }); q.etapa = etapa; return q; };
  const verlas = (q) => vistaDelEstudioYElTrabajo(q).combinaciones;
  const ocupan = verlas(conFamilia('media', 19, { estudio: 'completo', trabajo: 'nada' }));
  verificar(ocupan.every((x) => x.ocupa.length === x.franjas && new Set(x.ocupa.map((o) => `${o.dia}:${o.franja}`)).size === x.franjas), 'cada combinación dice qué franjas ocupa, sin repetir ninguna');
  verificar(ocupan.every((x) => {
    const q = conFamilia('media', 19, { estudio: x.estudio, trabajo: x.trabajo });
    const fijas = DIAS.flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja, que: ocupacionFija(q.usuario, dia, franja) }))).filter((f) => f.que);
    return JSON.stringify(fijas) === JSON.stringify(x.ocupa);
  }), 'y son las mismas que después le ocupa la semana');
  const avisa = (q) => verlas(q).map((x) => x.aporte?.cambia ?? null);
  const estudia = conFamilia('pudiente', 19, { estudio: 'completo', trabajo: 'nada' });
  verificar(verlas(estudia).every((x) => x.aporte.cambia === (x.estudio === 'nada' ? 'baja' : null)), `si dejar la facultad le baja el aporte, lo avisa antes: "${verlas(estudia).find((x) => x.aporte.aviso).aporte.aviso}"`);
  const dejo = conFamilia('pudiente', 19, { estudio: 'nada', trabajo: 'completo', dejoLosEstudios: true });
  verificar(verlas(dejo).every((x) => x.aporte.cambia === (x.estudio === 'nada' ? null : 'devuelve')), `y si retoma se lo devuelven: "${verlas(dejo).find((x) => x.aporte.aviso).aporte.aviso}"`);
  verificar([conFamilia('media', 19, { estudio: 'completo', trabajo: 'nada' }), conFamilia('pudiente', 23, { estudio: 'completo', trabajo: 'nada' })].every((q) => avisa(q).every((x) => x === null)), 'con otra familia, o desde los 23, no cambia nada');
  verificar(verlas(conFamilia('pudiente', 26, { estudio: 'completo', trabajo: 'nada' })).every((x) => x.aporte === null), 'cuando ya no lo mantienen no hay aporte');
  const cobra = (cambio) => { const q = conFamilia('pudiente', 19, { estudio: 'completo', trabajo: 'nada' }); q.economia.saldo = 0; const dice = verlas(q).find((x) => x.clave === cambio).aporte.valor; const [estudio, trabajo] = cambio.split('+'); estudiarYTrabajar(q, { estudio, trabajo }); jugarSemana(q, {}); return Math.abs(q.economia.semana.ingresos.aporteFamiliar - dice) <= 1; };
  verificar(cobra('nada+nada') && cobra('completo+nada'), 'y lo que dice es lo que después entra a la cuenta');
  const c = chico();
  const suyo = crearJuego({ partida: c, autoguardar: false });
  c.usuario.edad = 17; c.mundo.semana = 52;
  let e = await suyo.enviar({ tipo: 'continuar' });
  for (let i = 0; i < 40 && e.estado.freno && e.estado.freno.tipo !== 'elegirOcupacion'; i++) e = await suyo.enviar({ tipo: 'responder', freno: e.estado.freno.id, clave: e.estado.freno.porDefecto });
  const { freno } = e.estado;
  verificar(freno?.tipo === 'elegirOcupacion' && freno.opciones.length === 6 && c.usuario.edad === 18, `a los 18: ${freno?.opciones.map((o) => o.texto).join(' / ')}`);
  if (freno) await suyo.enviar({ tipo: 'responder', freno: freno.id, clave: 'estudiar:kinesiologia' });
  verificar(c.usuario.vida.estudio === 'completo' && c.usuario.vida.carrera === 'kinesiologia', 'y se contesta con la carrera');
}

console.log('\n7. Las partidas viejas');
{
  const vieja = (ocupacion, aniosDeFacultad, etapa = 'jugador') => {
    const v = desempaquetar(empaquetar(grande(24)));
    Object.assign(v, { etapa });
    v.usuario.vida = { ocupacion, desde: 2026, ...(ocupacion === 'facultad' ? {} : { dejoLosEstudios: true }) };
    delete v.usuario.formacion.titulos;
    v.carrera.anios = Array.from({ length: aniosDeFacultad }, (_, i) => ({ anio: 2026 + i, ocupacion: 'facultad' }));
    return migrar(v, 26, 27).usuario;
  };
  const [cursa, seFue, recibido, trabaja] = [vieja('facultad', 2), vieja('dedicacion', 3), vieja('trabajo', 5), vieja('trabajo', 0)];
  verificar(cursa.vida.estudio === 'completo' && cursa.vida.avances.educacionFisica === 600, 'el que está en la facultad sigue con los años que lleva');
  verificar(seFue.vida.estudio === 'nada' && seFue.vida.avances.educacionFisica === 900 && seFue.vida.dejoLosEstudios, 'el que la dejó la tiene en pausa');
  verificar(recibido.formacion.titulos.join() === 'educacionFisica' && recibido.vida.trabajo === 'completo' && !recibido.vida.dejoLosEstudios, 'el que la terminó tiene su título');
  verificar(trabaja.vida.trabajo === 'completo' && !trabaja.formacion.titulos.length, 'y el que trabaja sigue trabajando');
  const p = grande(); recibir(p, 'otra'); estudiarYTrabajar(p, { estudio: 'medio', carrera: 'administracion' });
  const q = desempaquetar(empaquetar(p));
  verificar(JSON.stringify(q.usuario.vida) === JSON.stringify(p.usuario.vida) && efectoDelTitulo(q.usuario.formacion, 'trabajo') === 1.6, 'y lo de ahora se guarda');
  verificar(terminarLaEscuela({ edad: 18 }).length === 6, 'seis opciones al terminar la escuela');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
