// Circuito TMT: torneos de fin de semana en clubes, con ranking propio por rating (divisiones de 1ra a 8va
// con cortes fijos). Es la entrada a la competencia: quien viene del TMT entra a FeTeMBA con el puntaje
// de la tabla de equivalencias. Datos y reglas en data/tmt.js (diseño aprobado el 10/12/2026).
//
// Ficha TMT de cada jugador (jugador.tmt): { perfil, rating, torneos }
// - perfil: 'arranque' | 'ritmo' | 'soloTmt' | null (no juega TMT). Ver PERFILES_TMT.
// - rating: null hasta que TMT se lo asigna después de su primer torneo.

import {
  DIVISIONES_TMT, NOMBRES_DIVISION_TMT, CORTES_TMT, TABLA_RATING_TMT, EQUIVALENCIAS_FETEMBA, NIVEL_A_RATING_TMT,
  JUEZ_TMT, FORMATO_TMT, ORGANIZACION_TMT, PERFILES_TMT, FRECUENCIA_CHICOS_TMT, REPARTO_PERFILES_TMT, RITMO_POR_NIVEL, PASE_A_FETEMBA, AMBIENTE_TMT,
} from '../data/tmt.js';
import { distanciaKm } from '../data/geografia.js';
import { crearFuncionJugar, armarZonas, jugarZona, jugarLlave, marcarAusentes } from './torneos.js';
import { puedeAnotarse, ausenciasDeLaFecha } from './wo.js';
import { crearJugador, nivelGeneral } from './jugador.js';
import { crearPerfilTactico } from './partido/ia.js';
import { interpolar, limitar } from './util.js';

// ---------------------------------------------------------------------------------------------------
// Ficha, perfiles y rating

export function crearFichaTmt(perfil = null) {
  return { perfil, rating: null, torneos: 0 };
}

/** Ficha TMT de un jugador; la crea si no tiene (por ejemplo, el jugador del usuario). */
export function fichaTmt(jugador) {
  if (!jugador.tmt) jugador.tmt = crearFichaTmt();
  return jugador.tmt;
}

/** Si el jugador compite en FeTeMBA (los de arranque y los que solo juegan TMT, no). */
export function juegaFederacion(jugador) {
  const perfil = jugador.tmt?.perfil;
  return perfil !== 'arranque' && perfil !== 'soloTmt';
}

/** División TMT de un rating (null si todavía no tiene). */
export function divisionTmt(rating) {
  if (rating === null || rating === undefined) return null;
  return DIVISIONES_TMT.find((d) => rating >= CORTES_TMT[d]);
}

/**
 * Divisiones en las que puede anotarse el jugador del usuario: la suya y las de arriba (nunca una más baja que
 * la que le corresponde por rating). Sin rating todavía (primer torneo) no elige: el juez le asigna la división.
 * @returns {{ propia: string|null, posibles: string[] }}
 */
export function divisionesPosiblesTmt(jugador) {
  const propia = divisionTmt(jugador.tmt?.rating ?? null);
  if (!propia) return { propia: null, posibles: [] };
  return { propia, posibles: DIVISIONES_TMT.slice(0, DIVISIONES_TMT.indexOf(propia) + 1).reverse() };
}

/** Rating que corresponde a un nivel de juego. */
export function ratingPorNivel(nivel) {
  return interpolar(NIVEL_A_RATING_TMT, nivel);
}

/** Estimación del juez: el rating de su nivel, con un error. */
function estimacionDelJuez(jugador, desvio, azar) {
  return Math.max(0, Math.round(ratingPorNivel(nivelGeneral(jugador)) + azar.normal(0, desvio)));
}

/** División que el juez le asigna a quien juega su primer torneo (no tiene que coincidir con su rating). */
export function divisionParaDebutante(jugador, azar) {
  return divisionTmt(estimacionDelJuez(jugador, JUEZ_TMT.desvioDivisionPrimerTorneo, azar));
}

/** Puntaje inicial en FeTeMBA de un jugador nuevo que viene del TMT (tabla de equivalencias). */
export function equivalenciaFetemba(rating) {
  let puntaje = EQUIVALENCIAS_FETEMBA[0][1];
  for (const [desde, valor] of EQUIVALENCIAS_FETEMBA) if (rating >= desde) puntaje = valor;
  return puntaje;
}

/** Rating que mueve un partido: lo que gana uno lo pierde el otro. */
export function variacionRating(ganador, perdedor) {
  const rg = ganador.tmt.rating;
  const rp = perdedor.tmt.rating;
  const tramo = TABLA_RATING_TMT.find((t) => Math.abs(rg - rp) <= t.hasta);
  return rg >= rp ? tramo.esperado : tramo.sorpresa;
}

/**
 * Aplica el rating de un partido. Los partidos con un debutante (todavía sin rating) no mueven el
 * rating de ninguno de los dos (inventado). Un W.O. con certificado no le resta al ausente.
 */
export function aplicarRatingPartido(ganador, perdedor, { restaAlPerdedor = true } = {}) {
  if (ganador.tmt?.rating == null || perdedor.tmt?.rating == null) return 0;
  const v = variacionRating(ganador, perdedor);
  ganador.tmt.rating += v;
  if (restaAlPerdedor) perdedor.tmt.rating = Math.max(0, perdedor.tmt.rating - v);
  return v;
}

/** Elige un perfil según un reparto { perfil: parte } (el resto, sin perfil). */
function elegirPerfil(reparto, azar) {
  let x = azar.entre(0, 1);
  for (const [perfil, parte] of Object.entries(reparto)) {
    if (x < parte) return perfil;
    x -= parte;
  }
  return null;
}

/**
 * Perfiles del mundo inicial: chicos que todavía no pasaron a FeTeMBA, adultos que solo juegan TMT y
 * federados que también lo juegan (más cuanto más bajo su nivel). Los que ya juegan TMT (10 años o más)
 * arrancan con rating.
 */
export function asignarPerfilesIniciales(jugadores, azar) {
  for (const j of jugadores) {
    let perfil = null;
    if (j.edad < 10) perfil = elegirPerfil(REPARTO_PERFILES_TMT.chicoQueEmpieza, azar);
    else if (j.edad < 18) perfil = elegirPerfil(REPARTO_PERFILES_TMT.inicialChicos, azar);
    else if (j.edad >= 25) perfil = elegirPerfil(REPARTO_PERFILES_TMT.inicialAdultos, azar);
    if (!perfil && j.edad >= 10 && azar.chance(interpolar(RITMO_POR_NIVEL, nivelGeneral(j)))) perfil = 'ritmo';
    j.tmt = crearFichaTmt(perfil);
    if (perfil && j.edad >= 10) j.tmt.rating = estimacionDelJuez(j, JUEZ_TMT.desvioRatingInicial, azar);
  }
}

/** Perfil de un jugador que entra al mundo (un chico o un adulto que empieza). */
export function asignarPerfilNuevo(jugador, { adulto }, azar) {
  const reparto = adulto ? REPARTO_PERFILES_TMT.adultoQueEmpieza : REPARTO_PERFILES_TMT.chicoQueEmpieza;
  jugador.tmt = crearFichaTmt(elegirPerfil(reparto, azar));
}

/**
 * Pases de arranque a FeTeMBA (una vez por semana): la chance sube con el rating y es mayor en los chicos.
 * Quien pasa entra con el puntaje de la tabla de equivalencias y a veces sigue jugando TMT (perfil ritmo).
 * @returns {Array<{ id, edad, rating, puntos }>}
 */
export function revisarPasesAFetemba(jugadores, azar, semanasPorAnio) {
  const pases = [];
  for (const j of jugadores) {
    if (j.retirado || !j.esNpc || j.tmt?.perfil !== 'arranque' || j.tmt.rating === null) continue;
    let anual = interpolar(PASE_A_FETEMBA.porRating, j.tmt.rating);
    if (j.edad < PASE_A_FETEMBA.edadChicos) anual = Math.min(0.99, anual * PASE_A_FETEMBA.extraChicos);
    if (!azar.chance(1 - (1 - anual) ** (1 / semanasPorAnio))) continue;
    const puntos = equivalenciaFetemba(j.tmt.rating);
    j.federacion.puntos = puntos;
    j.federacion.puntosPublicados = puntos;
    j.tmt.perfil = azar.chance(REPARTO_PERFILES_TMT.sigueComoRitmo) ? 'ritmo' : null;
    pases.push({ id: j.id, edad: j.edad, rating: j.tmt.rating, puntos });
  }
  return pases;
}

// ---------------------------------------------------------------------------------------------------
// Torneos del fin de semana

/**
 * Torneos TMT del próximo fin de semana (se arman antes, para que el usuario pueda elegir a cuál ir).
 * Organizan los clubes del mundo: los más grandes, más seguido. Un club organiza como máximo un torneo por fin de semana.
 * @returns {Array<{ id, clubId, zona, nombre, divisionAltaAlMejorDe5 }>}
 */
export function prepararTorneosTmt(clubes, azar) {
  const cantidad = azar.entero(...ORGANIZACION_TMT.torneosPorSemana);
  const pesos = Object.fromEntries(clubes.map((c, i) => [i, c.mesas]));
  const torneos = [];
  for (let i = 0; i < cantidad && Object.keys(pesos).some((k) => pesos[k] > 0); i++) {
    const indice = Number(azar.elegirPonderado(pesos));
    delete pesos[indice]; // ese club ya organiza este fin de semana
    const club = clubes[indice];
    torneos.push({
      id: azar.nuevoId('tmt'), clubId: club.id, zona: club.zona, nombre: `Torneo TMT en ${club.nombre}`,
      divisionAltaAlMejorDe5: azar.chance(FORMATO_TMT.chanceDivisionAltaAlMejorDe5),
    });
  }
  return torneos;
}

/** Inscripción habitual de un jugador del mundo (también la usa el decisor automático del usuario): si juega, a qué torneo (el más cerca pesa más) y en qué divisiones. */
export function inscripcionHabitualTmt(j, torneos, azar) {
  const perfil = PERFILES_TMT[j.tmt.perfil];
  const chico = j.edad <= FRECUENCIA_CHICOS_TMT.hastaEdad ? FRECUENCIA_CHICOS_TMT.factor : 1;
  const ganas = perfil.frecuencia * chico * (0.5 + (j.dedicacion ?? 3) / 6);
  if (!torneos.length || !azar.chance(ganas)) return null;
  const pesos = Object.fromEntries(torneos.map((t, i) => [i, 1 / (1 + distanciaKm(j.zona, t.zona) / 10)]));
  const torneo = torneos[Number(azar.elegirPonderado(pesos))];
  const propia = divisionTmt(j.tmt.rating) ?? divisionParaDebutante(j, azar);
  const divisiones = [propia];
  const i = DIVISIONES_TMT.indexOf(propia);
  if (i > 0 && azar.chance(perfil.superior)) divisiones.push(DIVISIONES_TMT[i - 1]);
  return { torneoId: torneo.id, divisiones };
}

/**
 * Juega los torneos TMT del fin de semana.
 * @param {object} op
 * @param {Array} op.jugadores todos los del mundo
 * @param {Array} op.torneos los de prepararTorneosTmt
 * @param {Set<string>} [op.jugaronFederacion] ids de quienes jugaron FeTeMBA este fin de semana (los de
 *   ritmo no juegan TMT esos días)
 * @param {Set<string>} [op.lesionadosRecientes] ver puedeAnotarse
 * @param {object} [op.jugadorUsuario]
 * @param {{ torneoId, divisiones: string[], ausencia? }|null} [op.inscripcionUsuario]
 * @param {function} [op.jugarPartidoDe] ver jugarTorneo
 * @param {function} [op.decidirAbandono] ver jugarPartido
 * @returns {{ torneos: Array<{ nombre, sede, division, juntadas, campeonId, posiciones, partidos }>,
 *   inscriptos: number, ausencias: Map }}
 */
export function jugarFinDeSemanaTmt({
  jugadores, torneos, azar, jugaronFederacion = new Set(), lesionadosRecientes = new Set(),
  jugadorUsuario = null, inscripcionUsuario = null, jugarPartidoDe, decidirAbandono,
}) {
  const inscripciones = new Map(); // jugador => { torneoId, divisiones }
  for (const j of jugadores) {
    if (!j.esNpc || !j.tmt?.perfil || !puedeAnotarse(j, lesionadosRecientes, 'tmt')) continue;
    if (j.tmt.perfil === 'ritmo' && jugaronFederacion.has(j.id)) continue;
    const ins = inscripcionHabitualTmt(j, torneos, azar);
    if (ins) inscripciones.set(j, ins);
  }
  if (jugadorUsuario && inscripcionUsuario) {
    fichaTmt(jugadorUsuario);
    // Sin divisiones elegidas: la suya por rating, o la que le asigna el juez si debuta.
    const divisiones = inscripcionUsuario.divisiones?.length
      ? inscripcionUsuario.divisiones
      : [divisionTmt(jugadorUsuario.tmt.rating) ?? divisionParaDebutante(jugadorUsuario, azar)];
    inscripciones.set(jugadorUsuario, { ...inscripcionUsuario, divisiones });
  }

  const anotados = [...inscripciones.keys()];
  const ausencias = ausenciasDeLaFecha(anotados, azar, { jugadorUsuario, ausenciaUsuario: inscripcionUsuario?.ausencia ?? null });
  const jugados = [];
  for (const torneo of torneos) {
    const anotadosPorDivision = new Map();
    for (const [j, ins] of inscripciones) {
      if (ins.torneoId !== torneo.id) continue;
      for (const d of ins.divisiones) anotadosPorDivision.set(d, [...(anotadosPorDivision.get(d) ?? []), j]);
    }
    // Donde está el usuario, las divisiones en las que se anotó se juegan como tales.
    const suya = inscripciones.get(jugadorUsuario);
    const cuadros = armarCuadrosTmt(anotadosPorDivision, suya?.torneoId !== torneo.id ? {} : {
      propias: new Set(suya.divisiones),
      completar: (division, anotados, faltan) => jugadoresDelLugar({ division, faltan, jugadores, anotados, torneo, azar }),
    });
    cuadros.forEach((cuadro, i) => {
      jugados.push(jugarCuadroTmt({
        cuadro, torneo, azar, ausencias, jugarPartidoDe, decidirAbandono,
        alMejorDe5Desde8vos: torneo.divisionAltaAlMejorDe5 && i === cuadros.length - 1,
      }));
    });
  }

  cerrarFinDeSemana(jugados, jugadores, jugadorUsuario, azar);
  return { torneos: jugados, inscriptos: anotados.length, ausencias };
}

/**
 * Los jugadores del lugar que completan una división con pocos inscriptos: juegan como alguno del mundo de ese rating (elegido entre los más cercanos),
 * son del club que organiza y no quedan en el mundo ni en el ranking.
 */
function jugadoresDelLugar({ division, faltan, jugadores, anotados, torneo, azar }) {
  const desde = CORTES_TMT[division];
  const hasta = CORTES_TMT[DIVISIONES_TMT[DIVISIONES_TMT.indexOf(division) - 1]] ?? desde + 200;
  const distancia = (j) => Math.abs(j.tmt.rating - (desde + hasta) / 2);
  const yaEstan = new Set(anotados.map((j) => j.id));
  const parecidos = jugadores.filter((j) => j.esNpc && !j.retirado && j.tmt?.rating != null && !yaEstan.has(j.id))
    .sort((a, b) => distancia(a) - distancia(b)).slice(0, FORMATO_TMT.parecidosDelLugar);
  return azar.mezclar(parecidos).slice(0, faltan).map((modelo) => {
    const { edad, sexo, estilo, talento, precocidad, dedicacion } = modelo;
    const j = crearJugador({ azar, edad, sexo, estilo, precocidad, clubId: torneo.clubId, zona: torneo.zona });
    Object.assign(j, { atributos: { ...modelo.atributos }, techos: { ...modelo.techos }, talento, dedicacion, esNpc: true });
    j.perfilTactico = crearPerfilTactico(j, azar);
    j.tmt = { perfil: 'soloTmt', rating: limitar(modelo.tmt.rating, desde, hasta - 1), torneos: 1 };
    return j;
  });
}

/**
 * Cuadros de un torneo, de 8va para arriba: la división que no llega al mínimo pasa sus inscriptos a la de
 * arriba; si la que no llega es la más alta, se suman al último cuadro armado, que toma el nombre de la
 * división más alta.
 * Las `propias` (en las que se anotó el usuario) son la excepción: si no llegan al mínimo se completan en el lugar (`completar`) en vez de pasar a la
 * de arriba, y nadie de más arriba entra en ellas ni les cambia el nombre: esos juegan aparte, si son al menos 2.
 * @returns {Array<{ division, juntadas: string[], participantes: Array }>} de la más baja a la más alta
 */
export function armarCuadrosTmt(anotadosPorDivision, { propias = new Set(), completar = () => [] } = {}) {
  const cuadros = [];
  let arrastre = [];
  let juntadas = [];
  for (const division of [...DIVISIONES_TMT].reverse()) {
    const anotados = anotadosPorDivision.get(division) ?? [];
    if (anotados.length) juntadas.push(division);
    const participantes = [...new Set([...arrastre, ...anotados])];
    const propia = propias.has(division);
    if (propia && participantes.length < FORMATO_TMT.minimoPorDivision) {
      participantes.push(...completar(division, participantes, FORMATO_TMT.minimoPorDivision - participantes.length));
    }
    if (propia || participantes.length >= FORMATO_TMT.minimoPorDivision) {
      cuadros.push({ division, juntadas, participantes });
      arrastre = [];
      juntadas = [];
    } else {
      arrastre = participantes;
    }
  }
  const ultimo = cuadros[cuadros.length - 1];
  if (arrastre.length && ultimo && propias.has(ultimo.division)) {
    if (arrastre.length > 1) cuadros.push({ division: juntadas[juntadas.length - 1], juntadas, participantes: arrastre });
  } else if (arrastre.length && ultimo) {
    ultimo.participantes = [...new Set([...ultimo.participantes, ...arrastre])];
    ultimo.juntadas.push(...juntadas);
    ultimo.division = juntadas[juntadas.length - 1];
  }
  return cuadros;
}

/** Siembra: por rating; los que no tienen rating van después, en el orden en que se anotaron. */
function valorSiembraTmt(jugador) {
  return jugador.tmt?.rating ?? -1;
}

/**
 * Juega un cuadro: zonas de 3 (con resto de 4) sembradas por rating, pasan 3, y llave con byes para los
 * primeros de la lista y sin cruces del mismo grupo en la primera ronda.
 */
function jugarCuadroTmt({ cuadro, torneo, azar, ausencias, jugarPartidoDe, decidirAbandono, alMejorDe5Desde8vos }) {
  const nombre = `${torneo.nombre} - ${NOMBRES_DIVISION_TMT[cuadro.division]}`;
  const partidos = [];
  const jugar = crearFuncionJugar({ azar, nombre, partidos, jugarPartidoDe, ausencias, decidirAbandono, puntuar: aplicarRatingPartido });
  const { pasanDeZona: pasan, mejorDe, mejorDeFinal } = FORMATO_TMT;

  const ordenados = [...cuadro.participantes].sort((a, b) => valorSiembraTmt(b) - valorSiembraTmt(a));
  const zonas = armarZonas(ordenados, Math.max(1, Math.floor(ordenados.length / 3)), { exclusionPorClub: false });
  const ordenadas = zonas.map((zona, zi) => {
    const nombreZona = `Grupo ${String.fromCharCode(65 + zi)}`;
    jugarZona(zona, jugar, nombreZona, valorSiembraTmt, { pasan, mejorDe });
    return ordenarZonaTmt(zona, partidos.filter((p) => p.ronda === nombreZona), azar);
  });

  const mejorDeSegun = (lugares) => (lugares <= 2 || (alMejorDe5Desde8vos && lugares <= 16) ? mejorDeFinal : mejorDe);
  const llave = jugarLlave(armarLlaveTmt(ordenadas, pasan, azar), jugar, { mejorDeSegun });
  const posiciones = [...llave.resultados];
  for (const zona of ordenadas) {
    zona.slice(pasan).forEach((j, i) => posiciones.push({ id: j.id, puesto: `${pasan + i + 1}º de grupo`, nivel: llave.rondas + 2 + i }));
  }
  posiciones.sort((a, b) => a.nivel - b.nivel);
  marcarAusentes(posiciones, ausencias);
  return { nombre, sede: torneo.clubId, division: cuadro.division, juntadas: cuadro.juntadas, campeonId: llave.campeon?.id ?? null, posiciones, partidos };
}

/**
 * Posiciones de un grupo (reglamento 7.5): 2 puntos por partido ganado y 1 por perdido (0 si dio W.O.).
 * Doble empate: el que ganó el partido entre ellos. Triple o más: sets y después tantos entre los
 * empatados; si sigue, sorteo.
 */
export function ordenarZonaTmt(zona, partidosDelGrupo, azar) {
  const puntos = new Map(zona.map((j) => [j.id, 0]));
  for (const p of partidosDelGrupo) {
    const perdedorId = p.ganadorId === p.aId ? p.bId : p.aId;
    puntos.set(p.ganadorId, puntos.get(p.ganadorId) + FORMATO_TMT.puntosPorGanado);
    puntos.set(perdedorId, puntos.get(perdedorId) + (p.wo ? FORMATO_TMT.puntosPorWO : FORMATO_TMT.puntosPorPerdido));
  }
  const sorteo = new Map(zona.map((j) => [j.id, azar.entre(0, 1)]));
  const grupos = new Map();
  for (const j of zona) grupos.set(puntos.get(j.id), [...(grupos.get(puntos.get(j.id)) ?? []), j]);
  return [...grupos.keys()].sort((a, b) => b - a).flatMap((valor) => desempatarGrupo(grupos.get(valor), partidosDelGrupo, sorteo));
}

function desempatarGrupo(empatados, partidos, sorteo) {
  if (empatados.length === 1) return empatados;
  const ids = new Set(empatados.map((j) => j.id));
  const entreEllos = partidos.filter((p) => ids.has(p.aId) && ids.has(p.bId));
  if (empatados.length === 2) {
    const p = entreEllos[0];
    if (!p) return [...empatados].sort((a, b) => sorteo.get(b.id) - sorteo.get(a.id));
    return [...empatados].sort((a, b) => (b.id === p.ganadorId) - (a.id === p.ganadorId));
  }
  const cuenta = new Map(empatados.map((j) => [j.id, { setsG: 0, setsP: 0, tantosG: 0, tantosP: 0 }]));
  for (const p of entreEllos) {
    for (const [a, b] of p.sets) {
      const ca = cuenta.get(p.aId);
      const cb = cuenta.get(p.bId);
      ca.tantosG += a; ca.tantosP += b; cb.tantosG += b; cb.tantosP += a;
      if (a > b) { ca.setsG++; cb.setsP++; } else { cb.setsG++; ca.setsP++; }
    }
  }
  const cociente = (g, p) => (p === 0 ? (g === 0 ? 0 : Infinity) : g / p);
  return [...empatados].sort((x, y) => {
    const cx = cuenta.get(x.id);
    const cy = cuenta.get(y.id);
    return cociente(cy.setsG, cy.setsP) - cociente(cx.setsG, cx.setsP)
      || cociente(cy.tantosG, cy.tantosP) - cociente(cx.tantosG, cx.tantosP)
      || sorteo.get(y.id) - sorteo.get(x.id);
  });
}

/**
 * Llave final (reglamento 7.6): lista con los primeros del grupo A al último, los segundos del último al
 * primero y los terceros del A al último. Los primeros de la lista reciben los byes y se ubica uno en
 * cada partido de la primera ronda (los mejores, lejos entre sí); el resto se sortea contra ellos,
 * evitando cruces del mismo grupo.
 * @returns {Array} lugares de la primera ronda (null = bye)
 */
export function armarLlaveTmt(gruposOrdenados, pasan, azar) {
  const lista = [];
  const grupoDe = new Map();
  for (let puesto = 0; puesto < pasan; puesto++) {
    const orden = gruposOrdenados.map((_, i) => i);
    if (puesto % 2 === 1) orden.reverse();
    for (const g of orden) {
      const j = gruposOrdenados[g][puesto];
      if (!j) continue;
      lista.push(j);
      grupoDe.set(j.id, g);
    }
  }
  if (lista.length < 2) return lista;

  const lugares = 2 ** Math.ceil(Math.log2(lista.length));
  const partidos = lugares / 2;
  const byes = lugares - lista.length;
  const posicion = posicionesDeSemillas(partidos);
  const llave = Array(lugares).fill(null);
  lista.slice(0, partidos).forEach((j, i) => { llave[2 * posicion[i]] = j; });

  const resto = azar.mezclar(lista.slice(partidos));
  for (let i = byes; i < partidos; i++) {
    const ubicado = llave[2 * posicion[i]];
    const k = resto.findIndex((j) => grupoDe.get(j.id) !== grupoDe.get(ubicado.id));
    llave[2 * posicion[i] + 1] = resto.splice(k >= 0 ? k : 0, 1)[0];
  }
  return llave;
}

/** Partido de la primera ronda de cada semilla (1ra, 2da…) en una llave con `partidos` partidos. */
function posicionesDeSemillas(partidos) {
  let orden = [1];
  while (orden.length < partidos) {
    const n = orden.length * 2;
    orden = orden.flatMap((s) => [s, n + 1 - s]);
  }
  const posicion = [];
  orden.forEach((semilla, lugar) => { posicion[semilla - 1] = lugar; });
  return posicion;
}

/**
 * Cierre del fin de semana: rating inicial para los que debutaron (la estimación del juez), cantidad de
 * torneos y el ambiente de compañerismo (una vez por jugador, aunque haya jugado dos divisiones).
 */
function cerrarFinDeSemana(jugados, jugadores, jugadorUsuario, azar) {
  const ids = new Set();
  for (const t of jugados) for (const p of t.posiciones) if (!p.wo) ids.add(p.id);
  const porId = new Map(jugadores.map((j) => [j.id, j]));
  if (jugadorUsuario) porId.set(jugadorUsuario.id, jugadorUsuario);
  for (const id of ids) {
    const j = porId.get(id);
    if (!j) continue;
    j.tmt.torneos += 1;
    if (j.tmt.rating === null) j.tmt.rating = estimacionDelJuez(j, JUEZ_TMT.desvioRatingInicial, azar);
    j.estado.estres = limitar(j.estado.estres + AMBIENTE_TMT.estres);
    j.estado.animo = limitar(j.estado.animo + AMBIENTE_TMT.animo);
  }
}
