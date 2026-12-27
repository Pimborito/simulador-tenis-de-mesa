// Revisión de las fechas de su equipo con el usuario lesionado (v0.148.0, engine/carrera/lesionYEquipo.js): en la Liga, la Copa y las ligas de Europa el equipo juega sin él y le
// cuentan cómo le fue, salvo que elija jugar así; eso solo con una lesión leve o media, y sin que baje la relación con el profe. Y que el dobles solo se pueda pedir si va a jugar.
// Uso: node pruebas/revisiones/lesion-y-equipo.js [semilla]   Qué tiene que dar: todo "ok" y al final "errores 0".
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { puedeJugarLesionado } from '../../engine/carrera/lesionYEquipo.js';
import { serieDeSuEquipo, sumarAlPlantel } from '../../engine/internacional/ligasEuropa.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

/** Una partida de uno de 22 que está en la lista de su club, con lo que hace falta para mirar una semana; en Europa, de los mejores, para que el equipo lo ponga también lesionado. */
function abrir({ enEuropa = false } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'pudiente' });
  const { usuario: u, mundo } = p;
  u.vida.trabajo = 'nada';
  for (const k of Object.keys(u.atributos)) { u.atributos[k] = enEuropa ? 100 : 85; u.techos[k] = 100; }
  u.tmt.rating = 1500;
  pasarAFetemba(p, { sigueEnTmt: true });
  p.economia.saldo = 3e7;
  if (enEuropa) {
    const division = mundo.internacional.europa.divisiones.find((d) => d.sexo === 'm' && d.clave === 'primera');
    const equipo = division.equipos[2];
    u.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: equipo.id, desde: { anio: mundo.anio, semana: 1 }, hasta: { anio: mundo.anio, semana: 31 }, sueldo: 1200, semanasAfuera: 5 };
    sumarAlPlantel(mundo, equipo.id, u.id, { medioAnio: false });
  }
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const yo = () => juego._partida();
  const jugar = (lesion = null) => {
    Object.assign(yo().usuario.estado, { lesion, cansancio: 5 });
    const { semana, anio } = yo().mundo;
    const relacion = yo().usuario.relacionProfe;
    let r = juego.enviar({ tipo: 'continuar' });
    const frenos = [];
    while (r.ok && r.estado.freno) { frenos.push(r.estado.freno); r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); }
    const torneos = yo().carrera.torneos.filter((t) => t.anio === anio && t.semana === semana).map((t) => t.tipo);
    return { torneos, sinEl: frenos.find((f) => f.tipo === 'equipoSinEl'), falta: frenos.some((f) => f.tipo === 'faltaAlEquipo'), relacion: yo().usuario.relacionProfe - relacion };
  };
  return {
    p: yo, jugar, lesionar: (lesion) => { yo().usuario.estado.lesion = lesion; }, irA: (semana) => { yo().mundo.semana = semana; },
    elegir: (si = true) => juego.enviar({ tipo: 'jugarLesionado', jugar: si }), equipo: () => juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.equipoConLesion,
    dobles: () => juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.doblesDeEquipo, pedir: () => juego.enviar({ tipo: 'pedirDobles' }),
  };
}
const lesion = (gravedad = 'media', semanasRestantes = 4) => ({ zona: 'codo', gravedad, semanasRestantes, recaida: false });

/** Lo mismo en cada competencia: sano juega, lesionado no, y si lo elige sí. `preparar()` devuelve una partida parada en la semana de la fecha. */
function revisar(nombre, tipo, preparar) {
  console.log(`\n${nombre}`);
  const sano = preparar();
  verificar(sano.equipo() === null && !sano.elegir().ok, `sano no hay nada que elegir ("${sano.elegir().motivo}")`);
  const jugada = sano.jugar();
  verificar(jugada.torneos.includes(tipo) && !jugada.sinEl, 'sano, juega con su equipo');

  const s = preparar();
  s.lesionar(lesion());
  verificar(s.equipo()?.puedeJugar && !s.equipo().juega, `lesionado, se le avisa ("${s.equipo()?.texto}")`);
  const r = s.jugar(lesion());
  verificar(!r.torneos.includes(tipo) && r.sinEl, `no juega y le cuentan cómo le fue al equipo ("${r.sinEl?.texto}")`);
  verificar(!r.falta && !s.p().usuario.faltasAlEquipo?.length && r.relacion > -2, `no cuenta como falta: la relación con el profe se mueve ${r.relacion.toFixed(1)}`);

  const x = preparar();
  x.lesionar(lesion());
  verificar(x.elegir().ok && x.equipo().juega, `elige jugar igual ("${x.equipo().texto}")`);
  const igual = x.jugar(lesion());
  verificar(igual.torneos.includes(tipo) && !igual.sinEl, 'y juega');
  const a = preparar();
  a.lesionar(lesion());
  a.elegir(); a.elegir(false);
  verificar(!a.equipo().juega && !a.jugar(lesion()).torneos.includes(tipo), 'se puede arrepentir');

  const g = preparar();
  g.lesionar(lesion('grave', 10));
  const { puedeJugar, texto } = g.equipo();
  verificar(!g.elegir().ok && !puedeJugar && !g.jugar(lesion('grave', 10)).torneos.includes(tipo), `con una grave no se puede ("${texto}")`);
}

const fechaDe = (tipo) => EVENTOS_CALENDARIO.filter((e) => e.tipo === tipo);
const [primera, segunda] = fechaDe('ligaEquipos');
revisar(`1. La Liga (semana ${segunda.semana})`, 'ligaSerie', () => { const s = abrir(); s.irA(primera.semana); s.jugar(); s.irA(segunda.semana); return s; });
const [primeraCopa, segundaCopa] = fechaDe('copaClubes');
revisar(`2. La Copa (semana ${segundaCopa.semana})`, 'copaSerie', () => { const s = abrir(); s.irA(primeraCopa.semana); s.jugar(); s.irA(segundaCopa.semana); return s; });
revisar('3. Su liga de Europa', 'ligaEuropa', () => {
  const s = abrir({ enEuropa: true });
  const { p } = s;
  while (!serieDeSuEquipo(p().mundo, p().usuario.residencia.equipoId)) s.jugar();
  return s;
});

console.log('\n4. La última semana de la lesión');
{
  const s = abrir();
  s.irA(primera.semana);
  s.lesionar(lesion('leve', 1));
  verificar(s.equipo() === null && !puedeJugarLesionado(s.p()).ok, 'se cura antes de la fecha: no hay nada que elegir');
  verificar(s.jugar(lesion('leve', 1)).torneos.includes('ligaSerie'), 'y juega');
}

console.log('\n5. El dobles, lesionado');
{
  const s = abrir();
  s.irA(primera.semana);
  verificar(s.dobles().disponible && s.pedir().ok, 'sano, se puede pedir en la Liga');
  s.lesionar(lesion());
  const sin = s.pedir();
  verificar(!s.dobles().series.length && !sin.ok && sin.motivo === s.dobles().motivo, `lesionado, primero tiene que elegir jugar ("${sin.motivo}")`);
  s.elegir();
  verificar(s.pedir().ok && s.dobles().pedido, 'si elige jugar igual, sí');
  s.elegir(false);
  verificar(!s.dobles().pedido, 'y si se arrepiente, el pedido se borra');
  s.elegir(); s.pedir();
  s.lesionar(lesion('grave', 10));
  verificar(!s.pedir().ok, `con una grave no ("${s.dobles().motivo}")`);

  const [argentino] = fechaDe('campeonatoArgentino');
  const a = abrir();
  a.irA(argentino.semana);
  verificar(a.dobles().series.some((x) => x.clave === 'campeonatoArgentino') && a.pedir().ok && a.equipo() === null, 'sano, se puede pedir en el Campeonato Argentino');
  a.lesionar(lesion('leve', 3));
  const { puedeJugar, competencias, texto } = a.equipo();
  verificar(!a.dobles().disponible && !a.pedir().ok && !a.elegir().ok && !puedeJugar && competencias.length === 1, `lesionado no, y dice por qué ("${texto}")`);
  a.lesionar(lesion('leve', 1));
  verificar(a.equipo() === null && a.dobles().disponible, 'si se cura antes, sí');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
