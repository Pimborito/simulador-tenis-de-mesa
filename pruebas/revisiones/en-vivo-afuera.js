// Revisión de los partidos en vivo de afuera del calendario local y de la inscripción a dobles (v0.85.0).
// Uso: node pruebas/revisiones/en-vivo-afuera.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que en el modo `importantes` se frene en los selectivos, los torneos con la Selección, los WTT y
// las ligas de Europa (y no en lo que no es importante), que la semana repetida dé lo mismo que de corrido, y que el jugador se anote en los dobles de los
// torneos abiertos por la API y los juegue, con el motivo cuando no puede.
import { crearPartida } from '../../engine/carrera/partida.js';
import { sumarAlPlantel } from '../../engine/internacional/ligasEuropa.js';
import { doblesDelTorneo } from '../../engine/nacional/torneoAbierto.js';
import { crearJuego } from '../../api/juego.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

/** Una partida con un jugador de Selección: 22 años y muy por encima del resto. */
function figura(nivel = 98, edad = 22) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad, sexo: 'm', familia: 'pudiente' });
  for (const k of Object.keys(p.usuario.atributos)) { p.usuario.atributos[k] = nivel; p.usuario.techos[k] = 99; }
  p.usuario.elo = 2600;
  p.usuario.tmt = { perfil: null };
  p.economia.saldo = 1e9;
  return p;
}
/** Pasa una semana: anota los torneos en que se frenó (simula cada partido apenas se lo ofrecen) y deja al jugador sano. */
function pasar(juego, vistos) {
  const p = () => juego._partida();
  Object.assign(p().usuario.estado, { cansancio: 5, estres: 5, animo: 80, lesion: null, volviendo: null });
  p().economia.saldo = 1e9;
  let r = juego.enviar({ tipo: 'continuar' });
  for (let guarda = 0; guarda < 400 && r.ok && r.estado.freno; guarda++) {
    const f = r.estado.freno;
    if (f.tipo === 'partidoEnVivo') { if (vistos) (vistos[f.datos.partido.torneo] ??= []).push(f.datos.partido.ronda); r = juego.enviar({ tipo: 'responder', freno: f.id, clave: 'simular' }); }
    else r = juego.enviar({ tipo: 'responder', freno: f.id, clave: 'porDefecto' });
  }
  if (!r.ok) verificar(false, `la semana falló: ${r.motivo}`);
  return r;
}

/** Las semanas desde `desde` hasta `hasta`, en el modo dado: los torneos en que se frenó. */
function tramo(p, desde, hasta, { modo = 'importantes', inscripciones = {} } = {}) {
  p.mundo.semana = desde;
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: modo });
  const vistos = {};
  for (let s = desde; s <= hasta; s++) {
    juego.enviar({ tipo: 'decidir', decision: { inscripciones } });
    pasar(juego, vistos);
  }
  const nombres = Object.keys(vistos);
  return { juego, nombres, hay: (patron) => nombres.find((n) => patron.test(n)) };
}

console.log('1. La Selección, los selectivos y los WTT');
{
  const p = figura();
  pasar(crearJuego({ partida: p, autoguardar: false }));
  // Titular de Mayores desde ya (en el juego se gana en el selectivo del año anterior).
  p.mundo.internacional.seleccion.porAnio[p.mundo.anio]['mayores-m'].titulares[0] = p.usuario.id;
  const a = tramo(p, 23, 28, { inscripciones: { internacional: { torneos: ['contender-28'] } } });
  verificar(a.hay(/Sudamericano/), `se frena en los torneos con la Selección (${a.hay(/Sudamericano/)})`);
  verificar(a.hay(/Contender/), `y en los WTT (${a.hay(/Contender/)})`);
  const b = tramo(figura(), 43, 48);
  verificar(b.hay(/Selectivo/), `y en los selectivos (${b.hay(/Selectivo/)})`);
  verificar(![...a.nombres, ...b.nombres].some((n) => /TMT|Regional|Grand Prix|Challenger/i.test(n)), 'lo que no es importante sigue de corrido');
}

console.log('\n2. Las ligas de Europa');
{
  const enEuropa = () => {
    const p = figura(82, 23);
    p.mundo.semana = 37;
    const division = p.mundo.internacional.europa.divisiones.find((d) => d.pais === 'portugal' && d.sexo === 'm');
    sumarAlPlantel(p.mundo, division.equipos[0].id, p.usuario.id);
    p.usuario.residencia = { tipo: 'temporada', divisionId: division.id, equipoId: division.equipos[0].id, desde: { anio: p.mundo.anio, semana: 28 }, hasta: { anio: 2099, semana: 28 }, sueldo: 1500, semanasAfuera: 20 };
    return p;
  };
  const vivo = tramo(enEuropa(), 37, 40);
  verificar(vivo.hay(/Portugal/), `se frena en las series de su liga (${vivo.hay(/Portugal/)})`);
  verificar(tramo(enEuropa(), 37, 40, { modo: 'ninguno' }).nombres.length === 0, 'y con el modo `ninguno` no se frena en nada');
}

console.log('\n3. Los dobles de los torneos abiertos');
{
  const semanaDe = (tipo) => EVENTOS_CALENDARIO.find((e) => e.tipo === tipo).semana;
  const enElTorneo = (tipo, p) => {
    p.mundo.semana = semanaDe(tipo);
    const juego = crearJuego({ partida: p, autoguardar: false });
    juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
    const torneo = () => juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' }).datos.torneos.find((t) => t.tipo === tipo);
    return { juego, torneo, inscribir: (x) => juego.enviar({ tipo: 'inscribir', clave: tipo, ...x }) };
  };
  const abierto = enElTorneo('abiertoRepublica', figura(80));
  verificar(abierto.torneo().dobles.disponible && abierto.torneo().dobles.categoria.clave === 'tc-m' && !abierto.torneo().dobles.elegido, `la pantalla los ofrece (${abierto.torneo().dobles.categoria.texto})`);
  verificar(abierto.inscribir({ categorias: ['tc'], dobles: true }).ok && abierto.torneo().dobles.elegido, 'se anota también en los dobles');
  verificar(abierto.inscribir({ categorias: ['tc'] }).ok && !abierto.torneo().dobles.elegido, 'y se puede sacar anotándose sin ellos');
  abierto.inscribir({ categorias: ['tc'], dobles: true });
  pasar(abierto.juego);
  const jugados = abierto.juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' }).datos;
  const dobles = JSON.stringify(jugados).match(/"modalidad":"dobles"/g)?.length ?? 0;
  verificar(dobles > 0, `los juega y quedan en su historial (${dobles} partidos)`);

  const flojo = enElTorneo('abiertoRepublica', figura(45, 20));
  const r = flojo.inscribir({ categorias: ['tc'], dobles: true });
  verificar(!flojo.torneo().dobles.disponible && !r.ok && /nivel/.test(r.motivo), `sin nivel no puede y dice por qué ("${r.motivo}")`);
  const regional = enElTorneo('regionalAbierto', figura(80));
  verificar(regional.torneo().dobles === null && /no tiene dobles/.test(regional.inscribir({ categorias: ['tc'], dobles: true }).motivo), 'en un Regional no hay dobles');
  const superSerie = enElTorneo('superSerieTC', figura(80));
  verificar(/no tiene dobles/.test(superSerie.inscribir({ dobles: true }).motivo), 'ni en una Súper Serie');
  verificar(superSerie.inscribir({}).ok && superSerie.torneo().inscripto && superSerie.torneo().division.texto, `un hombre se anota en su división del Todo Competidor sin elegir categoría (${superSerie.torneo().division.texto})`);
  pasar(superSerie.juego);
  verificar(/superSerie/.test(JSON.stringify(superSerie.juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados' }).datos)), 'y la juega');
  const chico = { ...figura(50).usuario, edad: 12 };
  const semana = semanaDe('challenger');
  verificar(doblesDelTorneo(chico, semana, 'challenger', ['sub13']).clave === 'sub13-m', 'un Sub-13 juega los dobles Sub-13');
  verificar(/Sub-23/.test(doblesDelTorneo(chico, semana, 'challenger', ['sub13', 'tc']).motivo), 'pero en un Challenger no si se anota en el Todo Competidor');
  verificar(doblesDelTorneo(chico, semanaDe('abiertoRepublica'), 'abiertoRepublica', ['sub13', 'tc']).clave === 'sub13-m', 'y en el Abierto sí');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
