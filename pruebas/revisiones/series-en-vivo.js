// Revisión de las series de equipos en vivo (v0.87.0): engine/equipos/capitan.js (pedirElDobles), engine/equipos/convocados.js, engine/equipos/serie.js
// (`info.serie`) y api/serieEnVivo.js.
// Uso: node pruebas/revisiones/series-en-vivo.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que el capitán acepte solo si el equipo no pierde mucho y arme una formación válida, que sin
// pedido no cambie nada, que el marcador, la formación y lo que falta de la serie sean los del motor, que diga cuándo un partido define, que el resumen
// cuente cómo terminó, y que todo se pueda guardar y retomar.
import { armarFormacion, pedirElDobles, valorDePareja } from '../../engine/equipos/capitan.js';
import { jugarSerie } from '../../engine/equipos/serie.js';
import { crearAzar } from '../../engine/azar.js';
import { SISTEMAS, LISTA_BUENA_FE } from '../../data/series.js';
import { tieneDobles } from '../../engine/equipos/sistemas.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const seguir = (juego, estado, op) => comun.seguir(juego, estado, { verificar, ...op });
const empezar = (partida, op) => comun.empezar(partida, { verificar, ...op });
const pasar = async (juego, op) => seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, op);
const descansar = (juego) => Object.assign(juego._partida().usuario.estado, { cansancio: 5, estres: 5, lesion: null, volviendo: null });

console.log('1. El capitán');
{
  const p = comun.figura({ semilla });
  const azar = crearAzar(semilla);
  const hombres = p.mundo.jugadores.filter((j) => j.sexo === 'm' && j.edad > 15);
  const cuenta = { aceptado: 0, yaJuega: 0, rechazado: 0 };
  let mal = 0;
  let primero = 0;
  for (const sistema of Object.keys(SISTEMAS).filter(tieneDobles)) {
    for (let n = 0; n < 300; n++) {
      const base = azar.entero(0, hombres.length - 40);
      const grupo = azar.mezclar(hombres.slice(base, base + 40)).slice(0, LISTA_BUENA_FE[sistema].minimo + azar.entero(0, 2));
      const suya = armarFormacion(sistema, grupo);
      const antes = JSON.stringify([Object.values(suya.lugares).map((j) => j.id), suya.pareja.map((j) => j.id)]);
      const jugador = azar.elegir(grupo);
      const { formacion, respuesta } = pedirElDobles(sistema, grupo, suya, jugador);
      cuenta[respuesta.resultado] += 1;
      const lugares = Object.values(formacion.lugares);
      const distintos = new Set(lugares).size === lugares.length && new Set(formacion.pareja).size === 2 && [...lugares, ...formacion.pareja].every((j) => grupo.includes(j));
      const estaBien = (respuesta.resultado === 'rechazado') === !formacion.pareja.includes(jugador);
      const mismasLetras = Object.keys(formacion.lugares).join() === Object.keys(suya.lugares).join();
      const fija = !SISTEMAS[sistema].pareja || (formacion.pareja.every((j) => [formacion.lugares.B, formacion.lugares.C].includes(j)));
      const intacta = JSON.stringify([Object.values(suya.lugares).map((j) => j.id), suya.pareja.map((j) => j.id)]) === antes;
      if (!distintos || !estaBien || !mismasLetras || !fija || !intacta || /[{}]|undefined/.test(respuesta.texto)) mal += 1;
      if (SISTEMAS[sistema].pareja && suya.lugares.A === jugador && respuesta.resultado === 'aceptado') primero += 1;
      if (respuesta.resultado === 'rechazado' && !SISTEMAS[sistema].pareja) {
        const mejorConEl = Math.max(...grupo.filter((j) => j !== jugador).map((j) => valorDePareja(jugador, j)));
        if (valorDePareja(...suya.pareja) - mejorConEl <= 3) mal += 1;
      }
    }
  }
  verificar(mal === 0, `las formaciones salen bien armadas (${Object.values(cuenta).reduce((a, b) => a + b)} pedidos)`);
  verificar(Object.values(cuenta).every((n) => n > 50), `acepta, rechaza o ya lo tenía (${cuenta.aceptado}, ${cuenta.rechazado} y ${cuenta.yaJuega})`);
  verificar(primero > 0, `hasta el primero del equipo puede pasar al dobles (${primero} veces)`);

  const jugar = (pedido) => {
    const [a, b] = [hombres.slice(0, 5), hombres.slice(5, 10)].map((g) => structuredClone(g));
    const pedidoDeDobles = pedido && { jugador: pedido === 'afuera' ? { id: 'nadie' } : a[pedido - 1], respuestas: [] };
    const serie = jugarSerie({ equipos: [{ id: 'a', nombre: 'A' }, { id: 'b', nombre: 'B' }], presentes: [a, b], sistema: 'copaDavis', azar: crearAzar(5), nombre: 'x', pedidoDeDobles });
    return { serie: JSON.stringify(serie), respuestas: pedidoDeDobles?.respuestas };
  };
  verificar(jugar(null).serie === jugar('afuera').serie && jugar('afuera').respuestas.length === 0, 'quien no vino a la serie no cambia nada');
}

/** Lo que tiene que cumplir la serie de un freno, comparada con los partidos anteriores que la interfaz ya vio. */
const problemas = [];
function mirarLaSerie(f, usuarioId) {
  const { serie: s, modalidad, rival, rivales } = f.datos.partido;
  const anotar = (cond, texto) => { if (!cond) problemas.push(texto); };
  if (!s) { problemas.push('un partido de una serie sin su serie'); return; }
  const jugados = s.partidos.filter((x) => x.estado === 'jugado');
  const ahora = s.partidos.filter((x) => x.estado === 'ahora');
  anotar(ahora.length === 1 && ahora[0].numero === s.numeroDePartido && jugados.length === s.numeroDePartido - 1, 'cuál se juega ahora');
  anotar(ahora[0]?.esTuyo && ahora[0].modalidad === modalidad && ahora[0].rivales.map((r) => r.id).join() === (rivales ?? [rival]).map((r) => r.id).join(), 'el de ahora es el suyo, contra su rival');
  anotar(s.marcador[0] === jugados.filter((x) => x.ganado).length && s.marcador[1] === jugados.filter((x) => !x.ganado).length, 'el marcador');
  anotar(jugados.every((x) => x.sets.length && (x.sets.filter(([a, b]) => a > b).length > x.sets.length / 2) === x.ganado), 'los sets de cada partido, desde su lado');
  anotar(s.partidos.every((x) => x.propios.length === (x.modalidad === 'dobles' ? 2 : 1) && x.rivales.length === x.propios.length && x.esTuyo === x.propios.some((j) => j.id === usuarioId && j.esVos)), 'quién juega cada uno');
  anotar(s.define.siGana === (s.marcador[0] === s.aGanar - 1 && s.marcador[1] < s.aGanar) && s.define.siPierde === (s.marcador[1] === s.aGanar - 1 && s.marcador[0] < s.aGanar), 'qué define el partido');
  anotar([...s.propio.formacion, ...s.propio.suplentes].filter((j) => j.esVos).length === 1 && ![...s.rival.formacion, ...s.rival.suplentes].some((j) => j.esVos), 'está en su equipo');
  anotar(new Set([...s.propio.formacion, ...s.propio.suplentes].map((j) => j.id)).size === s.propio.formacion.length + s.propio.suplentes.length, 'nadie repetido');
  anotar([s.propio, s.rival].every((e) => 'clubId' in e && 'identidadDelClub' in e), 'con qué dibujar el escudo');
  anotar(s.propio.nombre && s.rival.nombre && JSON.stringify(s) === JSON.stringify(JSON.parse(JSON.stringify(s))) && !/undefined|"nombre":(null|"")/.test(JSON.stringify(s)), 'JSON puro y con nombres');
}
const deSerie = (f) => f.tipo === 'partidoEnVivo' && f.datos.partido.ronda === 'Serie';
const revisar = (vistos, usuarioId) => { problemas.length = 0; vistos.filter(deSerie).forEach((f) => mirarLaSerie(f, usuarioId)); return [...new Set(problemas)]; };

console.log('\n2. La serie alrededor del partido (liga de Europa)');
{
  const partida = comun.enEuropa({ semilla });
  const { id } = partida.usuario;
  const juego = await empezar(partida, { ajustes: { partidosEnVivo: 'importantes' } });
  const vistos = []; const terminados = []; let resumenes = []; let pausasConResumen = 0;
  for (let s = 37; s <= 48; s++) {
    let estado = (await juego.enviar({ tipo: 'continuar' })).estado;
    while (estado.freno) {
      const f = estado.freno;
      if (f.tipo === 'partidoEnVivo') { vistos.push(f); if (f.datos.partidosAnteriores.some((x) => x.serie)) pausasConResumen += 1; }
      const r = await juego.enviar({ tipo: 'responder', freno: f.id, clave: f.tipo === 'partidoEnVivo' ? (f.datos.decision.tipo === 'plan' ? 'plan:equilibrado' : 'simular') : 'porDefecto' });
      if (!r.ok) { verificar(false, r.motivo); break; }
      if (r.partidoTerminado?.ronda === 'Serie') terminados.push(r.partidoTerminado);
      if (r.partidosEnVivo?.length) resumenes.push(...r.partidosEnVivo);
      estado = r.estado;
    }
    descansar(juego);
  }
  const mal = revisar(vistos, id);
  const planes = vistos.filter((f) => deSerie(f) && f.datos.decision.tipo === 'plan');
  verificar(!mal.length && planes.length > 5, `marcador, formación, partidos y qué define coinciden (${planes.length} partidos)${mal.length ? `: ${mal.join(' / ')}` : ''}`);
  verificar(planes.some((f) => f.datos.partido.serie.numeroDePartido > 1) && planes.some((f) => f.datos.partido.serie.define.texto), `avisa cuando su partido define ("${planes.find((f) => f.datos.partido.serie.define.texto)?.texto}")`);
  const { torneos } = (await juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 50 })).datos;
  const jugadas = torneos.filter((t) => t.serie);
  const contadas = resumenes.filter((r) => r.serie !== null);
  verificar(contadas.length === terminados.length && contadas.every((r) => r.serie.terminada && Math.max(...r.serie.marcador) > 0 && jugadas.some((t) => t.serie.ganada === r.serie.ganada && [r.serie.propio, r.serie.rival].every((n) => JSON.stringify(t.serie).includes(n)))), `al cerrar la semana cuenta cómo terminó cada serie, igual que el historial (${contadas.length} partidos, ${jugadas.length} series)`);
  verificar(terminados.every((t) => t.serie?.marcador.some((n) => n > 0)) && terminados.some((t) => !t.serie.terminada), 'y al terminar cada partido, cómo va');
  verificar(pausasConResumen > 0, 'en su segundo partido sigue viendo el primero con su serie');
  const anotados = [...terminados, ...contadas].map((r) => r.serie);
  verificar(anotados.every((x) => x.partidos.filter((p) => p.estado === 'jugado' && p.ganado).length === x.marcador[0] && x.partidos.filter((p) => p.estado === 'jugado' && !p.ganado).length === x.marcador[1]), 'y los partidos de la serie, también los que se jugaron después del suyo, con quién ganó cada uno');
  verificar(anotados.some((x) => x.terminada && x.partidos.some((p, i) => p.estado === 'jugado' && !p.esTuyo && x.partidos.slice(0, i).some((q) => q.esTuyo))), 'entre ellos, alguno posterior al suyo');
}

console.log('\n3. Pedirle el dobles al capitán');
{
  const juego = await empezar(comun.enEuropa({ semilla }), { ajustes: { partidosEnVivo: 'importantes' } });
  const ver = async () => (await juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' })).datos.doblesDeEquipo;
  const respuestas = []; let sinSeries = 0; const vistos = []; const malos = [];
  for (let s = 37; s <= 50; s++) {
    const { disponible, motivo, series } = await ver();
    const r = await juego.enviar({ tipo: 'pedirDobles' });
    if (r.ok !== disponible || (!disponible && (r.motivo !== motivo || !motivo)) || (disponible && (!series[0].nombre || !(await ver()).pedido))) malos.push(s);
    if (!disponible) sinSeries += 1;
    const frenos = []; let estado = (await juego.enviar({ tipo: 'continuar' })).estado;
    while (estado.freno) {
      const f = estado.freno;
      frenos.push(f);
      estado = (await juego.enviar({ tipo: 'responder', freno: f.id, clave: f.tipo === 'partidoEnVivo' ? 'simular' : 'porDefecto' })).estado;
    }
    const aviso = frenos.filter((f) => f.tipo === 'pedidoDeDobles');
    if (aviso.length !== (disponible ? 1 : 0)) malos.push(s);
    respuestas.push(...aviso.flatMap((f) => f.datos.respuestas));
    vistos.push(...frenos.filter(deSerie));
    if (aviso[0]?.datos.respuestas.some((x) => x.resultado !== 'rechazado') && !frenos.some((f) => f.tipo === 'partidoEnVivo' && f.datos.partido.serie?.partidos.some((x) => x.modalidad === 'dobles' && x.esTuyo))) malos.push(`${s} sin dobles`);
    if ((await ver()).pedido) malos.push(`${s} sigue pedido`);
    descansar(juego);
  }
  verificar(!malos.length && sinSeries > 0 && respuestas.length > 2, `se puede pedir solo cuando hay series con dobles, y avisa qué contestó (${respuestas.length} respuestas)${malos.length ? `: mal ${malos.join(', ')}` : ''}`);
  verificar(respuestas.every((r) => r.rival && r.torneo && /^El capitán/.test(r.texto) && !/[{}]|undefined/.test(r.texto)), `con su texto ("${respuestas[0]?.texto}")`);
  verificar(vistos.some((f) => f.datos.partido.serie.respuestaDelCapitan) && !revisar(vistos, juego._partida().usuario.id).length, 'la respuesta también está en la serie, y la formación sigue bien');
  verificar(!(await juego.enviar({ tipo: 'pedirDobles', pedir: 'si' })).ok && (await juego.enviar({ tipo: 'pedirDobles', pedir: false })).ok, 'un valor raro da error y se puede dejar de pedir');
}

console.log('\n4. En la Liga, la Copa, el Campeonato Argentino y la Selección');
{
  const conSerie = new Map(); const malas = []; const conEscudo = [];
  /** Juega un año pidiendo el dobles cada semana. `preparar(partida, semana)` lo mete en el equipo que se quiera mirar. */
  const jugarElAnio = async (desde, hasta, preparar) => {
    const partida = comun.figura({ semilla, nivel: 98, semana: desde });
    const { id } = partida.usuario;
    const juego = await empezar(partida, { ajustes: { partidosEnVivo: 'importantes' } });
    for (let s = desde; s <= hasta; s++) {
      descansar(juego);
      preparar(juego._partida(), s);
      const pedido = (await juego.enviar({ tipo: 'pedirDobles' })).ok;
      const series = (await pasar(juego, { jugar: () => false })).vistos.filter(deSerie);
      malas.push(...revisar(series, id));
      if (series.length && !pedido) malas.push(`semana ${s}: jugó una serie que no figuraba`);
      for (const { datos: { partido } } of series) if (/Liga|Copa/.test(partido.torneo)) conEscudo.push([partido.serie.propio, partido.serie.rival].every((e) => e.clubId));
      for (const { datos: { partido } } of series) conSerie.set(partido.torneo.split(/[:,]/)[0].replace(/^\d+º | \d+$/g, ''), `${partido.serie.propio.nombre} contra ${partido.serie.rival.nombre}`);
    }
  };
  await jugarElAnio(1, 52, ({ mundo, usuario }, s) => { if (s === 2) mundo.internacional.seleccion.porAnio[mundo.anio]['mayores-m'].titulares[0] = usuario.id; });
  // El equipo del Campeonato Argentino sale de la Carrera de Campeones: se lo pone primero. Va aparte porque con la Selección puede estar de viaje.
  await jugarElAnio(29, 29, ({ mundo, usuario }) => {
    const categorias = Object.fromEntries(['honor', 'mayores-f'].map((clave) => [clave, mundo.jugadores.filter((j) => j.sexo === (clave === 'honor' ? 'm' : 'f')).slice(0, 20).map((j) => j.id)]));
    categorias.honor.unshift(usuario.id);
    mundo.carrerasCerradas.push({ temporada: 'de prueba', categorias });
  });
  verificar(!malas.length, `todas bien armadas${malas.length ? `: ${[...new Set(malas)].join(' / ')}` : ''}`);
  for (const [torneo, equipos] of conSerie) console.log(`       ${torneo}: ${equipos}`);
  verificar(conEscudo.length && conEscudo.every(Boolean), `en la Liga y la Copa, los dos equipos llegan con su club (${conEscudo.length} partidos)`);
  verificar(['Liga de Equipos', 'Copa de Clubes', 'Campeonato Argentino', 'Sudamericano de Mayores'].every((t) => [...conSerie.keys()].some((c) => c.startsWith(t))), `en ${conSerie.size} competencias distintas`);
}

console.log('\n5. Guardar y retomar');
{
  const enElSegundo = (f) => deSerie(f) && f.datos.partido.serie.numeroDePartido > 1 && f.datos.decision.tipo !== 'plan' && f.datos.decision.situacion.set === 2;
  await comun.guardarYRetomar('el segundo partido de una serie', comun.enEuropa({ semilla }), { verificar, donde: enElSegundo, semanas: 5 });
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
