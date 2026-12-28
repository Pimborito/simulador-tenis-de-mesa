// Los torneos que jugó el usuario en su vida (v0.57): la pantalla `torneosJugados`, con sus filtros, sus partidos y los datos de cada torneo ya separados y escritos.

import { LLAVES_GRAN_SLAM, INSTANCIAS_GRAN_SLAM, NIVEL_CAMPEON_ELITE_B } from '../../data/grandSlam.js';
import { AFILIADAS } from '../../data/nacional.js';
import { todosLosJugadores } from '../../engine/mundo.js';
import { categoriaDelTorneoJugado } from './categorias.js';
import { planVisto } from './planTactico.js';

const NOMBRES_DE_TIPO_DE_TORNEO = {
  superSerie: 'Súper Serie', grandSlam: 'Grand Slam', tmt: 'TMT', interescuelas: 'Interescuelas', abierto: 'Abierto', nacional: 'Campeonato Argentino',
  wtt: 'WTT', continental: 'Continental', selectivo: 'Selectivo de la Selección', ligaEuropa: 'Liga de Europa', ligaSerie: 'Serie de la Liga', copaSerie: 'Serie de la Copa', liga: 'Liga de equipos', copa: 'Copa de clubes',
};

const TEXTO_DE_NIVEL = { 1: 'Campeón', 2: 'Finalista', 3: 'Semifinal', 4: 'Cuartos de final', 5: 'Octavos de final' };
const TEXTO_DE_LA_MODALIDAD = { individual: 'Individual', dobles: 'Dobles', mixto: 'Dobles mixto', equipos: 'Equipos' };
const TEXTO_DEL_SELECTIVO = { titular: 'Clasificó como titular', suplente: 'Quedó como suplente', afuera: 'No clasificó' };
const TEXTO_DE_LA_ZONA = { subio: 'Ganó la zona y pasó a la instancia que sigue', afuera: 'Quedó afuera en la zona' };

/** Hasta dónde llegó, escrito. El Grand Slam tiene un campeón por llave: dice de cuál. */
function textoDelResultado(fila) {
  if (fila.serie) return fila.serie.ganada ? 'Serie ganada' : 'Serie perdida';
  if (fila.clasifico) return TEXTO_DEL_SELECTIVO[fila.clasifico];
  if (fila.wo) return 'W.O.';
  if (fila.zona) return TEXTO_DE_LA_ZONA[fila.zona];
  if (fila.nivel == null) return fila.tipo === 'wtt' ? 'Quedó afuera antes del cuadro principal' : 'Sin dato';
  if (fila.tipo === 'grandSlam' && fila.nivel === 1) return `Campeón ${LLAVES_GRAN_SLAM[fila.llave].de}`;
  if (CON_LLAVES.includes(fila.tipo) && fila.llave === null) return 'Quedó afuera en los grupos';
  const texto = TEXTO_DE_NIVEL[fila.nivel] ?? `Ronda de ${2 ** (fila.nivel - 1)}`;
  return enLaLlaveB(fila) ? `${texto} de la llave B` : texto;
}

/** Los torneos con el sistema de la FATM: grupos, llave A y, en algunas categorías, una llave B para el 3º y el 4º de cada grupo, que no es el título. */
const CON_LLAVES = ['nacional', 'abierto', 'continental'];
const enLaLlaveB = (fila) => CON_LLAVES.includes(fila.tipo) && fila.llave === 'B';
/** Hasta dónde llegó, para contar títulos y finales: sin la llave B ni los selectivos, que arman la Selección y no tienen campeón. */
const nivelQueCuenta = (fila) => (enLaLlaveB(fila) || fila.tipo === 'selectivo' ? null : fila.nivel);

/**
 * De qué fue: individual, dobles, mixto o equipos. Las filas de antes de la v0.131.0 no la guardan: sale de la categoría, del nombre o de sus partidos, y puede no saberse (null).
 */
function modalidadDe({ tipo, modalidad, serie, categoria, nombre, partidos }) {
  if (modalidad) return modalidad;
  if (serie || ['liga', 'copa'].includes(tipo)) return 'equipos';
  if (!['nacional', 'abierto', 'continental', 'wtt'].includes(tipo)) return 'individual';
  const texto = `${nombre}, ${categoria ?? ''}`;
  const escrita = [['mixto', /Dobles mixto/], ['dobles', /Dobles/], ['equipos', /Equipos/], ['individual', /Individual/]].find(([, patron]) => patron.test(texto))?.[0];
  if (escrita || tipo === 'wtt') return escrita ?? 'individual';
  const dePartidos = [...new Set((partidos ?? []).map((x) => x.modalidad ?? 'individual'))];
  return dePartidos.length > 1 ? 'equipos' : dePartidos[0] ?? null;
}

const MOTIVOS_DE_VIAJE = ['seleccion', 'torneoInternacional', 'viveAfuera'];
/** Un torneo de acá que no jugó porque estaba de viaje o vivía afuera: antes de la v0.131.0 quedaba anotado con todos sus partidos perdidos por W.O. */
const noFuePorViaje = ({ wo, partidos }) => Boolean(wo && partidos?.length && partidos.every((x) => MOTIVOS_DE_VIAJE.includes(x.wo)));

/**
 * Una fila guardada con lo que hoy trae cualquiera: antes de la v0.94.1 las instancias bajas del Grand Slam se guardaban como Súper Serie y el Campeonato Argentino, sin
 * nombre; antes de la v0.94.0, el podio de la Liga y de la Copa tenía la división de nombre ('octava').
 */
function alDia(f) {
  const tipo = f.tipo === 'superSerie' && /^Grand Slam/.test(f.nombre) ? 'grandSlam' : f.tipo;
  const nombre = ['liga', 'copa'].includes(tipo) || !f.nombre ? NOMBRES_DE_TIPO_DE_TORNEO[tipo] : f.nombre;
  return { ...f, tipo, nombre, modalidad: modalidadDe({ ...f, tipo, nombre }), ...(tipo === 'grandSlam' && !f.llave && !f.zona ? llaveDeAntes(f) : {}) };
}

/** La llave de una fila del Grand Slam de antes de la v0.95.0, que no la decía: sale de la instancia y, en la Elite, del nivel (la B seguía a la A en la misma escala). */
function llaveDeAntes({ nombre, nivel }) {
  const instancia = INSTANCIAS_GRAN_SLAM.find((i) => nombre.endsWith(` - ${i.nombre}`))?.clave;
  if (instancia !== 'elite') return { llave: instancia ?? null };
  return nivel >= NIVEL_CAMPEON_ELITE_B ? { llave: 'eliteB', nivel: nivel - NIVEL_CAMPEON_ELITE_B + 1 } : { llave: 'eliteA' };
}

/** El lugar donde se jugó un abierto: su nombre lleva la sigla de la afiliada ('(sede FMTM)'). */
const provinciaDe = (sigla) => Object.values(AFILIADAS).find((a) => a.sigla === sigla)?.provincia ?? sigla;

/** Lo que el `nombre` de un torneo lleva pegado, por separado (v0.94.1): el título solo, la fecha y la sede (null si no la dice). La categoría va en `categoria`. */
function partesDelNombre({ tipo, nombre }) {
  const fecha = nombre.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0] ?? null;
  if (tipo === 'tmt') return { titulo: 'Torneo TMT', fecha, sede: nombre.match(/^Torneo TMT en (.+?)(?: - [^-]+)?$/)?.[1] ?? null };
  if (tipo === 'interescuelas' || tipo === 'selectivo') return { titulo: NOMBRES_DE_TIPO_DE_TORNEO[tipo], fecha, sede: null };
  const sigla = nombre.match(/\(sede ([^)]+)\)/)?.[1];
  const sinLaCategoria = tipo === 'wtt' ? nombre.replace(/, [^,]*$/, '') : nombre.replace(/ - .*$/, '');
  return { titulo: sinLaCategoria.replace(/ \(sede [^)]*\)/, '').replace(/ \d{1,2}\/\d{1,2}\/\d{4}/, '').replace(/ \d{4}$/, ''), fecha, sede: sigla ? provinciaDe(sigla) : null };
}

/**
 * Quién es cada uno en los partidos del historial: sus rivales de singles salen de `usuario.cruces`; los demás, de lo que guardó la fila (`anotarNombres`) y, en las filas
 * de antes de la v0.94.0, del mundo de hoy. null si esa persona ya no está.
 */
function nombresDelHistorial({ usuario, mundo }) {
  let delMundo = null;
  const enElMundo = (id) => (delMundo ??= new Map(todosLosJugadores(mundo).map((j) => [j.id, j.nombre]))).get(id) ?? null;
  return (id, fila) => usuario?.cruces?.[id]?.nombre ?? fila.nombres?.[id] ?? enElMundo(id);
}

/** Lo escrito de una fila de torneo, sea del usuario o de un alumno: el torneo, la categoría, la modalidad y hasta dónde llegó. */
const torneoEscrito = (f) => ({ anio: f.anio, semana: f.semana, tipo: f.tipo, tipoTexto: NOMBRES_DE_TIPO_DE_TORNEO[f.tipo] ?? f.tipo, nombre: f.nombre, ...partesDelNombre(f), categoria: categoriaDelTorneoJugado(f), modalidad: f.modalidad, modalidadTexto: TEXTO_DE_LA_MODALIDAD[f.modalidad] ?? null, nivel: f.nivel, resultado: textoDelResultado(f), serie: f.serie ? { ...f.serie, partidos: f.serie.partidos ?? null, marcador: f.serie.partidos?.join(' - ') ?? null } : null, wo: f.wo, ganados: f.ganados, perdidos: f.perdidos });

/** Las filas guardadas, escritas y sin los torneos que no se jugaron por estar de viaje (ver torneosDeAlumnos). */
export const torneosEscritos = (filas) => filas.filter((f) => !noFuePorViaje(f)).map(alDia).map(torneoEscrito);

/**
 * Todos los torneos que jugó el usuario en su vida de jugador (v0.57), del más nuevo al más viejo, con filtro por año y tipo y paginado
 * (`anio`, `tipoDeTorneo` (porque `tipo` ya es el del mensaje), `rivalId` (solo los torneos donde jugó contra ese rival), `pagina` desde 1, `porPagina`, 30 por defecto). El resumen es de toda la carrera (con el filtro de año, tipo y rival).
 * El `nombre` es el completo; `titulo`, `fecha`, `sede` y `categoria` son sus partes (v0.94.1).
 * Cada torneo trae sus `partidos` (v0.64.2; sin ellos si pasaron más de 10 años o si el torneo es de antes de esa versión): con `rivalId` quedan solo los de ese rival.
 * Los partidos de dobles y mixto (v0.66.0) traen `modalidad` ('dobles' o 'mixto'), `companero` y `rivales` (los dos) en vez de `rival`.
 * `plan` (v0.90.0) es el plan táctico con que lo jugó: el de base o el que eligió en vivo; null si no tenía ninguno.
 * `equipo` (v0.150.0): en el Campeonato Argentino y los continentales por equipos, con quiénes estuvo y todas las series, también las que no jugó (null en lo demás y en lo de antes).
 * `modalidad` (v0.131.0) es la del torneo: individual, dobles, mixto o equipos. En un selectivo, `resultado` dice si clasificó.
 * Desde la v0.66.1 incluye los selectivos de la Selección y cada serie de las ligas de Europa (con `serie`). De la Liga y la Copa solo figura el podio.
 */
export function vistaDeTorneosJugados(partida, { anio = null, tipoDeTorneo = null, rivalId = null, pagina = 1, porPagina = 30 } = {}) {
  const todos = (partida.carrera.torneos ?? []).filter((f) => !noFuePorViaje(f)).map(alDia);
  const nombreDe = nombresDelHistorial(partida);
  const esContra = (x) => (x.rivalIds ? x.rivalIds.includes(rivalId) : x.rivalId === rivalId);
  const filtrados = todos.filter((f) => (anio == null || f.anio === Number(anio)) && (!tipoDeTorneo || f.tipo === tipoDeTorneo) && (rivalId == null || f.partidos?.some(esContra)));
  const partidoVisto = (x, jugadorVisto) => ({ ronda: x.ronda, modalidad: x.modalidad ?? 'individual', rival: x.rivalIds ? null : jugadorVisto(x.rivalId), companero: x.rivalIds ? jugadorVisto(x.companeroId) : null, rivales: x.rivalIds ? x.rivalIds.map(jugadorVisto) : null, gano: x.gano, sets: x.sets, marcador: x.sets.map(([a, b]) => `${a}-${b}`).join(' '), setsGanados: x.sets.filter(([a, b]) => a > b).length, setsPerdidos: x.sets.filter(([a, b]) => a < b).length, wo: x.wo ?? null, abandono: x.abandono ?? null, plan: planVisto(x.plan) });
  const equipoVisto = (f) => (f.equipo ? {
    companeros: f.equipo.companeros.map((id) => ({ id, nombre: nombreDe(id, f) })), jugasteVos: f.equipo.series.filter((s) => s.jugo).length,
    series: f.equipo.series.map(({ jugo, ...s }) => ({ ...s, marcador: s.partidos.join(' - '), jugasteVos: jugo })),
  } : null);
  const total = filtrados.length;
  const tam = Math.max(1, Math.min(200, Math.round(Number(porPagina) || 30)));
  const paginas = Math.max(1, Math.ceil(total / tam));
  const actual = Math.max(1, Math.min(paginas, Math.round(Number(pagina) || 1)));
  const ordenados = [...filtrados].reverse();
  const fila = (f) => ({ ...torneoEscrito(f), equipo: equipoVisto(f), partidos: f.partidos ? f.partidos.filter((x) => rivalId == null || esContra(x)).map((x) => partidoVisto(x, (id) => ({ id, nombre: nombreDe(id, f) }))) : null });
  const porTipo = {};
  for (const f of filtrados) {
    const t = (porTipo[f.tipo] ??= { tipo: f.tipo, texto: NOMBRES_DE_TIPO_DE_TORNEO[f.tipo] ?? f.tipo, jugados: 0, titulos: 0, finales: 0 });
    t.jugados += 1;
    if (nivelQueCuenta(f) === 1) t.titulos += 1;
    if (nivelQueCuenta(f) != null && nivelQueCuenta(f) <= 2) t.finales += 1;
  }
  const suma = (que) => Object.values(porTipo).reduce((n, x) => n + x[que], 0);
  return {
    filtro: { anio: anio == null ? null : Number(anio), tipo: tipoDeTorneo ?? null, rivalId: rivalId ?? null },
    resumen: { jugados: total, titulos: suma('titulos'), finales: suma('finales'), porTipo: Object.values(porTipo) },
    anios: [...new Set(todos.map((f) => f.anio))].sort((a, b) => b - a),
    tipos: Object.entries(NOMBRES_DE_TIPO_DE_TORNEO).map(([clave, texto]) => ({ clave, texto })),
    pagina: actual, paginas, porPagina: tam,
    torneos: ordenados.slice((actual - 1) * tam, actual * tam).map(fila),
  };
}
