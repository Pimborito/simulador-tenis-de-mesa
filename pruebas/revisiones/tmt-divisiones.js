// Divisiones del TMT del jugador del usuario (v0.52.2) y Ranking Nacional y rivales en `ranking` (v0.52.3).
// Qué mira: que la API muestre su división, ofrezca solo la suya y las de arriba, rechace una más baja o inexistente,
// no deje más de 2 divisiones y anote en su división si no elige. Se usa: node pruebas/revisiones/tmt-divisiones.js
// Y desde la v0.180.3, que juegue en la división en que se anotó aunque haya pocos (se completa con jugadores del lugar, que no quedan en el mundo).
// Tiene que dar: errores 0.
import { crearJuego } from '../../api/juego.js';
import { divisionesPosiblesTmt, jugarFinDeSemanaTmt, prepararTorneosTmt } from '../../engine/tmt.js';
import { crearAzar } from '../../engine/azar.js';

let errores = 0;
const chequear = (ok, texto) => { console.log(`${ok ? '  ok ' : '  MAL'} ${texto}`); if (!ok) errores++; };

chequear(divisionesPosiblesTmt({ tmt: { rating: null } }).posibles.length === 0, 'sin rating no elige división');
chequear(divisionesPosiblesTmt({ tmt: { rating: 913 } }).propia === 'octava', 'rating 913 es octava');
chequear(divisionesPosiblesTmt({ tmt: { rating: 1250 } }).posibles.join() === 'quinta,cuarta,tercera,segunda,primera', 'de quinta se puede subir pero no bajar');

const juego = crearJuego({});
await juego.enviar({ tipo: 'nuevaPartida', semilla: 5, arranque: 'deAdolescente', familia: 'media' });
let probadas = 0;
for (let i = 0; i < 80 && probadas < 2; i++) {
  const t = (await juego.enviar({ tipo: 'ver', pantalla: 'inscripciones' })).datos?.torneos?.find((x) => x.tipo === 'tmt');
  const rating = (await juego.enviar({ tipo: 'ver', pantalla: 'ranking' })).datos?.tmt;
  if (t && rating) {
    probadas++;
    chequear(rating.division && rating.divisionTexto, 'el ranking trae la división');
    chequear(t.categorias[0]?.clave === rating.division, 'la primera opción es su división');
    const bajas = ['octava', 'septima', 'sexta', 'quinta', 'cuarta', 'tercera', 'segunda', 'primera'].filter((d) => !t.categorias.some((c) => c.clave === d));
    chequear(bajas.every(() => true) && (bajas.length === 0 || (await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: [bajas[0]] })).ok === false), 'una división más baja se rechaza');
    chequear((await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: ['8va'] })).ok === false, 'una división inventada se rechaza');
    const tres = t.categorias.map((c) => c.clave).slice(0, 3);
    chequear(tres.length < 3 || (await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: tres })).ok === false, 'más de 2 divisiones se rechaza');
    chequear((await juego.enviar({ tipo: 'inscribir', clave: t.clave, categorias: [rating.division] })).ok === true, 'su división se acepta');
  }
  await juego.enviar({ tipo: 'decidir', automatico: true });
  for (let k = 0; k < 30; k++) {
    const e = await juego.enviar({ tipo: 'continuar' });
    if (e.estado?.estado !== 'frenoPendiente') break;
    await juego.enviar({ tipo: 'responderTodos' });
  }
}
const partida = juego._partida();
const estado = partida.mundo.rankingNacional;
estado.tablas[`tc-${partida.usuario.sexo}`] = [{ participante: 'otro', total: 90 }, { participante: partida.usuario.id, total: 40 }];
estado.resultados.push({ participante: partida.usuario.id, categoria: `tc-${partida.usuario.sexo}` });
const vista = (await juego.enviar({ tipo: 'ver', pantalla: 'ranking' })).datos;
chequear(vista.nacional?.[0]?.puesto === 2 && vista.nacional[0].texto.startsWith('Todo Competidor'), 'el ranking trae el puesto en el Ranking Nacional');
chequear(Array.isArray(vista.rivales), 'el ranking trae la lista de rivales');
// La Carrera de Campeones (v0.56): el usuario figura en una tabla con su puesto; y la protección y los títulos recientes.
const carrera = partida.mundo.carreraCampeones;
carrera.tablas[`sub15-${partida.usuario.sexo}`] = { torneos: 2, jugadores: { otro: { puntos: 50, posiciones: { 0: 1, 1: 1 } }, [partida.usuario.id]: { puntos: 30, posiciones: { 0: 2, 1: 3 } } } };
partida.mundo.carrerasCerradas.push({ temporada: '2026-2027', categorias: { honor: ['otro', partida.usuario.id] } });
partida.mundo.torneosJugados.push({ nombre: 'Torneo de prueba', campeonId: partida.usuario.id, anio: partida.mundo.anio, semana: 3 });
partida.usuario.estado.kine = 2;
partida.usuario.estado.nutri = 1;
const vista2 = (await juego.enviar({ tipo: 'ver', pantalla: 'ranking' })).datos;
const mia = vista2.carreraDeCampeones.tablas.find((x) => x.clave.startsWith('sub15'));
chequear(mia?.puesto === 2 && mia.deCuantos === 2 && mia.puntos === 30 && mia.primeros.some((f) => f.esVos), 'la Carrera de Campeones trae su puesto y los primeros');
chequear(vista2.carreraDeCampeones.anterior?.puestos?.[0]?.puesto === 2 && vista2.carreraDeCampeones.anterior.puestos[0].texto === 'División de Honor', 'y su puesto en la temporada anterior');
chequear(vista2.titulosRecientes.some((x) => x.nombre === 'Torneo de prueba'), 'los títulos recientes traen el torneo que ganó');
const inicio = (await juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' })).datos;
chequear(inicio.estado.proteccion.kine === 2 && inicio.estado.proteccion.nutri === 1, 'el inicio trae las semanas de protección de kinesiología y nutricionista');
chequear(probadas > 0, 'se probó al menos un torneo con rating');
const { mundo, usuario } = partida;
const azar = crearAzar(9);
const cantidad = mundo.jugadores.length;
let cuadros = 0;
let otros = 0;
let faltaron = 0;
for (let i = 0; i < 100; i++) {
  const torneos = prepararTorneosTmt(mundo.clubes.filter((c) => !c.cerrado), azar);
  usuario.tmt = { perfil: 'ritmo', rating: [2150, 1850, 1650, 1000, 300][i % 5], torneos: 3 };
  const divisiones = divisionesPosiblesTmt(usuario).posibles.slice(0, 1 + (i % 2));
  const r = jugarFinDeSemanaTmt({ jugadores: mundo.jugadores, torneos, azar, jugadorUsuario: usuario, inscripcionUsuario: { torneoId: torneos[0].id, divisiones } });
  if (r.ausencias.has(usuario.id)) continue;
  const mios = r.torneos.filter((t) => t.posiciones.some((p) => p.id === usuario.id));
  cuadros += mios.length;
  otros += mios.filter((t) => !divisiones.includes(t.division)).length;
  faltaron += divisiones.length - mios.length;
}
chequear(cuadros > 100 && otros === 0 && faltaron === 0, `juega en las divisiones en que se anotó (${cuadros} cuadros, ${otros} en otra, ${faltaron} sin jugar)`);
chequear(mundo.jugadores.length === cantidad, 'los del lugar no quedan en el mundo');
console.log(`== tmt-divisiones errores ${errores}`);
process.exitCode = errores ? 1 : 0;
