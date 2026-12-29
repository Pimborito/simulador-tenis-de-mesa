// La Liga de Equipos y la Copa de Clubes enteras (v0.150.0): la edición de hoy y la última terminada, con sus tablas, las series de cada fecha y los cruces, y cómo va el
// equipo del usuario. Solo lee. Las cuentas están en engine/liga/comoVa.js, engine/copa/comoVa.js y engine/equipos/comoVa.js; los textos, en data/torneosPorEquipos.js.

import { EVENTOS_CALENDARIO, TIPOS_EVENTO } from '../../data/calendario.js';
import { LLAVES_COPA, ZONAS_COPA } from '../../data/copa.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { TEXTOS_POR_EQUIPOS as T, TORNEOS_POR_EQUIPOS } from '../../data/torneosPorEquipos.js';
import { destinoDelPuesto, etapasDeLaCopa } from '../../engine/copa/comoVa.js';
import { lugarDelEquipo, proximaFechaDelEquipo } from '../../engine/equipos/comoVa.js';
import { renglonesDeLaTabla } from '../../engine/equipos/tabla.js';
import { estaEnElPais } from '../../engine/jugador.js';
import { estaConcentrado } from '../../engine/internacional/mirandela.js';
import { etapasDeLaLiga } from '../../engine/liga/comoVa.js';
import { cuantosPasan } from '../../engine/liga/liga.js';
import { todosLosJugadores } from '../../engine/mundo.js';
import { llenar } from '../../engine/textos.js';
import { juegaFederacion } from '../../engine/tmt.js';
import { delClub } from './clubes.js';
import { cuandoEs, enMayuscula, fechaDeLaSemana } from './comun.js';

const DIVISIONES = Object.keys(NOMBRES_DIVISION);

// ---------------------------------------------------------------------------------------------------
// Las ediciones: { clave, texto, anio, terminada, partes: [{ clave, texto, equipos, etapas, podios }] }. En la Liga, cada categoría es una parte; la Copa tiene una sola.

function edicionDeLaLiga(clave, liga, semana) {
  const [anio, numero] = liga.semestre.split('-').map(Number);
  const partes = DIVISIONES.filter((d) => liga.categorias[d]).map((d) => {
    const { equipos, resultado: r, ...estado } = liga.categorias[d];
    return { clave: d, texto: NOMBRES_DIVISION[d], equipos, etapas: etapasDeLaLiga(estado, semana), podios: r ? [{ llave: null, campeon: r.campeonId, subcampeon: r.subcampeonId, tercero: r.terceroId }] : [] };
  });
  return { clave, texto: llenar(T.edicion.liga, { numero: T.edicion.numeros[numero], anio }), anio, terminada: Object.values(liga.categorias).every((c) => c.etapa === 'terminada'), partes };
}

function edicionDeLaCopa(clave, copa, semana) {
  const podios = LLAVES_COPA.filter((llave) => copa.resultados[`llave${llave}`]).map((llave) => ({ llave, ...copa.resultados[`llave${llave}`] }));
  return { clave, texto: llenar(T.edicion.copa, { anio: copa.anio }), anio: copa.anio, terminada: copa.etapa === 'terminada', partes: [{ clave: null, texto: null, equipos: copa.equipos, etapas: etapasDeLaCopa(copa, semana), podios }] };
}

/** La de hoy y la última terminada, las que haya. */
function edicionesDe({ mundo: { liga, copa, semana } }, torneo) {
  const [estado, empezo, armar] = torneo === 'liga' ? [liga, liga.semestre, edicionDeLaLiga] : [copa, copa.anio, edicionDeLaCopa];
  return [...(empezo ? [armar('actual', estado, semana)] : []), ...(estado.anterior ? [armar('anterior', estado.anterior, semana)] : [])];
}

/**
 * Si un equipo es el suyo: del entrenador, los de su club; del jugador, en la Liga el que lo tiene en la lista y en la Copa el del club en que estaba ese año.
 */
function criterioDeSuyo({ etapa, entrenador, usuario, carrera }, torneo, edicion) {
  if (etapa === 'entrenador') return (e) => e.clubId === entrenador.clubId;
  if (torneo === 'liga') return (e) => e.jugadorIds.includes(usuario.id);
  if (edicion.anio < carrera.inicio.anio) return () => false; // la jugó otro personaje
  const clubId = edicion.clave === 'actual' ? usuario.clubId : carrera.anios.find((a) => a.anio === edicion.anio)?.clubId ?? usuario.clubId;
  return (e) => e.clubId === clubId;
}

function motivoSinEquipo({ etapa, usuario, mundo }, torneo, edicion) {
  const { motivos } = TORNEOS_POR_EQUIPOS[torneo];
  if (etapa === 'entrenador') return motivos.delEntrenador;
  if (edicion.clave !== 'actual' || edicion.terminada) return motivos.otraEdicion;
  return !juegaFederacion(usuario) ? T.motivos.sinFederacion : !estaEnElPais(usuario) ? T.motivos.viveAfuera : estaConcentrado(mundo, usuario) ? T.motivos.concentrado : motivos.sinLista;
}

// ---------------------------------------------------------------------------------------------------
// Cómo se escribe cada cosa

const nombreDeLaZona = (torneo, etapa, clave) => (torneo === 'copa' && etapa === 'etapa1' ? ZONAS_COPA[clave] : `Zona ${clave}`);
const deLaLlave = (llave) => (llave ? ` de la Llave ${llave}` : '');

/** Lo que comparte todo lo de una parte de una edición: cómo se ve un equipo, una serie y una semana. */
function escribir(partida, torneo, edicion, { equipos }, esSuyo) {
  const { usuario, mundo } = partida;
  const porId = new Map(equipos.map((e) => [e.id, e]));
  const nombres = new Map(todosLosJugadores(mundo, usuario).map((j) => [j.id, j.nombre]));
  const equipo = (id) => {
    const e = porId.get(id);
    return e ? { id, nombre: e.nombre, ...delClub(partida, e.clubId), esElTuyo: esSuyo(e) } : null;
  };
  const cuando = (semana) => (semana ? fechaDeLaSemana({ anio: edicion.anio, semana }) : null);
  const nombreDeLaFecha = (semana) => EVENTOS_CALENDARIO.find((e) => e.tipo === TORNEOS_POR_EQUIPOS[torneo].tipo && e.semana === semana)?.detalle ?? null;
  const serie = (ids, jugada = null, semana = jugada?.semana) => {
    const vistos = ids.map(equipo);
    const suLado = vistos.findIndex((e) => e?.esElTuyo);
    const jugaron = jugada?.jugadores?.map((lado) => lado.map((id) => ({ id, nombre: nombres.get(id) ?? '—' }))) ?? null;
    return {
      local: vistos[0], visitante: vistos[1], jugada: Boolean(jugada), cuando: cuando(semana), ganador: jugada?.ganador ?? null, marcador: jugada?.partidos?.join(' - ') ?? null,
      wo: jugada?.wo == null ? null : jugada.wo === 'ambos' ? T.wo.ambos : llenar(T.wo.uno, { equipo: vistos[jugada.wo].nombre }),
      esDelTuyo: suLado >= 0, ganoElTuyo: suLado >= 0 && jugada?.ganador != null ? jugada.ganador === suLado : null,
      jugaron, jugasteVos: Boolean(jugada?.jugadores?.some((lado) => lado.includes(usuario.id))),
    };
  };
  return { equipo, serie, cuando, nombreDeLaFecha, nombre: (id) => nombres.get(id) ?? '—' };
}

/** Una zona: su tabla, con adónde va cada puesto, y las series de cada fecha, jugadas y por jugar. */
function zonaVista(torneo, etapa, zona, zonas, e) {
  const destino = (puesto) => {
    if (torneo === 'liga') return puesto <= cuantosPasan(zonas) ? { clave: 'pasa', texto: T.destinos.pasa } : { clave: 'afuera', texto: T.destinos.afuera };
    const { clave, llave } = destinoDelPuesto(etapa.clave, zona.clave, puesto);
    return { clave, texto: llenar(T.destinos[clave], { letra: llave }) };
  };
  const semanas = [...new Set(zona.series.map((s) => s.semana ?? null))];
  const tabla = renglonesDeLaTabla(zona.equipoIds, zona.series).map(({ equipoId, ...fila }) => ({ ...fila, equipo: e.equipo(equipoId), destino: destino(fila.puesto) }));
  return {
    clave: String(zona.clave), texto: nombreDeLaZona(torneo, etapa.clave, zona.clave), terminada: zona.cerrada, esLaTuya: tabla.some((f) => f.equipo.esElTuyo), tabla,
    fechas: [
      ...semanas.map((semana) => ({ texto: e.nombreDeLaFecha(semana), cuando: e.cuando(semana), jugada: true, series: zona.series.filter((s) => (s.semana ?? null) === semana).map((s) => e.serie(s.ids, s)) })),
      ...zona.faltan.map(({ semana, cruces }) => ({ texto: e.nombreDeLaFecha(semana), cuando: e.cuando(semana), jugada: false, series: cruces.map((ids) => e.serie(ids, null, semana)) })),
    ],
  };
}

const llaveVista = ({ clave, cruces }, e) => ({
  clave, texto: clave ? `Llave ${clave}` : null, esLaTuya: cruces.some((c) => c.ids.some((id) => e.equipo(id)?.esElTuyo)),
  cruces: cruces.map((c) => ({ ronda: c.ronda, ...e.serie(c.ids, c.serie, c.semana) })),
});

/** Hasta dónde llegó un equipo o cómo va, escrito. */
function lugarEscrito(torneo, { etapas, podios }, equipoId) {
  for (const p of podios) {
    const puesto = ['campeon', 'subcampeon', 'tercero'].find((x) => p[x] === equipoId);
    if (puesto) return { clave: puesto, texto: llenar(T.lugar[puesto], { llave: deLaLlave(p.llave) }) };
  }
  const lugar = lugarDelEquipo(etapas, equipoId);
  // En una edición de antes de la v0.150.0 no se guardaron las zonas de la primera etapa: el que quedó afuera ahí no figura en ninguna.
  if (!lugar) return { clave: 'afueraEnLaZona', texto: T.lugar.primeraEtapa };
  const { clave, etapa, donde, puesto, ronda } = lugar;
  if (puesto) {
    const zona = nombreDeLaZona(torneo, etapa, donde);
    const sinJugar = clave === 'zona' && !etapas.find((x) => x.clave === etapa).zonas.find((z) => z.clave === donde).series.length;
    return { clave, texto: llenar(T.lugar[sinJugar ? 'sinJugar' : clave], { puesto, zona }) };
  }
  if (etapa === 'reclasificacion' && clave !== 'perdio') return { clave: 'reclasifica', texto: llenar(T.lugar.reclasifica, { letra: donde }) };
  if (clave === 'perdio' && ronda === 'Tercer puesto') return { clave: 'cuarto', texto: llenar(T.lugar.cuarto, { llave: deLaLlave(donde) }) };
  return { clave, texto: llenar(T.lugar[clave], { ronda: T.rondas[ronda] ?? ronda, llave: deLaLlave(donde) }) };
}

function proximaEscrita({ mundo }, torneo, etapas, equipoId, e) {
  const proxima = proximaFechaDelEquipo(etapas, equipoId);
  if (!proxima) return null;
  const { etapa, semana, ronda } = proxima;
  const rivales = proxima.rivales.map(e.equipo);
  const enSemanas = semana && semana - mundo.semana;
  const cuando = semana ? enMayuscula(cuandoEs(enSemanas)) : 'Sin fecha';
  return {
    enSemanas, cuando, fecha: e.cuando(semana), nombreDeLaFecha: e.nombreDeLaFecha(semana), etapa: TORNEOS_POR_EQUIPOS[torneo].etapas[etapa], ronda, rivales,
    texto: llenar(T.proxima[rivales.length ? 'conRival' : 'sinRival'], { cuando, rivales: rivales.map((r) => r.nombre).join(' y ') }),
  };
}

/** Uno de sus equipos: dónde juega, cómo va, sus series en orden, quiénes lo forman y la próxima fecha. */
function tuEquipo(partida, torneo, parte, equipo, e) {
  const { usuario } = partida;
  const series = parte.etapas.flatMap(({ clave, zonas, llaves }) => [
    ...zonas.flatMap((z) => z.series.map((s) => ({ etapa: clave, donde: nombreDeLaZona(torneo, clave, z.clave), ids: s.ids, serie: s }))),
    ...llaves.flatMap((l) => l.cruces.filter((c) => c.serie).map((c) => ({ etapa: clave, donde: `${c.ronda}${deLaLlave(l.clave)}`, ids: c.ids, serie: c.serie }))),
  ]).filter((s) => s.ids.includes(equipo.id));
  // En la Copa, la serie contra el rival de la misma zona geográfica también cuenta en la Etapa 2: se muestra una vez.
  const suyas = series.filter((s, i) => series.findIndex((x) => x.serie === s.serie) === i);
  const jugaron = suyas.flatMap((s) => s.serie.jugadores?.[s.ids.indexOf(equipo.id)] ?? []);
  const plantel = equipo.jugadorIds ?? [...new Set(jugaron)];
  const vistas = suyas.map((s) => ({ etapa: TORNEOS_POR_EQUIPOS[torneo].etapas[s.etapa], donde: s.donde, ...e.serie(s.ids, s.serie) }));
  return {
    ...e.equipo(equipo.id), parte: parte.clave && { clave: parte.clave, texto: parte.texto }, lugar: lugarEscrito(torneo, parte, equipo.id), proxima: proximaEscrita(partida, torneo, parte.etapas, equipo.id, e),
    jugadas: vistas.length, ganadas: vistas.filter((s) => s.ganoElTuyo).length, conVos: vistas.filter((s) => s.jugasteVos).length, series: vistas,
    plantel: plantel.map((id) => ({ id, nombre: e.nombre(id), series: jugaron.filter((x) => x === id).length, sosVos: id === usuario.id })).sort((a, b) => b.series - a.series),
  };
}

// ---------------------------------------------------------------------------------------------------

/**
 * @param {{ torneo?: 'liga'|'copa', edicion?: 'actual'|'anterior', categoria?: string }} [parametros] la edición, por defecto, es la de hoy; la categoría (solo en la Liga), la de
 *   su equipo o, si no tiene, la primera
 */
export function vistaDeTorneosPorEquipos(partida, { torneo: pedido, edicion: pedida, categoria } = {}) {
  const torneo = TORNEOS_POR_EQUIPOS[pedido] ? pedido : 'liga';
  const ediciones = edicionesDe(partida, torneo);
  const base = {
    torneos: Object.entries(TORNEOS_POR_EQUIPOS).map(([clave, t]) => ({ clave, texto: TIPOS_EVENTO[t.tipo].nombre })), torneo,
    ediciones: ediciones.map(({ clave, texto, terminada }) => ({ clave, texto, terminada })),
  };
  const edicion = ediciones.find((x) => x.clave === pedida) ?? ediciones[0];
  if (!edicion) return { ...base, edicion: null, tusEquipos: [], motivo: T.sinEdicion, categorias: [], categoria: null, etapas: [], podios: [] };

  const esSuyo = criterioDeSuyo(partida, torneo, edicion);
  const tieneSuyo = (parte) => parte.equipos.some(esSuyo);
  const parte = edicion.partes.find((p) => p.clave === categoria) ?? edicion.partes.find(tieneSuyo) ?? edicion.partes[0];
  const tusEquipos = edicion.partes.flatMap((p) => p.equipos.filter(esSuyo).map((x) => tuEquipo(partida, torneo, p, x, escribir(partida, torneo, edicion, p, esSuyo))));
  const e = escribir(partida, torneo, edicion, parte, esSuyo);
  return {
    ...base, edicion: { clave: edicion.clave, texto: edicion.texto, terminada: edicion.terminada },
    tusEquipos, motivo: tusEquipos.length ? null : motivoSinEquipo(partida, torneo, edicion),
    categorias: torneo === 'liga' ? edicion.partes.map((p) => ({ clave: p.clave, texto: p.texto, equipos: p.equipos.length, esLaTuya: tieneSuyo(p) })) : [], categoria: parte.clave,
    etapas: parte.etapas.map((etapa) => ({
      clave: etapa.clave, texto: TORNEOS_POR_EQUIPOS[torneo].etapas[etapa.clave], estado: etapa.estado, estadoTexto: T.estados[etapa.estado],
      zonas: etapa.zonas.map((z) => zonaVista(torneo, etapa, z, etapa.zonas, e)), llaves: etapa.llaves.filter((l) => l.cruces.length).map((l) => llaveVista(l, e)),
    })),
    podios: parte.podios.map((p) => ({ llave: p.llave && `Llave ${p.llave}`, campeon: e.equipo(p.campeon), subcampeon: e.equipo(p.subcampeon), tercero: e.equipo(p.tercero) })),
  };
}
