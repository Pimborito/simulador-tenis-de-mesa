// Revisión del historial de partidos del usuario (v0.64.2; dobles y mixto desde la v0.66.0): cada fila de `carrera.torneos` guarda sus partidos (ronda, rival, sets, si ganó y cómo terminó).
// Mira: (1) cómo se arma un partido guardado (de qué lado estaba, W.O., abandono), (2) la cobertura en el motor: Nacional, WTT y continentales (individual y
// series por equipos) traen sus partidos, y los dobles y el mixto también (con su compañero y sus dos rivales), suman exactamente `ganados` y `perdidos` y no se filtran al mundo que se guarda, (3) la poda a los 10 años,
// (4) la API: `torneosJugados` con `partidos`, el filtro por rival y el nombre del rival, (5) el guardado y el tamaño.
// Uso: node pruebas/revisiones/historial-partidos.js
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { avanzarSemanaMundo, SEMANAS_POR_ANIO } from '../../engine/mundo.js';
import { torneosDeLaSemana, partidoDelUsuario, podarPartidosViejos } from '../../engine/carrera/legado.js';
import { HISTORIAL_DE_PARTIDOS } from '../../data/carrera.js';
import { crearJuego } from '../../api/juego.js';
import { crearGuardado } from '../../guardado/guardado.js';
import { crearAlmacenEnMemoria } from '../../guardado/almacen.js';
import { argumento, mundoConUsuario, contadorDePartidos, semanaDelUsuario } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);

console.log('1. Un partido guardado');
const delA = { ronda: 'Final', aId: 'yo', bId: 'rival', ganadorId: 'yo', sets: [[11, 7], [9, 11], [11, 5]], wo: null, abandono: null };
const g1 = partidoDelUsuario(delA, 'yo');
verificar(g1.rivalId === 'rival' && g1.gano === true && JSON.stringify(g1.sets) === '[[11,7],[9,11],[11,5]]' && g1.wo === undefined && g1.abandono === undefined, 'jugando de A: el rival es B, los sets quedan como estaban y no hay campos de más');
const g2 = partidoDelUsuario({ ...delA, aId: 'rival', bId: 'yo', sets: [[7, 11], [11, 9], [5, 11]] }, 'yo');
verificar(g2.rivalId === 'rival' && JSON.stringify(g2.sets) === JSON.stringify(g1.sets) && g2.gano === true, 'jugando de B: los sets se dan vuelta y quedan con el puntaje del usuario primero');
const g3 = partidoDelUsuario({ ...delA, ganadorId: 'rival', wo: { motivo: 'lesion', certificado: true } }, 'yo');
verificar(g3.gano === false && g3.wo === 'lesion', 'un W.O. guarda el motivo');
verificar(partidoDelUsuario({ ...delA, abandono: { lado: 0, jugadorId: 'yo' } }, 'yo').abandono === 'yo' && partidoDelUsuario({ ...delA, abandono: { lado: 1, jugadorId: 'rival' } }, 'yo').abandono === 'rival', 'un abandono dice si fue del usuario o del rival');
const pareja = { ronda: 'Semifinal', modalidad: 'mixto', aIds: ['yo', 'companera'], bIds: ['r1', 'r2'], ganador: 0, sets: [[11, 7], [9, 11], [11, 5]], wo: null, abandono: null };
const p1 = partidoDelUsuario(pareja, 'yo');
verificar(p1.modalidad === 'mixto' && p1.companeroId === 'companera' && JSON.stringify(p1.rivalIds) === '["r1","r2"]' && p1.gano === true && p1.rivalId === undefined, 'un partido de pareja guarda modalidad, compañero y los dos rivales');
const p2 = partidoDelUsuario({ ...pareja, ganador: 1, aIds: ['r1', 'r2'], bIds: ['companera', 'yo'], sets: [[7, 11], [11, 9], [5, 11]] }, 'yo');
verificar(p2.companeroId === 'companera' && JSON.stringify(p2.rivalIds) === '["r1","r2"]' && JSON.stringify(p2.sets) === JSON.stringify(p1.sets) && p2.gano === true, 'jugando del lado B de la pareja: los sets se dan vuelta, el compañero es el otro de su lado y gana si ganó el lado B');
const p3 = partidoDelUsuario({ ...pareja, ganador: 1, wo: { motivo: 'lesion', certificado: true }, abandono: { lado: 1, jugadorId: 'r1' } }, 'yo');
verificar(p3.gano === false && p3.wo === 'lesion' && p3.abandono === 'rival', 'en un partido de pareja el W.O. guarda el motivo y el abandono dice de quién fue (aquí, de un rival)');

console.log('\n2. Cobertura en el motor');
function jugarAnios({ edad, nivel, anios, torneos = null, europa = false, semilla: laSemilla = semilla }) {
  const { azar, mundo, usuario } = mundoConUsuario({ semilla: laSemilla, edad, nivel, techo: europa ? 93 : nivel + 4 });
  const contador = contadorDePartidos(usuario);
  const filas = [];
  let acepta = null;
  for (let s = 0; s < SEMANAS_POR_ANIO * anios; s++) {
    const anio = mundo.anio, semana = mundo.semana;
    semanaDelUsuario(mundo, usuario, azar);
    const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, inscripcionesUsuario: { ...(torneos ? { internacional: { torneos } } : {}), ...(europa ? { europa: { mercado: acepta ? { acepta } : null } } : {}) }, jugarPartidoDe: contador.jugarPartidoDe });
    acepta = null;
    if (europa && !usuario.residencia) acepta = r.europa.mercado.ofertasUsuario[0]?.id ?? null;
    filas.push(...torneosDeLaSemana(r, usuario.id, { anio, semana }));
  }
  return { filas, mundo, usuario };
}
const resumirTipos = (filas) => {
  const por = {};
  for (const f of filas) { const t = (por[f.tipo] ??= { filas: 0, partidos: 0, desajustes: 0 }); t.filas += 1; t.partidos += f.partidos?.length ?? 0; if (f.partidos && f.partidos.length !== f.ganados + f.perdidos) t.desajustes += 1; }
  return por;
}
const conSeleccion = jugarAnios({ edad: 22, nivel: 102, anios: 2 });
// Que lo llamen de Europa depende de la semilla: se usa la primera con la que juega allá (así un cambio del partido no deja la revisión sin series).
let enEuropa;
for (let semilla = 1; semilla <= 8 && !enEuropa?.filas.some((f) => f.tipo === 'ligaEuropa'); semilla++) enEuropa = jugarAnios({ edad: 23, nivel: 88, anios: 3, europa: true, semilla });
const enWtt = jugarAnios({ edad: 17, nivel: 92, anios: 1, torneos: ['youthContender-10', 'youthContender-23', 'youthStarContender-24', 'contender-28'] });
const tipos = resumirTipos([...conSeleccion.filas, ...enWtt.filas, ...enEuropa.filas]);
console.log(`   (${Object.entries(tipos).map(([t, x]) => `${t}: ${x.filas} filas, ${x.partidos} partidos`).join(' · ')})`);
verificar(tipos.nacional?.partidos > 0, 'el Campeonato Argentino trae los partidos del usuario (antes sus contadores quedaban en 0)');
verificar(tipos.wtt?.partidos > 0, 'los WTT traen los partidos del usuario');
verificar(tipos.selectivo?.partidos > 0, 'los selectivos de la Selección traen los partidos del usuario');
verificar(tipos.ligaEuropa?.partidos > 0, 'las series de las ligas de Europa traen los partidos del usuario (singles y dobles)');
const series = enEuropa.filas.filter((f) => f.tipo === 'ligaEuropa');
verificar(series.length > 0 && series.every((f) => typeof f.serie?.ganada === 'boolean' && f.serie.equipo && f.serie.rival && f.serie.equipo !== f.serie.rival && f.nivel === null), 'cada serie de Europa dice si la ganó y contra qué equipo, y no tiene `nivel`');
verificar(series.every((f) => f.partidos.length > 0 && f.partidos.length === f.ganados + f.perdidos && f.partidos.every((x) => x.gano === (x.sets.filter(([a, b]) => a > b).length > x.sets.filter(([a, b]) => a < b).length || false) || x.wo)), 'y sus partidos suman los contadores y los que ganó son los de más sets');
const delSelectivo = [...conSeleccion.filas, ...enEuropa.filas, ...enWtt.filas].filter((f) => f.tipo === 'selectivo');
verificar(delSelectivo.every((f) => f.nombre.startsWith('Selectivo') && (f.nivel === null || f.nivel >= 1)), 'cada fila de selectivo lleva el nombre de la categoría y la rama');
const deParejas = [...conSeleccion.filas, ...enWtt.filas].flatMap((f) => (f.partidos ?? []).filter((x) => x.rivalIds).map((x) => ({ ...x, tipo: f.tipo })));
console.log(`   (partidos de pareja: ${deParejas.length}; ${['dobles', 'mixto'].map((m) => `${m} ${deParejas.filter((x) => x.modalidad === m).length}`).join(', ')}; en ${[...new Set(deParejas.map((x) => x.tipo))].join(', ') || 'ninguno'})`);
verificar(deParejas.length > 0, 'los dobles y el mixto del usuario también quedan guardados');
verificar(deParejas.every((x) => x.rivalIds.length === 2 && x.companeroId && !x.rivalIds.includes(x.companeroId) && x.sets.length > 0 && ['dobles', 'mixto'].includes(x.modalidad)), 'cada partido de pareja tiene compañero, dos rivales, sets y su modalidad');
verificar(tipos.continental?.partidos > 0, 'los continentales traen los partidos del usuario (individuales y de las series por equipos)');
verificar(Object.values(tipos).every((t) => t.desajustes === 0), 'en todas las filas con partidos, los partidos suman exactamente ganados y perdidos');
const todas = [...conSeleccion.filas, ...enWtt.filas, ...enEuropa.filas].filter((f) => f.partidos);
const ids = [conSeleccion.usuario.id, enWtt.usuario.id, enEuropa.usuario.id];
verificar(todas.every((f) => f.partidos.every((x) => !ids.includes(x.rivalId) && x.sets.length > 0 && x.gano === (x.sets.filter(([a, b]) => a > b).length > x.sets.filter(([a, b]) => a < b).length))), 'cada partido tiene su rival (no el usuario), sets, y el que ganó es quien ganó más sets');
verificar([conSeleccion, enWtt, enEuropa].every((x) => !JSON.stringify(x.mundo).includes('partidosDelUsuario')), 'los partidos del usuario no se meten en el mundo que se guarda (WTT, continentales, Nacional, selectivos ni Europa)');
const seriesDeClub = [...conSeleccion.filas, ...enWtt.filas, ...enEuropa.filas].filter((f) => f.tipo === 'ligaSerie' || f.tipo === 'copaSerie');
verificar(tipos.ligaSerie?.partidos > 0 && tipos.copaSerie?.partidos > 0, 'las series de la Liga y de la Copa traen los partidos del usuario');
verificar(seriesDeClub.every((f) => typeof f.serie?.ganada === 'boolean' && f.serie.equipo && f.serie.rival && f.serie.equipo !== f.serie.rival && f.nivel === null && f.partidos.length === f.ganados + f.perdidos), 'cada serie de la Liga y la Copa dice si la ganó y contra qué equipo, y sus partidos suman los contadores');
const sinDetalle = [...conSeleccion.filas, ...enWtt.filas].filter((f) => ['liga', 'copa'].includes(f.tipo));
verificar(sinDetalle.every((f) => f.partidos === undefined), 'el podio de la Liga y la Copa queda sin detalle (el detalle va en sus series)');

console.log('\n3. La poda');
const filasViejas = [{ anio: 2027, ganados: 2, perdidos: 1, partidos: [{}, {}, {}] }, { anio: 2037, ganados: 1, perdidos: 0, partidos: [{}] }, { anio: 2038, ganados: 0, perdidos: 1, partidos: [{}] }];
podarPartidosViejos({ torneos: filasViejas }, 2037 + HISTORIAL_DE_PARTIDOS.aniosConDetalle);
verificar(filasViejas[0].partidos === undefined && filasViejas[1].partidos === undefined && filasViejas[2].partidos?.length === 1, `pasados ${HISTORIAL_DE_PARTIDOS.aniosConDetalle} años se descarta el detalle y los más nuevos lo conservan`);
verificar(filasViejas[0].ganados === 2 && filasViejas[0].perdidos === 1, 'la fila vieja conserva sus contadores');

console.log('\n4. La API');
const guardado = crearGuardado({ almacen: crearAlmacenEnMemoria() });
const juego = crearJuego({ guardado, autoguardar: false });
juego.enviar({ tipo: 'ajustes', partidosEnVivo: 'ninguno' });
juego.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deAdolescente', familia: 'media' });
for (let i = 0; i < SEMANAS_POR_ANIO * 3; i++) {
  juego.enviar({ tipo: 'decidir', automatico: true });
  let x = juego.enviar({ tipo: 'continuar' });
  while (x.ok && x.estado.estado === 'frenoPendiente') x = juego.enviar({ tipo: 'responder', freno: x.estado.freno.id, clave: 'porDefecto' });
  if (!x.ok) break;
}
const lista = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 200 }).datos;
const filasApi = lista.torneos.filter((t) => t.partidos);
verificar(filasApi.length > 0 && filasApi.every((t) => t.partidos.length === t.ganados + t.perdidos), `la lista trae los partidos de cada torneo y suman los contadores (${filasApi.length} torneos)`);
const unPartido = filasApi.flatMap((t) => t.partidos).find((x) => x.modalidad === 'individual');
verificar(unPartido && unPartido.rival.id && typeof unPartido.marcador === 'string' && unPartido.setsGanados + unPartido.setsPerdidos === unPartido.sets.length, 'cada partido trae rival, marcador y los sets ganados y perdidos');
const rival = unPartido?.rival;
const conRival = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 200, rivalId: rival?.id }).datos;
verificar(conRival.torneos.length > 0 && conRival.torneos.every((t) => t.partidos.length > 0 && t.partidos.every((x) => x.rival?.id === rival.id || x.rivales?.some((r) => r.id === rival.id))), 'con `rivalId` quedan solo los torneos donde jugó contra ese rival y solo esos partidos');
const deParejaApi = filasApi.flatMap((t) => t.partidos).filter((x) => x.modalidad !== 'individual');
verificar(deParejaApi.every((x) => x.rival === null && x.companero?.id && x.rivales.length === 2 && x.setsGanados + x.setsPerdidos === x.sets.length), `los partidos de dobles y mixto traen compañero y los dos rivales, y no \`rival\` (${deParejaApi.length} en la API)`);
const unRivalDePareja = deParejaApi[0]?.rivales[0];
if (unRivalDePareja) {
  const conEseRival = juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 200, rivalId: unRivalDePareja.id }).datos;
  verificar(conEseRival.torneos.length > 0 && conEseRival.torneos.every((t) => t.partidos.every((x) => x.rival?.id === unRivalDePareja.id || x.rivales?.some((r) => r.id === unRivalDePareja.id))), 'con `rivalId` también aparecen los partidos de pareja contra ese rival');
}
verificar(rival?.nombre && conRival.filtro.rivalId === rival.id && conRival.resumen.jugados <= lista.resumen.jugados, 'el nombre del rival sale de los cruces y el filtro queda dicho');
verificar(juego.enviar({ tipo: 'ver', pantalla: 'torneosJugados', rivalId: 'nadie' }).datos.torneos.length === 0, 'con un rival que nunca jugó la lista queda vacía');

console.log('\n5. Guardado y tamaño');
const guardo = await juego.enviar({ tipo: 'guardar', ranura: 'manual1' });
const otro = crearJuego({ guardado, autoguardar: false });
const cargo = await otro.enviar({ tipo: 'cargar', ranura: 'manual1' });
const despues = otro.enviar({ tipo: 'ver', pantalla: 'torneosJugados', porPagina: 200 }).datos;
verificar(guardo.ok && cargo.ok && JSON.stringify(despues.torneos) === JSON.stringify(lista.torneos), 'se guarda la partida y, al cargarla, el historial de partidos vuelve exactamente igual');
const todasLasFilas = [...conSeleccion.filas, ...enWtt.filas].filter((f) => f.partidos?.length);
const total = todasLasFilas.reduce((s, f) => s + f.partidos.length, 0);
const bytes = JSON.stringify(todasLasFilas.flatMap((f) => f.partidos)).length;
console.log(`   (${total} partidos, ${(bytes / total).toFixed(0)} bytes cada uno: unos ${Math.round((bytes / total) * 3000 / 1024)} KB por 3.000 partidos)`);
verificar(bytes / total < 130, 'cada partido pesa menos de 130 bytes');

console.log(`\nerrores ${errores}`);
