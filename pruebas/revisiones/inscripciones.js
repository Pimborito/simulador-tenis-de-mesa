// Revisión de la inscripción a los torneos de la semana (v0.94.0).
// Uso: node pruebas/revisiones/inscripciones.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que con dos Regionales la misma semana se elija a cuál ir, que solo se cobre lo que se jugó (y se avise por
// qué no se jugó lo demás), que cada torneo diga cuánto sale y por qué no se puede anotar, y que los torneos jugados salgan con las categorías y los nombres escritos.
import { crearPartida, pasarAFetemba } from '../../engine/carrera/partida.js';
import { invitarPareja, cortarPareja, candidatosAPareja } from '../../engine/carrera/parejaDeDobles.js';
import { equiposDelFinDeSemana } from '../../engine/equipos/convocados.js';
import { semestreDe } from '../../engine/equipos/fixture.js';
import { jugarFecha } from '../../engine/circuito.js';
import { crearJuego } from '../../api/juego.js';
import { diaDelEvento } from '../../api/vistas/comun.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const semanaDe = (tipo, filtro = () => true) => EVENTOS_CALENDARIO.find((e) => e.tipo === tipo && filtro(e)).semana;
const LOS_DOS_REGIONALES = semanaDe('regionalAbierto', (e) => EVENTOS_CALENDARIO.filter((x) => x.tipo === e.tipo && x.semana === e.semana).length > 1);

function partidaEn(semana, { edad = 22, nivel = 70, saldo = 5e6 } = {}) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad, sexo: 'm', familia: 'pudiente' });
  for (const k of Object.keys(p.usuario.atributos)) { p.usuario.atributos[k] = nivel; p.usuario.techos[k] = 99; }
  p.usuario.edad = edad;
  p.usuario.tmt.rating = 1500;
  pasarAFetemba(p, { sigueEnTmt: true });
  p.economia.saldo = saldo;
  p.mundo.semana = semana;
  const juego = crearJuego({ partida: p, autoguardar: false });
  juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
  const ver = (pantalla, x = {}) => juego.enviar({ tipo: 'ver', pantalla, ...x }).datos;
  return {
    p, juego, ver, torneo: (clave) => ver('inscripciones').torneos.find((t) => t.clave === clave),
    inscribir: (clave, x = {}) => juego.enviar({ tipo: 'inscribir', clave, ...x }),
    /** Juega la semana: los avisos, lo que se cobró de inscripciones y los torneos de esa semana en el historial. */
    jugar() {
      let r = juego.enviar({ tipo: 'continuar' });
      const avisos = [];
      while (r.ok && r.estado.freno) { avisos.push(r.estado.freno); r = juego.enviar({ tipo: 'responder', freno: r.estado.freno.id, clave: 'porDefecto' }); }
      const despues = juego._partida();
      return { avisos: avisos.filter((f) => f.tipo === 'inscripcionesSinJugar').flatMap((f) => f.datos.avisos), cobrado: despues.economia.semana.gastos.inscripciones ?? 0, torneos: ver('torneosJugados').torneos.filter((t) => t.semana === semana) };
    },
  };
}

/** Ese semestre no se juega la Liga. */
const sinLiga = ({ mundo }) => { mundo.liga.semestre = `${mundo.anio}-${semestreDe(mundo.semana)}`; mundo.liga.categorias = {}; };

console.log('1. Dos Regionales la misma semana');
{
  const s = partidaEn(LOS_DOS_REGIONALES);
  const [salta, rosario] = s.ver('inscripciones').torneos.filter((t) => t.tipo === 'regionalAbierto');
  verificar(salta.clave !== rosario.clave && salta.sede.texto === 'Salta' && rosario.sede.texto === 'Rosario', `cada uno con su clave y su sede (${salta.clave}, ${rosario.clave})`);
  verificar(s.inscribir(rosario.clave, { categorias: ['tc'] }).ok && s.torneo(rosario.clave).inscripto && !s.torneo(salta.clave).inscripto, 'se anota a uno solo');
  verificar(s.inscribir(salta.clave, { anotado: false }).ok && s.torneo(rosario.clave).inscripto, 'desanotarse del otro no lo borra');
  s.inscribir(salta.clave, { categorias: ['tc'] });
  verificar(s.torneo(salta.clave).inscripto && !s.torneo(rosario.clave).inscripto && s.ver('inscripciones').anotados === 1, 'anotarse al otro lo cambia');
  for (const elegido of [salta, rosario]) {
    const x = partidaEn(LOS_DOS_REGIONALES);
    sinLiga(x.p);
    x.inscribir(elegido.clave, { categorias: ['tc'] });
    const r = x.jugar();
    const sigla = { Salta: 'ASTM', Rosario: 'ASATEME' }[elegido.sede.texto];
    const suyos = r.torneos.filter((t) => t.tipo === 'abierto');
    verificar(suyos.length === 1 && suyos[0].nombre.includes(sigla) && r.cobrado > 0 && !r.avisos.length, `elige ${elegido.sede.texto}, juega ahí y lo paga (${suyos.map((t) => t.nombre)})`);
  }
}

console.log('\n2. Solo se cobra lo que se jugó');
{
  // Con su equipo en la Liga el mismo fin de semana: si la juega, el Regional no.
  let conLiga = 0, mal = 0, muestra = null;
  for (let i = 0; i < 6; i++) {
    const s = partidaEn(semanaDe('ligaEquipos', (e) => e.etapa === 'clasificacion'), { nivel: 60 + i * 5 });
    s.jugar(); // arranca el semestre: queda en la lista de su club
    s.juego._partida().mundo.semana = LOS_DOS_REGIONALES;
    const posible = equiposDelFinDeSemana(s.juego._partida().mundo, s.juego._partida().usuario).length > 0;
    const { clave, advertencia, costo } = s.ver('inscripciones').torneos.find((t) => t.tipo === 'regionalAbierto');
    s.inscribir(clave, { categorias: ['tc'] });
    const r = s.jugar();
    const jugoLiga = r.torneos.some((t) => t.tipo === 'ligaSerie'), jugoRegional = r.torneos.some((t) => t.tipo === 'abierto');
    if (jugoLiga) { conLiga += 1; muestra ??= r.avisos[0]?.texto; }
    if (posible !== Boolean(advertencia) || (jugoLiga && jugoRegional) || jugoRegional !== r.cobrado > 0 || jugoRegional === r.avisos.length > 0 || (r.cobrado && Math.abs(r.cobrado - costo.valor) > 2)) mal += 1;
  }
  verificar(conLiga > 0 && !mal, `con la Liga el mismo fin de semana avisa antes, no lo cobra y dice por qué (${conLiga} de 6 jugaron la Liga; "${muestra}")`);

  const falta = partidaEn(semanaDe('superSerieTC'));
  falta.juego.enviar({ tipo: 'decidir', decision: { inscripciones: { superSerieTC: { division: true, categorias: [], ausencia: { motivo: 'personal', certificado: false } } } } });
  const w = falta.jugar();
  verificar(w.cobrado > 0 && !w.avisos.length, 'faltar por decisión propia (W.O.) no devuelve la inscripción');

  const lesionado = partidaEn(LOS_DOS_REGIONALES);
  sinLiga(lesionado.p);
  lesionado.inscribir('regionalAbierto:asateme', { categorias: ['tc'] });
  lesionado.p.usuario.estado.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 5 };
  const l = lesionado.jugar();
  verificar(l.cobrado === 0 && l.avisos[0]?.motivo === 'lesion', `lesionado tampoco ("${l.avisos[0]?.texto}")`);

  let slams = 0, sinCobrar = 0;
  for (let i = 0; i < 4; i++) {
    const s = partidaEn(semanaDe('grandSlam'), { nivel: 25 + i * 5 });
    s.inscribir('grandSlam');
    const r = s.jugar();
    slams += 1;
    if (!r.cobrado || r.avisos.length) sinCobrar += 1;
  }
  verificar(sinCobrar === 0, `en el Grand Slam se juega y se paga aunque quede afuera en la zona (${slams})`);

  const dos = partidaEn(LOS_DOS_REGIONALES);
  sinLiga(dos.p);
  dos.inscribir('superSerieTC');
  dos.inscribir('regionalAbierto:astm', { categorias: ['tc'] });
  const cruce = dos.torneo('regionalAbierto:astm').advertencia;
  const d = dos.jugar();
  const jugoLaSerie = d.torneos.some((t) => t.tipo === 'superSerie'), jugoElRegional = d.torneos.some((t) => t.tipo === 'abierto');
  verificar(/Súper Serie/.test(cruce) && !(jugoLaSerie && jugoElRegional) && (!jugoLaSerie || d.avisos.some((a) => a.tipo === 'regionalAbierto' && a.motivo === 'otraCompetencia')), `con la Súper Serie el viernes, avisa que no llega al Regional ("${cruce}")`);
}

console.log('\n   El lugar en las Súper Series y el Grand Slam');
{
  let jugadas = 0, llenas = 0, pasados = 0, semanas = 0;
  for (const e of EVENTOS_CALENDARIO.filter((x) => x.tipo === 'superSerieMenores')) {
    const p = crearPartida({ semilla, arranque: 'deGrande', edad: 22, sexo: 'm', familia: 'pudiente' });
    p.mundo.semana = e.semana;
    const r = jugarFecha({ tipo: e.tipo, jugadores: p.mundo.jugadores, azar: p.azar, semana: e.semana, jugadorUsuario: p.usuario, inscripcionUsuario: { categorias: ['sub23'] }, nombreFecha: 'x' });
    const cuadro = r.torneos.find((t) => t.posiciones.some((x) => x.id === p.usuario.id));
    semanas += 1;
    if (cuadro) jugadas += 1;
    if (cuadro?.posiciones.length === 48) llenas += 1;
    if (r.torneos.some((t) => t.posiciones.length > 48)) pasados += 1;
  }
  verificar(jugadas === semanas && llenas > 0 && !pasados, `anotado, siempre tiene su lugar y el cuadro no pasa de 48 (${jugadas} de ${semanas}; ${llenas} llenos)`);
  const textos = new Set();
  let faltan = 0;
  for (let i = 0; i < 8; i++) {
    const s = partidaEn(semanaDe('grandSlam'), { nivel: 20 + i * 10 });
    s.inscribir('grandSlam');
    const slams = s.jugar().torneos.filter((t) => t.tipo === 'grandSlam');
    if (!slams.length || slams.some((t) => !t.partidos.length || t.resultado === 'Sin dato' || t.titulo !== 'Grand Slam' || !t.fecha || !t.categoria)) faltan += 1;
    slams.forEach((t) => textos.add(`${t.categoria}: ${t.resultado}`));
  }
  verificar(!faltan && [...textos].some((t) => /afuera/.test(t)), `el Grand Slam figura siempre, con sus partidos (${[...textos].join('; ')})`);
}

console.log('\n3. Cuánto sale y si se puede anotar');
{
  const maxi = semanaDe('superSerieMaxi');
  const chico = partidaEn(maxi, { edad: 15 });
  const t = chico.torneo('superSerieMaxi');
  verificar(!t.puedeAnotarse && /Maxi-24/.test(t.motivo) && !chico.inscribir('superSerieMaxi', { categorias: ['maxi24'] }).ok, `un chico no puede en la Maxi y dice por qué ("${t.motivo}")`);
  const pobre = partidaEn(LOS_DOS_REGIONALES, { saldo: 20000 });
  const caro = pobre.ver('inscripciones').torneos.find((x) => x.tipo === 'regionalAbierto');
  verificar(caro.costo.valor > 20000 && !caro.alcanza && !caro.puedeAnotarse && !pobre.inscribir(caro.clave, { categorias: ['tc'] }).ok, `sin plata no deja (${caro.costo.texto}: "${caro.motivo}")`);
  const justo = partidaEn(LOS_DOS_REGIONALES, { saldo: caro.costo.valor + 4000 });
  justo.inscribir(caro.clave, { categorias: ['tc'] });
  verificar(justo.torneo(caro.clave).alcanza && !justo.torneo('superSerieTC').alcanza, 'cuenta lo que ya se gastó en las otras inscripciones');
  const conCurso = partidaEn(LOS_DOS_REGIONALES);
  conCurso.juego.enviar({ tipo: 'decidir', decision: { curso: true } });
  verificar(/curso/.test(conCurso.torneo('superSerieTC').motivo ?? ''), `con el curso, no ("${conCurso.torneo('superSerieTC').motivo}")`);
  let faltan = 0;
  for (let semana = 1; semana <= 52; semana++) {
    for (const x of partidaEn(semana, { edad: 15 + (semana % 3) * 15 }).ver('inscripciones').torneos) {
      if (!x.costo?.texto || typeof x.alcanza !== 'boolean' || x.puedeAnotarse !== (x.motivo === null) || x.categorias.some((c) => c.texto === c.clave)) { faltan += 1; console.log('      ', JSON.stringify(x).slice(0, 300)); }
    }
  }
  verificar(faltan === 0, 'todos los torneos del año traen costo, si alcanza, si puede y las categorías escritas');
}

console.log('\n4. Los días y los nombres');
{
  const viernes = EVENTOS_CALENDARIO.filter((e) => /^Viernes/.test(e.detalle));
  verificar(viernes.length > 0 && viernes.every((e) => diaDelEvento(e) === 'Viernes'), 'el día coincide con lo que dice el detalle');
  verificar(EVENTOS_CALENDARIO.filter((e) => e.tipo.startsWith('superSerie')).every((e) => ['Viernes', 'Sábado', 'Domingo'].includes(diaDelEvento(e))), 'las Súper Series caen siempre en el fin de semana');

  const s = partidaEn(1, { edad: 16, nivel: 62 });
  for (let i = 0; i < 70; i++) {
    s.juego.enviar({ tipo: 'decidir', automatico: true });
    s.juego._partida().economia.saldo = 5e6;
    let r = s.juego.enviar({ tipo: 'continuar' });
    if (r.estado?.freno) r = s.juego.enviar({ tipo: 'responderTodos' });
  }
  const { torneos } = s.ver('torneosJugados', { porPagina: 200 });
  const SIN_CATEGORIA = ['copaSerie', 'copa', 'ligaEuropa'];
  const sueltas = torneos.filter((t) => (SIN_CATEGORIA.includes(t.tipo) ? false : !t.categoria || /^[a-z]/.test(t.categoria) || t.categoria.includes(t.nombre)));
  verificar(torneos.length > 20 && !sueltas.length, `la categoría de cada torneo jugado sale escrita (${torneos.length}: ${[...new Set(torneos.map((t) => t.categoria))].filter(Boolean).slice(0, 12).join(', ')})${sueltas.length ? ` MAL: ${JSON.stringify(sueltas.slice(0, 3).map((t) => [t.tipo, t.nombre, t.categoria]))}` : ''}`);
  const pegados = torneos.filter((t) => !t.titulo || /\d{4}|sede| - |undefined/.test(t.titulo) || (t.tipo === 'tmt' && !t.sede) || (/sede/.test(t.nombre) && !t.sede));
  verificar(!pegados.length, `el título sale sin la fecha, la sede ni la categoría (${[...new Set(torneos.map((t) => [t.titulo, t.sede, t.fecha].filter(Boolean).join(' / ')))].slice(0, 8).join('; ')})${pegados.length ? ` MAL: ${JSON.stringify(pegados.slice(0, 3).map((t) => [t.nombre, t.titulo, t.sede]))}` : ''}`);
  const deParejas = torneos.flatMap((t) => t.partidos ?? []).filter((x) => x.companero);
  const sinNombre = torneos.flatMap((t) => t.partidos ?? []).flatMap((x) => [x.rival, x.companero, ...(x.rivales ?? [])]).filter((j) => j && !j.nombre);
  verificar(deParejas.length > 0 && !sinNombre.length, `todos los rivales y compañeros tienen nombre (${deParejas.length} partidos de dobles)`);
  verificar(torneos.filter((t) => t.tipo === 'liga').every((t) => t.nombre === 'Liga de equipos'), 'el podio de la Liga se llama Liga de equipos');
}

console.log('\n5. Después de terminar una pareja de dobles');
{
  const { p } = partidaEn(10);
  const dice = (id) => candidatosAPareja(p).find((c) => c.jugador.id === id)?.motivo;
  let companero = null, dijoQueNo = null;
  for (const c of candidatosAPareja(p)) {
    const r = invitarPareja(p, c.jugador.id);
    if (r.acepto) { companero = c.jugador.id; break; }
    dijoQueNo ??= c.jugador.id;
  }
  verificar(companero && cortarPareja(p).ok && /terminaron la pareja/.test(dice(companero)), `al que fue su pareja no le dice que le dijo que no ("${dice(companero)}")`);
  if (dijoQueNo) verificar(/dijo que no/.test(dice(dijoQueNo)), 'al que le dijo que no, sí');
}

console.log('\nDe qué club es cada TMT (v0.118.0)');
{
  const { p, ver } = partidaEn(10);
  const { torneos } = ver('inscripciones');
  const tmt = torneos.filter((t) => t.tipo === 'tmt');
  verificar(tmt.length > 0 && tmt.every((t) => t.nombre.includes(p.mundo.clubes.find((c) => c.id === t.clubId)?.nombre)), `cada TMT trae su clubId (${tmt.map((t) => t.clubId).join(', ')})`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
