// Historial y legado de la carrera del usuario (v0.25): lo que gana semana a semana (títulos y podios), una foto por
// año (club, nivel, división, rankings, títulos, partidos y lesiones) y el resumen del legado al cerrar la vida
// (Diseño > Cierre de la vida: títulos propios, alumnos formados y ranking máximo alcanzado).

import { loQueHace } from './estudioYTrabajo.js';
import { LLAVES_GRAN_SLAM } from '../../data/grandSlam.js';
import { llaveDelJugador } from '../grandSlam.js';
import { nivelGeneral } from '../jugador.js';
import { DIVISIONES } from '../../data/ranking.js';
import { puestoMundial } from '../internacional/rankingMundial.js';
import { puestoEnElRanking } from '../nacional/rankingNacional.js';
import { reputacionEn } from '../reputacion.js';
import { rivalesFijos } from './rivales.js';
import { LEGADO } from '../../data/retiro.js';
import { HISTORIAL_DE_PARTIDOS } from '../../data/carrera.js';
import { DIFICULTAD, METAS } from '../../data/metas.js';
import { resumenDeSeleccion } from '../entrenador/seleccionTecnica.js';
import { escuelitasDeSuVida } from '../entrenador/escuelita.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { resumenDeRedes } from '../redes/redes.js';
import { partidosDeLaSerie } from '../nacional/sistemaFatm.js';

const METAS_POR_ID = new Map(METAS.map((m) => [m.id, m]));

/** Las claves de los títulos de las seis llaves del Grand Slam (la primera, `grandSlam`, es la de la Elite A). */
const TITULOS_DEL_GRAND_SLAM = Object.values(LLAVES_GRAN_SLAM).map((l) => l.titulo);

/** La parte de la partida que lleva la carrera. */
export function crearCarrera({ arranque, anio, edad, clubId }) {
  return {
    arranque,
    inicio: { anio, edad, clubId },
    anios: [], // una foto por año (ver registrarAnio)
    titulos: { superSeries: 0, ...Object.fromEntries(TITULOS_DEL_GRAND_SLAM.map((clave) => [clave, 0])), tmt: 0, interescuelas: 0, ligaEquipos: 0, copaClubes: 0 },
    podios: 0,
    torneos: [], // los torneos que jugó, uno por cuadro (ver torneosDeLaSemana)
    mejores: { puestoFetemba: null, division: null, puestoNacional: null, puestoMundial: null, nivel: 0 },
    cierre: null, // { motivo, anio, edad, clubId } al terminar la etapa de jugador
  };
}

/**
 * Títulos y podios de un jugador en lo que devolvió la semana del mundo (los alumnos del entrenador usan lo mismo).
 * @returns {{ titulos: Array<string>, podio: boolean }} los títulos de la semana (claves de carrera.titulos)
 */
export function resultadosDeLaSemana(semanaDelMundo, id) {
  const r = semanaDelMundo;
  const titulos = [];
  let podio = false;
  const enCuadro = (posiciones) => {
    const p = posiciones?.find((x) => x.id === id && !x.wo);
    if (p && p.nivel <= 3) podio = true;
    return p;
  };
  for (const t of r.torneos ?? []) {
    if (!t.instancia) { if (enCuadro(t.posiciones)?.nivel === 1) titulos.push('superSeries'); continue; }
    const suya = llaveDelJugador(t, id);
    if (!suya || suya.wo) continue;
    if (suya.nivel <= 3) podio = true;
    if (suya.nivel === 1) titulos.push(LLAVES_GRAN_SLAM[suya.llave].titulo);
  }
  for (const t of r.tmt?.torneos ?? []) if (enCuadro(t.posiciones)?.nivel === 1) titulos.push('tmt');
  for (const t of r.interescuelas ?? []) if (enCuadro(t.posiciones)?.nivel === 1) titulos.push('interescuelas');
  for (const c of r.liga?.campeones ?? []) if (c.podio?.[0]?.includes(id)) titulos.push('ligaEquipos');
  for (const c of r.copa?.campeones ?? []) if (c.podio?.[0]?.includes(id)) titulos.push('copaClubes');
  for (const evento of [...(r.nacional ? [r.nacional] : []), ...(r.torneosAbiertos ?? [])]) {
    for (const c of evento.competencias ?? []) {
      if (c.posiciones?.some((p) => (p.ids ?? [p.id]).includes(id) && p.llave === 'A' && p.nivel <= 3)) podio = true;
    }
  }
  return { titulos, podio: podio || titulos.length > 0 };
}

/**
 * Títulos y podios del usuario en lo que devolvió la semana del mundo: los suma a la carrera.
 * @returns {{ titulos: Array<string>, podio: boolean }} los títulos de la semana (claves de carrera.titulos)
 */
export function registrarSemana(carrera, usuario, semanaDelMundo) {
  const { titulos, podio } = resultadosDeLaSemana(semanaDelMundo, usuario.id);
  for (const clave of titulos) carrera.titulos[clave] = (carrera.titulos[clave] ?? 0) + 1;
  if (podio) carrera.podios += 1;
  return { titulos, podio };
}

// Cómo se llama cada etapa de la Liga de Equipos y de la Copa de Clubes en el nombre de la fila de cada serie (`ligaSerie` y `copaSerie`).
const ETAPAS_DE_SERIE = { clasificacion: 'clasificación', campeonato: 'campeonato', playoff: 'play-off', etapa1: 'etapa 1', etapa2: 'etapa 2', reclasificacion: 'reclasificación' };

// Cómo se llama cada fase de las ligas de Europa en el nombre de su fila (`ligaEuropa`).
const FASES_DE_LIGA_EUROPA = { regular: 'fase regular', semifinal: 'semifinal', final: 'final' };

/**
 * Los cuadros en los que figuró el usuario en lo que devolvió la semana del mundo, uno por torneo y categoría (v0.57).
 * Cada fila: { anio, semana, tipo, nombre, categoria, nivel, wo, ganados, perdidos } con nivel 1 = campeón, 2 = final, 3 = semifinal,
 * 4 = cuartos... (null si no se sabe hasta dónde llegó) y los partidos que tiene el cuadro de él (solo los que el motor juega partido por partido).
 * En el Grand Slam hay una fila por instancia que jugó; trae su `llave` (clave de LLAVES_GRAN_SLAM, con el
 * `nivel` contado dentro de ella; v0.95.0) o, si no llegó, `zona`: 'subio' (ganó la zona y pasó a la que sigue) o 'afuera' (v0.94.1).
 * Tipos: superSerie, grandSlam, tmt, interescuelas, abierto, nacional, wtt, continental, selectivo, ligaEuropa, ligaSerie, copaSerie, liga y copa (de estas dos, solo el podio).
 * Desde la v0.64.2 cada fila trae también `partidos`, uno por partido, con `partidoDelUsuario` (ronda, rival, sets desde su lado, si ganó
 * y cómo terminó). Cubre lo mismo que los contadores más los WTT y los continentales (los singles y los de las series por equipos) y, desde la
 * v0.66.0, los dobles y el mixto (en el Nacional, los abiertos y los continentales, y los dobles de las series por equipos) y, desde la v0.66.1,
 * los selectivos de la Selección (una fila por categoría y rama) y las series de las ligas de Europa (una fila por serie, con su `serie`) y, desde la
 * v0.66.2, cada serie de la Liga de Equipos y de la Copa de Clubes (`ligaSerie` y `copaSerie`, igual que las de Europa; el podio sigue en `liga` y `copa`);
 * no cubre el mixto de los WTT juveniles.
 * En las competencias por equipos del Campeonato Argentino y de los continentales la fila trae además su `equipo` (v0.150.0; ver `equipoDeUnJugador`): con quiénes estuvo y
 * todas las series, también las que no jugó. En las filas de una serie, `serie.partidos` es el resultado, el suyo primero.
 */
export function torneosDeLaSemana(semanaDelMundo, id, { anio, semana }) {
  const r = semanaDelMundo;
  const filas = [];
  const fila = (tipo, nombre, categoria, nivel, extra = {}) => filas.push({ anio, semana, tipo, nombre, categoria: categoria ?? null, nivel: nivel ?? null, wo: false, ganados: 0, perdidos: 0, ...extra });
  const suyos = (p) => (p.ids ?? [p.id]).includes(id);
  const conPartidos = (partidos) => {
    const mios = (partidos ?? []).filter((x) => x.aIds ? x.aIds.includes(id) || x.bIds.includes(id) : x.aId === id || x.bId === id);
    const guardados = mios.map((x) => partidoDelUsuario(x, id));
    return { ganados: guardados.filter((x) => x.gano).length, perdidos: guardados.filter((x) => !x.gano).length, partidos: guardados };
  };
  const conSuEquipo = (delUsuario) => (delUsuario?.equipo ? { equipo: delUsuario.equipo } : {});
  const cuadro = (tipo, t, categoria) => {
    const p = t.posiciones?.find(suyos);
    if (p) fila(tipo, t.nombre, categoria, p.wo ? null : p.nivel, { wo: Boolean(p.wo), ...conPartidos(t.partidos) });
  };
  const delGrandSlam = (r.torneos ?? []).filter((t) => t.instancia);
  for (const t of r.torneos ?? []) if (!t.instancia) cuadro('superSerie', t, t.claveCarrera);
  for (const t of delGrandSlam) {
    const suya = llaveDelJugador(t, id);
    if (suya) { fila('grandSlam', t.nombre, null, suya.wo ? null : suya.nivel, { llave: suya.llave, wo: suya.wo, ...conPartidos(t.partidos) }); continue; }
    // Las posiciones de una instancia son las de su llave: el que gana la zona juega la que sigue y el que queda afuera en la zona no llega.
    const jugo = (otra) => otra.partidos.some((x) => x.aId === id || x.bId === id);
    if (!jugo(t)) continue;
    const falto = t.partidos.every((x) => (x.aId !== id && x.bId !== id) || (x.wo && x.ganadorId !== id));
    const sube = delGrandSlam.slice(delGrandSlam.indexOf(t) + 1).some(jugo);
    fila('grandSlam', t.nombre, null, null, { wo: falto, ...(falto ? {} : { zona: sube ? 'subio' : 'afuera' }), ...conPartidos(t.partidos) });
  }
  for (const t of r.tmt?.torneos ?? []) cuadro('tmt', t, t.division ?? t.categoria);
  for (const t of r.interescuelas ?? []) cuadro('interescuelas', t, t.categoria);
  for (const [tipo, evento] of [...(r.nacional ? [['nacional', r.nacional]] : []), ...(r.torneosAbiertos ?? []).map((e) => ['abierto', e])]) {
    for (const c of evento.competencias ?? []) {
      const p = c.posiciones?.find(suyos);
      const delUsuario = evento.partidosDelUsuario?.find((x) => x.clave === c.clave && x.modalidad === c.modalidad);
      if (p) fila(tipo, evento.nombre ?? 'Campeonato Argentino', c.nombre ?? c.categoria, p.wo ? null : p.nivel, { modalidad: c.modalidad, wo: Boolean(p.wo), llave: p.llave ?? null, ...conPartidos(delUsuario?.partidos ?? c.partidos), ...conSuEquipo(delUsuario) });
    }
  }
  for (const w of r.internacional ?? []) {
    const a = w.argentinos?.find(suyos);
    if (a) fila('wtt', w.nombre, w.lista, a.ronda ?? a.nivel ?? null, { modalidad: w.prueba ?? 'individual', ...conPartidos(w.partidosDelUsuario) });
  }
  for (const torneo of r.continentales ?? []) {
    for (const c of torneo.competencias ?? []) {
      const a = c.argentinos?.find(suyos);
      const delUsuario = torneo.partidosDelUsuario?.find((x) => x.nombre === c.nombre);
      if (a) fila('continental', torneo.nombre, c.nombre ?? c.categoria, a.nivel ?? null, { modalidad: c.prueba, llave: a.llave ?? null, ...conPartidos(delUsuario?.partidos), ...conSuEquipo(delUsuario) });
    }
  }
  for (const s of r.selectivos ?? []) {
    if (!s.jugaron?.includes(id) && !s.partidosDelUsuario?.some((x) => x.aId === id || x.bId === id)) continue; // los partidos solo vienen del usuario; `jugaron` sirve para cualquiera
    const mejor = Math.min(...s.selectivos.flatMap((x) => x.resultados.filter((y) => y.id === id).map((y) => y.nivel)));
    fila('selectivo', s.nombre, s.categoria ? `${s.categoria}-${s.sexo}` : null, Number.isFinite(mejor) ? mejor : null, {
      clasifico: s.titulares.includes(id) ? 'titular' : s.suplentes.includes(id) ? 'suplente' : 'afuera', ...conPartidos(s.partidosDelUsuario),
    });
  }
  for (const liga of r.europa?.ligas ?? []) {
    for (const s of liga.series ?? []) {
      if (!s.argentinos?.includes(id)) continue;
      const { singles, parejas } = partidosDeLaSerie(s.detalle, FASES_DE_LIGA_EUROPA[liga.fase] ?? liga.fase);
      const propio = s.detalle.find((d) => d.ids.flat().includes(id));
      const ladoPropio = propio.ids.findIndex((ids) => ids.includes(id));
      fila('ligaEuropa', `${liga.nombre}, ${FASES_DE_LIGA_EUROPA[liga.fase] ?? liga.fase}`, null, null, {
        serie: { ganada: s.ganador === ladoPropio, equipo: s.nombres[ladoPropio], rival: s.nombres[1 - ladoPropio], partidos: [s.partidos[ladoPropio], s.partidos[1 - ladoPropio]] },
        ...conPartidos([...singles, ...parejas]),
      });
    }
  }
  for (const [tipo, parte, titulo] of [['ligaSerie', r.liga, 'Liga de equipos'], ['copaSerie', r.copa, 'Copa de clubes']]) {
    for (const s of parte?.series ?? []) {
      const propio = s.detalle.find((d) => d.ids.flat().includes(id));
      if (!propio) continue;
      const ladoPropio = propio.ids.findIndex((ids) => ids.includes(id));
      const etapa = ETAPAS_DE_SERIE[s.etapa] ?? s.etapa;
      const { singles, parejas } = partidosDeLaSerie(s.detalle, etapa);
      fila(tipo, `${titulo}, ${etapa}`, s.categoria ?? null, null, {
        serie: { ganada: s.ganador === ladoPropio, equipo: s.nombres[ladoPropio], rival: s.nombres[1 - ladoPropio], partidos: [s.partidos[ladoPropio], s.partidos[1 - ladoPropio]] },
        ...conPartidos([...singles, ...parejas]),
      });
    }
  }
  for (const [tipo, parte] of [['liga', r.liga], ['copa', r.copa]]) {
    for (const c of parte?.campeones ?? []) {
      const lugar = (c.podio ?? []).findIndex((ids) => ids?.includes(id));
      if (lugar >= 0) fila(tipo, tipo === 'liga' ? 'Liga de equipos' : 'Copa de clubes', c.categoria ?? null, lugar + 1);
    }
  }
  return filas;
}

/**
 * Un partido del usuario tal como queda guardado en su fila de torneo: { ronda, rivalId, sets (el primero es el suyo), gano } y, solo si
 * pasó, `wo` (el motivo), `abandono` ('yo' o 'rival') y `plan` (con qué plan táctico lo jugó, v0.90.0). El nombre del rival no se guarda acá: ver `anotarNombres`.
 * Uno de dobles o de mixto (v0.66.0) trae en cambio `modalidad`, `companeroId` y `rivalIds` (los dos rivales) en vez de `rivalId`.
 * @param {{ ronda, aId, bId, ganadorId, sets, wo?, abandono? } | { ronda, modalidad, aIds, bIds, ganador, sets, wo?, abandono? }} partido uno de
 *   los de `crearFuncionJugar` (singles) o de `partidoDeParejas` de engine/nacional/sistemaFatm.js
 */
export function partidoDelUsuario(partido, id) {
  if (partido.aIds) {
    const lado = partido.aIds.includes(id) ? 0 : 1;
    const [propios, rivales] = lado === 0 ? [partido.aIds, partido.bIds] : [partido.bIds, partido.aIds];
    const guardado = {
      ronda: partido.ronda, modalidad: partido.modalidad, companeroId: propios.find((x) => x !== id), rivalIds: [...rivales],
      sets: lado === 0 ? partido.sets.map(([a, b]) => [a, b]) : partido.sets.map(([a, b]) => [b, a]), gano: partido.ganador === lado,
    };
    if (partido.wo) guardado.wo = partido.wo.motivo;
    if (partido.abandono) guardado.abandono = [...propios].includes(partido.abandono.jugadorId) ? 'yo' : 'rival';
    if (partido.planDelUsuario) guardado.plan = partido.planDelUsuario;
    return guardado;
  }
  const soyA = partido.aId === id;
  const guardado = { ronda: partido.ronda, rivalId: soyA ? partido.bId : partido.aId, sets: soyA ? partido.sets.map(([a, b]) => [a, b]) : partido.sets.map(([a, b]) => [b, a]), gano: partido.ganadorId === id };
  if (partido.wo) guardado.wo = partido.wo.motivo;
  if (partido.abandono) guardado.abandono = partido.abandono.jugadorId === id ? 'yo' : 'rival';
  if (partido.planDelUsuario) guardado.plan = partido.planDelUsuario;
  return guardado;
}

/**
 * Deja en cada fila los nombres de los que jugaron con él o contra él y no están en `usuario.cruces`, que solo tiene a sus rivales de singles (v0.94.0): los
 * compañeros, los rivales de dobles y quien le dio un W.O. Se guardan porque años después alguno puede no estar más en el mundo.
 * @param {Array} filas de torneosDeLaSemana
 * @param {function(): Array} jugadores todos los que existen; se pide solo si falta algún nombre
 */
export function anotarNombres(filas, usuario, jugadores) {
  const faltan = filas.map((f) => [...(f.partidos ?? []).flatMap((x) => (x.rivalIds ? [x.companeroId, ...x.rivalIds] : [x.rivalId])), ...(f.equipo?.companeros ?? [])].filter((id) => id && !usuario.cruces?.[id]));
  if (!faltan.some((ids) => ids.length)) return filas;
  const nombres = new Map(jugadores().map((j) => [j.id, j.nombre]));
  filas.forEach((f, i) => {
    const suyos = faltan[i].filter((id) => nombres.has(id));
    if (suyos.length) f.nombres = Object.fromEntries(suyos.map((id) => [id, nombres.get(id)]));
  });
  return filas;
}

/** Descarta el detalle de los partidos de los torneos de hace más de `aniosConDetalle` años (queda la fila con sus contadores). */
export function podarPartidosViejos(carrera, anio) {
  const limite = anio - HISTORIAL_DE_PARTIDOS.aniosConDetalle;
  for (const f of carrera.torneos) if (f.anio <= limite && f.partidos) { delete f.partidos; delete f.equipo; delete f.nombres; }
}

/** Lo que el historial del jugador cuenta desde siempre (para sacar lo de cada año por diferencia). */
function contadores(usuario) {
  const h = usuario.historial;
  const m = h.medallasInternacionales ?? {};
  return {
    partidos: h.partidosJugados, ganados: h.partidosGanados, lesiones: h.lesiones,
    titulosNacionales: h.titulosNacionales, titulosAbiertos: Object.values(h.titulosAbiertos ?? {}).reduce((s, n) => s + n, 0),
    medallas: (m.oro ?? 0) + (m.plata ?? 0) + (m.bronce ?? 0), titulosEuropa: h.titulosEuropa ?? 0,
  };
}

/** Rankings de hoy del usuario: FeTeMBA, Ranking Nacional (Todo Competidor de su rama) y mundial de mayores. */
export function rankingsDeHoy(mundo, usuario) {
  const f = usuario.federacion;
  return {
    puestoFetemba: f.inactivo ? null : f.posicion,
    division: f.division,
    puestoNacional: puestoEnElRanking(mundo.rankingNacional, `tc-${usuario.sexo}`, usuario.id)?.puesto ?? null,
    puestoMundial: puestoMundial(mundo.internacional.ranking, 'mayores', usuario.id),
  };
}

/** Foto del año que terminó (se llama con el año ya cerrado) y los mejores de la carrera. */
export function registrarAnio(carrera, mundo, usuario, anio) {
  podarPartidosViejos(carrera, anio);
  const ahora = contadores(usuario);
  const antes = carrera.ultimosContadores ?? Object.fromEntries(Object.keys(ahora).map((k) => [k, 0]));
  const delAnio = Object.fromEntries(Object.keys(ahora).map((k) => [k, ahora[k] - (antes[k] ?? 0)]));
  const titulosAntes = carrera.ultimosTitulos ?? {};
  const rankings = rankingsDeHoy(mundo, usuario);
  const nivel = Math.round(nivelGeneral(usuario) * 10) / 10;
  // Del club se guardan el nombre y la identidad: los cerrados se borran a los años.
  const suClub = (id) => { const c = mundo.clubes.find((x) => x.id === id); return { club: c?.nombre ?? null, ...(c?.identidad ? { identidad: c.identidad } : {}) }; };
  carrera.anios.push({
    anio, edad: usuario.edad, clubId: usuario.clubId, ...suClub(usuario.clubId), nivel, ...rankings, ...delAnio,
    titulos: Object.fromEntries(Object.entries(carrera.titulos).map(([k, n]) => [k, n - (titulosAntes[k] ?? 0)])),
    relacionProfe: Math.round(usuario.relacionProfe ?? 0), ocupacion: loQueHace(usuario).join('+'),
    residencia: usuario.residencia ? usuario.residencia.liga : null,
  });
  for (const a of carrera.anios) if (!a.club) Object.assign(a, suClub(a.clubId)); // los de partidas anteriores a la v0.101.0, mientras el club exista
  carrera.ultimosContadores = ahora;
  carrera.ultimosTitulos = { ...carrera.titulos };
  actualizarMejores(carrera, { ...rankings, nivel });
}

/** Un club por el que pasó, aunque ya no exista: `{ id, nombre, identidad }` (la identidad es null en los del catálogo). */
export function clubDeSuVida({ mundo, carrera }, id) {
  const club = mundo.clubes.find((c) => c.id === id);
  if (club) return { id, nombre: club.nombre, identidad: club.identidad ?? null };
  const anio = carrera.anios.find((a) => a.clubId === id && a.club);
  return { id, nombre: anio?.club ?? 'Un club que ya cerró', identidad: anio?.identidad ?? null };
}

/** Todos los títulos de un año de la carrera, con las mismas claves que los del legado. */
export const titulosDelAnio = (a) => ({ ...a.titulos, nacionales: a.titulosNacionales, abiertos: a.titulosAbiertos, europa: a.titulosEuropa });

/** Los mejores de la carrera (los puestos, el más bajo; la división, la más alta; el nivel, el más alto). */
export function actualizarMejores(carrera, { puestoFetemba, division, puestoNacional, puestoMundial: mundial, nivel }) {
  const m = carrera.mejores;
  const menor = (a, b) => (a == null ? b : b == null ? a : Math.min(a, b));
  m.puestoFetemba = menor(m.puestoFetemba, puestoFetemba);
  m.puestoNacional = menor(m.puestoNacional, puestoNacional);
  m.puestoMundial = menor(m.puestoMundial, mundial);
  if (division && (!m.division || DIVISIONES.indexOf(division) < DIVISIONES.indexOf(m.division))) m.division = division;
  m.nivel = Math.max(m.nivel, nivel ?? 0);
}

/**
 * El resumen del legado: títulos propios, ranking máximo, medallas, clubes, rivales y, cuando exista la etapa
 * entrenador, los alumnos formados.
 */
export function resumenDeLegado(partida) {
  const { carrera, usuario } = partida;
  const h = usuario.historial;
  const total = contadores(usuario);
  return {
    nombre: usuario.nombre,
    arranque: carrera.arranque,
    desde: carrera.inicio, hasta: carrera.cierre,
    anios: carrera.anios.length,
    titulos: { ...carrera.titulos, nacionales: total.titulosNacionales, abiertos: total.titulosAbiertos, europa: total.titulosEuropa },
    medallasInternacionales: { ...(h.medallasInternacionales ?? {}) },
    mejores: { ...carrera.mejores },
    partidos: total.partidos, ganados: total.ganados, lesiones: total.lesiones,
    clubes: h.clubes ?? [carrera.inicio.clubId],
    reputacion: { local: reputacionEn(usuario, 'local'), nacional: reputacionEn(usuario, 'nacional'), internacional: reputacionEn(usuario, 'internacional') },
    rivales: rivalesFijos(usuario),
    redes: resumenDeRedes(partida), // v0.41: seguidores, sponsors firmados y lo que cobró en pesos de 2026
    alumnosFormados: partida.entrenador?.alumnosFormados ?? 0, // etapa entrenador (pendiente)
  };
}

/**
 * El puntaje del legado de una vida terminada (para comparar vidas): títulos como jugador, medallas, el mejor puesto
 * mundial y, como entrenador, los alumnos formados, sus títulos, el prestigio, los años de club propio y los de su escuelita.
 */
export function puntajeDeLegado(legado) {
  const L = LEGADO;
  let puntos = 0;
  for (const [clave, n] of Object.entries(legado.titulos)) puntos += (L.porTitulo[clave] ?? 0) * n;
  for (const [clave, n] of Object.entries(legado.medallasInternacionales ?? {})) puntos += (L.porMedalla[clave] ?? 0) * n;
  const puesto = legado.mejores.puestoMundial;
  if (puesto) puntos += L.puestoMundial.maximo / (1 + (puesto - 1) / L.puestoMundial.escala);
  const e = legado.entrenador;
  if (e) {
    puntos += L.porAlumnoFormado * e.alumnosFormados + L.porPrestigio * e.prestigio;
    puntos += L.porTituloDeAlumno * Object.values(e.titulosDeAlumnos).reduce((a, b) => a + b, 0);
    for (const [medalla, n] of Object.entries(e.seleccion?.medallas ?? {})) puntos += (L.porMedallaDeSeleccion[medalla] ?? 0) * n;
    puntos += L.porMedallaOlimpicaDeSeleccion * (e.seleccion?.olimpicas ?? 0);
    puntos += L.porAnioDeClubPropio * e.clubesPropios.reduce((s, c) => s + Math.max(0, c.hasta.anio - c.desde.anio), 0);
    puntos += L.porAnioDeEscuelita * (e.escuelitas ?? []).reduce((s, x) => s + x.semanas, 0) / SEMANAS_POR_ANIO;
  }
  for (const m of legado.metas ?? []) puntos += DIFICULTAD[METAS_POR_ID.get(m.id)?.dificultad] ?? 0;
  return Math.round(puntos * 10) / 10;
}

/** Lo del entrenador para el legado (null si nunca llegó a esa etapa). */
export function resumenDeEntrenador(partida) {
  const e = partida.entrenador;
  if (!e) return null;
  return {
    nivelDeCurso: e.formacion.nivel, prestigio: Math.round(e.prestigio * 10) / 10, alumnosFormados: e.alumnosFormados,
    titulosDeAlumnos: { ...e.titulosDeAlumnos }, roles: e.roles.map((r) => ({ rol: r.rol, clubId: r.clubId, anio: r.anio })),
    clubesPropios: (e.clubesPropios ?? []).map((c) => ({ clubId: c.clubId, nombre: c.nombre, identidad: c.identidad ?? null, origen: c.origen, motivo: c.motivo, desde: c.desde, hasta: c.hasta, alumnoId: c.alumnoId ?? null })),
    clubPropio: (e.clubesPropios?.length || partida.club) ? 1 : 0,
    seleccion: resumenDeSeleccion(e),
    escuelitas: escuelitasDeSuVida(e), // v0.102.0; la que no tiene `hasta` seguía abierta: queda con su nombre
  };
}

/**
 * El legado de toda la vida, al retirarse: lo de jugador (resumenDeLegado) más lo de entrenador, los eventos, las metas
 * cumplidas y el puntaje. Es un resumen chico (no guarda a nadie, solo números y nombres), para que `partida.vidas` no
 * haga crecer el guardado.
 */
export function legadoDeLaVida(partida) {
  const base = resumenDeLegado(partida);
  const eventos = (partida.eventos?.historial ?? []).map((e) => ({ id: e.id, opcion: e.opcion, anio: e.anio, edad: e.edad }));
  const metas = (partida.metas?.cumplidas ?? []).map((m) => ({ id: m.id, anio: m.anio, edad: m.edad }));
  const legado = { ...base, entrenador: resumenDeEntrenador(partida), eventos, metas };
  return { ...legado, puntaje: puntajeDeLegado(legado) };
}
