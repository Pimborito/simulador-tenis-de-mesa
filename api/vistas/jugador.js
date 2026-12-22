// Los datos de las pantallas del jugador (v0.49): inicio, ficha, la semana con sus franjas, inscripciones, ranking, economía y
// redes. Cada vista lee la partida y devuelve datos simples (textos y montos ya escritos), sin cambiar nada.

import { planDelProfe, plantillaDeArranque, plantillaPropia } from '../../engine/carrera/planDelProfe.js';
import { motivoDeNoPoder } from '../../engine/carrera/semanaDelCentro.js';
import { estaEnMirandela } from '../../engine/internacional/mirandela.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ACTIVIDADES, HOBBIES, DIAS, FRANJAS } from '../../data/actividades.js';
import { OCUPACIONES } from '../../data/carrera.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { GRUPOS_DE_ATRIBUTOS } from '../../data/interfaz.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { juegaFederacion, divisionesPosiblesTmt, divisionTmt } from '../../engine/tmt.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { NOMBRES_DIVISION_TMT } from '../../data/tmt.js';
import { eventosDeLaSemana, todosLosJugadores } from '../../engine/mundo.js';
import { categoriasPosibles } from '../../engine/circuito.js';
import { planVisto } from './planTactico.js';
import { companeroDelUsuario } from '../../engine/carrera/parejaDeDobles.js';
import { seriesConDoblesDeLaSemana } from '../../engine/equipos/convocados.js';
import { opcionesDeInscripcion, doblesDelTorneo } from '../../engine/nacional/torneoAbierto.js';
import { mirarInscripcion } from '../../engine/carrera/inscripciones.js';
import { opcionesDeOcupacion } from '../../engine/carrera/vida.js';
import { puestoEnElRanking } from '../../engine/nacional/rankingNacional.js';
import { rivalesFijos } from '../../engine/carrera/rivales.js';
import { tablaOrdenada } from '../../engine/carreraCampeones.js';
import { puedeRecategorizarse } from '../../engine/carrera/recategorizacion.js';
import { resumenDeRedes } from '../../engine/redes/redes.js';
import { deudaTotal, maximoDePrestamo } from '../../engine/economia/prestamos.js';
import { CAMPAMENTOS } from '../../data/campamentos.js';
import { puedeIrDeCampamento, costoDelCampamento } from '../../engine/carrera/campamento.js';
import { margenDeDeuda } from '../../engine/economia/cuenta.js';
import { precioDeLaActividad } from '../../engine/economia/semanaDelJugador.js';
import { turnosDelUsuario, claveDeTurno } from '../../engine/club/turnos.js';
import { ejerciciosQuePide } from '../jugador.js';
import { estadoDeLimite } from '../../engine/progresion.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { LIMITES } from '../../data/limites.js';
import { consejosDeLaSemana } from '../../engine/carrera/consejos.js';
import { consejoPublico } from './consejos.js';
import { nombreDeCategoria, textoDeCategoriaNacional, categoriaDelTorneoJugado } from './categorias.js';
import { redondear, pesosEnPantalla, fechaDeLaSemana, diaDelEvento, partirNombre, nombreDelEjercicio } from './comun.js';

const DIA_ESCRITO = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo' };
const FRANJA_ESCRITA = { manana: 'Mañana', tarde: 'Tarde', noche: 'Noche' };

/** El estado físico y anímico en números redondos. */
function estadoDelUsuario(u) {
  const { energia, animo, estres, cansancio, ritmo, lesion, volviendo } = u.estado;
  return {
    energia: redondear(energia), animo: redondear(animo), estres: redondear(estres), cansancio: redondear(cansancio), ritmo: redondear(ritmo),
    lesion: lesion ? { zona: lesion.zona, gravedad: lesion.gravedad, semanasRestantes: lesion.semanasRestantes } : null,
    volviendo: volviendo ? { semanasRestantes: volviendo.semanasRestantes } : null,
    // Las semanas que le quedan de protección contra lesiones por la última sesión de kinesiología y de nutricionista (0 si no tiene).
    proteccion: { kine: Math.max(0, u.estado.kine ?? 0), nutri: Math.max(0, u.estado.nutri ?? 0) },
  };
}

export function vistaDeInicioJugador(partida) {
  const { usuario, mundo, economia } = partida;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  const fecha = fechaDeLaSemana(mundo);
  const ocupacion = usuario.vida?.ocupacion ?? 'escuela';
  return {
    fecha: fecha.texto, persona: { ...partirNombre(usuario.nombre), completo: usuario.nombre, edad: usuario.edad, sexo: usuario.sexo, estilo: usuario.estilo },
    club: club?.nombre ?? '—', ocupacion: OCUPACIONES[ocupacion]?.nombre ?? ocupacion, nivel: redondear(nivelGeneral(usuario)),
    estado: estadoDelUsuario(usuario),
    // Lo que el profe aconseja esta semana (el detalle está en la pantalla `consejos`).
    consejosDelProfe: consejosDeLaSemana(partida).consejos.map(consejoPublico),
    federacion: juegaFederacion(usuario) ? { division: usuario.federacion.division, puntos: redondear(usuario.federacion.puntosPublicados) } : null,
    tmt: usuario.tmt?.rating != null ? { rating: redondear(usuario.tmt.rating), division: divisionTmt(usuario.tmt.rating), divisionTexto: NOMBRES_DIVISION_TMT[divisionTmt(usuario.tmt.rating)] ?? null, torneos: usuario.tmt.torneos } : null,
    saldo: pesosEnPantalla(economia.saldo), enAjuste: Boolean(economia.enAjuste),
    competenciasDeLaSemana: eventosDeLaSemana(mundo).filter((e) => TIPOS_EVENTO[e.tipo]?.implementado).map((e) => ({ tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo].nombre, dia: diaDelEvento(e), detalle: e.detalle })),
    avisos: [
      ...(usuario.estado.lesion ? [{ urgente: true, titulo: `Lesión: ${usuario.estado.lesion.zona}`, detalle: `Quedan ${usuario.estado.lesion.semanasRestantes} semanas` }] : []),
      ...(usuario.estado.estres >= 75 ? [{ urgente: true, titulo: 'Estrés al límite', detalle: 'Conviene descansar o ver al psicólogo' }] : []),
      ...(opcionesDeOcupacion(usuario) ? [{ urgente: false, titulo: 'Tenés que elegir a qué dedicarte', detalle: 'Se contesta cuando aparece' }] : []),
      ...(puedeRecategorizarse(usuario) ? [{ urgente: false, titulo: 'Podés pedir la recategorización', detalle: 'Por los años sin jugar' }] : []),
    ],
  };
}

export function vistaDeFichaJugador(partida) {
  const { usuario } = partida;
  return {
    nombre: usuario.nombre, edad: usuario.edad, sexo: usuario.sexo, estilo: usuario.estilo, mano: usuario.mano, nivel: redondear(nivelGeneral(usuario)),
    grupos: GRUPOS_DE_ATRIBUTOS.map(([categoria, nombre]) => ({
      nombre,
      atributos: Object.entries(ATRIBUTOS).filter(([, a]) => a.categoria === categoria).map(([clave, a]) => ({ clave, nombre: a.nombre, valor: redondear(usuario.atributos[clave]), techo: redondear(usuario.techos?.[clave] ?? usuario.atributos[clave]) })),
    })),
    estado: estadoDelUsuario(usuario),
    partidos: { jugados: usuario.historial.partidosJugados, ganados: usuario.historial.partidosGanados },
    lesiones: usuario.historial.lesiones, titulosNacionales: usuario.historial.titulosNacionales,
    seguidores: usuario.seguidores ?? 0,
    reputacion: { local: Math.round(usuario.reputacion.valores.local * 10) / 10, nacional: Math.round(usuario.reputacion.valores.nacional * 10) / 10, internacional: Math.round(usuario.reputacion.valores.internacional * 10) / 10 },
    carrera: { anios: partidaCarrera(partida) },
  };
}

const partidaCarrera = (partida) => partida.carrera.anios.slice(-10).map((a) => ({ anio: a.anio, edad: a.edad, ...a })).map(({ anio, edad }) => ({ anio, edad }));

/** La ocupación del jugador y las franjas que le ocupa. */
function ocupacionDe(usuario) {
  const ocupacion = usuario.vida?.ocupacion ?? 'escuela';
  return { ocupacion, fijas: OCUPACIONES[ocupacion]?.franjas ?? {} };
}

/** Los 7 días con sus franjas: qué actividad hay en cada una, su texto, si es fija y si es un turno del club. */
export function vistaDeLosDias(partida, plantilla, { turnos = turnosDelUsuario(partida.mundo, partida.usuario), delCentro = null } = {}) {
  const { ocupacion, fijas } = ocupacionDe(partida.usuario);
  const clavesDeTurnos = new Set((turnos ?? []).map((t) => claveDeTurno(t.dia, t.franja)));
  return DIAS.map((dia) => ({
    dia, nombre: DIA_ESCRITO[dia],
    franjas: FRANJAS.map((franja) => {
      const deLaOcupacion = !delCentro && (fijas[franja] ?? []).includes(dia);
      const fija = deLaOcupacion || Boolean(delCentro?.includes(`${dia}:${franja}`));
      // Una franja de la ocupación es siempre de ella (el motor la pone así al jugar la semana, aunque la plantilla guardada diga otra cosa).
      const a = deLaOcupacion ? { tipo: ocupacion } : plantilla?.[dia]?.[franja] ?? { tipo: 'libre' };
      const texto = deLaOcupacion ? OCUPACIONES[ocupacion].nombre : a.tipo === 'hobby' ? HOBBIES[a.hobby]?.nombre ?? 'Hobby' : ACTIVIDADES[a.tipo]?.nombre ?? a.tipo;
      return { franja, nombre: FRANJA_ESCRITA[franja], ...(turnos ? { turnoDelClub: clavesDeTurnos.has(claveDeTurno(dia, franja)) } : {}), actividad: { tipo: a.tipo, ...(a.hobby ? { hobby: a.hobby } : {}), ...(a.intensidad ? { intensidad: a.intensidad } : {}), ...(a.ejercicios?.length ? { ejercicios: [...a.ejercicios] } : {}) }, texto, fija };
    }),
  }));
}

/**
 * La semana: cada franja con lo que hay (la plantilla decidida o la actual) y el catálogo de lo que se puede poner en cada una.
 * `fija: true` es una franja que ocupa la ocupación (escuela, facultad, trabajo): no se cambia.
 */
export function vistaDePlantilla(partida, decisiones = {}) {
  const { usuario } = partida;
  // En Mirandela (v0.82) los turnos los pone el centro: esas franjas son fijas y se arma con las propias del jugador.
  const centro = estaEnMirandela(partida.mundo, usuario) ? planDelProfe(partida, decisiones.plantilla ?? plantillaPropia(partida)) : null;
  const plantilla = centro?.plantilla ?? decisiones.plantilla ?? plantillaDeArranque(partida);
  const { ocupacion, fijas } = ocupacionDe(usuario);
  const profe = partida.profesDeClases.includes('propio');
  // Lo que cuesta cada franja de una actividad paga (v0.74.0), con los mismos precios y la misma inflación con que se asienta la semana; null si es gratis.
  const costoDe = (clave, hobby = null) => {
    const pesos = precioDeLaActividad(partida.economia, clave, hobby);
    return pesos === null ? null : { valor: Math.round(pesos), texto: pesosEnPantalla(pesos) };
  };
  // Los turnos del club del usuario (v0.75): solo en ellos se puede poner `club`. null si no hay restricción (sin club en el mundo o en Europa).
  const turnos = turnosDelUsuario(partida.mundo, usuario);
  const catalogo = [
    ...Object.entries(ACTIVIDADES)
      .filter(([clave, a]) => !['obligacion'].includes(a.tipo) && (a.edadMinima ?? 0) <= usuario.edad && (clave !== 'clase' || profe) && clave !== 'viaje' && clave !== 'manoEnElClub' && clave !== 'campamento' && !(centro && motivoDeNoPoder(usuario, clave)))
      .map(([clave, a]) => ({ tipo: clave, nombre: a.nombre, categoria: a.tipo, costo: costoDe(clave), ...(ejerciciosQuePide(clave, usuario.edad) ? { pideEjercicios: conLimites(ejerciciosQuePide(clave, usuario.edad), usuario) } : {}), ...(['club', 'fisico', 'porCuenta', 'clase'].includes(clave) ? { intensidades: ['suave', 'normal', 'fuerte'] } : {}), ...(clave === 'club' && turnos ? { soloEnTurnos: true } : {}) })),
    ...Object.entries(HOBBIES).map(([clave, h]) => ({ tipo: 'hobby', hobby: clave, nombre: h.nombre, categoria: 'hobby', costo: costoDe('hobby', clave) })),
  ];
  return {
    ocupacion: OCUPACIONES[ocupacion]?.nombre ?? ocupacion,
    cambiada: Boolean(decisiones.plantilla),
    club: turnos ? vistaDeLosTurnos(partida, turnos, fijas, plantilla) : null,
    dias: vistaDeLosDias(partida, plantilla, { turnos, delCentro: centro?.delCentro }),
    enElCentro: Boolean(centro),
    armaElProfe: Boolean(usuario.semanaDelProfe && !centro),
    catalogo,
    pedidoAlProfe: usuario.pedidoAlProfe ?? null,
    campamento: vistaDeCampamento(partida, decisiones),
  };
}

/**
 * Los turnos del club del usuario (v0.75): cada uno con si lo ocupa la escuela, el trabajo o la facultad (`ocupado`), y si hoy hay una sesión del club puesta (`puesto`).
 * Los turnos de un club no se guardan: salen de su id, salvo que su dueño los haya elegido.
 */
function vistaDeLosTurnos(partida, turnos, fijas, plantilla) {
  const { usuario, mundo } = partida;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  return {
    id: club.id, nombre: club.nombre, eligidosPorElDueno: Boolean(club.turnos),
    turnos: turnos.map(({ dia, franja }) => ({
      dia, nombre: DIA_ESCRITO[dia], franja, nombreFranja: FRANJA_ESCRITA[franja],
      ocupado: (fijas[franja] ?? []).includes(dia), puesto: plantilla?.[dia]?.[franja]?.tipo === 'club',
    })),
  };
}

/**
 * Los campamentos (v0.55): los tres tipos con su costo, si puede ir esta semana (y si no, por qué) y cuál eligió. Ocupa la semana entera:
 * las mañanas y las tardes de lunes a viernes, y no deja jugar torneos individuales.
 */
export function vistaDeCampamento(partida, decisiones = {}) {
  const { usuario, economia } = partida;
  const elegido = decisiones.campamento ?? null;
  return {
    elegido,
    ultimo: usuario.ultimoCampamento ? { tipo: usuario.ultimoCampamento.tipo, anio: usuario.ultimoCampamento.anio, semana: usuario.ultimoCampamento.semana } : null,
    semanasEntreCampamentos: CAMPAMENTOS.semanasEntreCampamentos,
    tipos: Object.entries(CAMPAMENTOS.tipos).map(([clave, t]) => {
      const r = puedeIrDeCampamento(partida, clave);
      const costo = costoDelCampamento(economia, clave);
      return { clave, nombre: t.nombre, descripcion: t.descripcion, costo: Math.round(costo), texto: pesosEnPantalla(costo), puede: r.ok, ...(r.ok ? {} : { motivo: r.motivo }), alcanza: economia.saldo >= costo };
    }),
  };
}

/**
 * El dobles de un torneo abierto con las categorías individuales ya elegidas: { disponible, categoria, motivo, elegido, pareja }, o null si no tiene (v0.85.0).
 * `pareja` (v0.88.0): su compañero elegido, o null si se la arma el torneo.
 */
function doblesParaAnotarse(partida, tipo, eleccion) {
  const { usuario, mundo: { semana } } = partida;
  const companero = companeroDelUsuario(partida);
  const dobles = doblesDelTorneo(usuario, semana, tipo, eleccion?.categorias);
  return dobles && {
    disponible: Boolean(dobles.clave), categoria: dobles.clave && { clave: dobles.clave, texto: dobles.nombre },
    motivo: dobles.motivo, elegido: Boolean(eleccion?.dobles), pareja: companero && { id: companero.id, nombre: companero.nombre },
  };
}

/** El dobles de las series de equipos de la semana, que se le pide al capitán: { disponible, motivo, series: [{ clave, nombre }], pedido } (v0.87.0). */
function doblesDeEquipo({ mundo, usuario }, decisiones) {
  const series = seriesConDoblesDeLaSemana(mundo, usuario);
  return { disponible: series.length > 0, motivo: series.length ? null : 'Esta semana tu equipo no tiene series con dobles', series, pedido: Boolean(decisiones.pideElDobles) };
}

// Los torneos del calendario a los que se anota cada uno por su cuenta (los TMT van aparte: los arman los clubes).
const TORNEOS_CON_INSCRIPCION = new Set(['superSerieTC', 'superSerieMenores', 'superSerieMaxi', 'grandSlam', 'interescuelas', ...Object.keys(TORNEOS_ABIERTOS)]);

/** Lo propio de cada torneo: las categorías que puede elegir y, según el tipo, la división, el máximo y el dobles. */
function opcionesDelTorneo(partida, tipo, eleccion) {
  const { usuario, mundo } = partida;
  const conTexto = (claves) => claves.map((c) => ({ clave: c, texto: nombreDeCategoria(c) }));
  if (TORNEOS_ABIERTOS[tipo]) {
    const op = opcionesDeInscripcion(usuario, mundo.semana, TORNEOS_ABIERTOS[tipo]);
    const claves = [op.propia, ...op.superiores, op.inferior, op.sub23 ? 'sub23' : null, 'tc'].filter(Boolean);
    return { categorias: conTexto(claves), maximo: op.maximo, dobles: doblesParaAnotarse(partida, tipo, eleccion) };
  }
  if (tipo === 'grandSlam' || tipo === 'interescuelas') return { categorias: [] };
  const { division } = usuario.federacion ?? {};
  return { categorias: conTexto(categoriasPosibles(tipo, usuario, mundo.semana)), puedeSubirDeDivision: tipo === 'superSerieTC', ...(tipo === 'superSerieTC' && division ? { division: { clave: division, texto: NOMBRES_DIVISION[division] } } : {}) };
}

/** Lo que sale un torneo y si se puede anotar (`mirarInscripcion` de engine/carrera/inscripciones.js), escrito para la pantalla. */
function condicionesDeInscripcion(partida, decisiones, tipo, valor) {
  const { costo, alcanza, motivo, advertencia } = mirarInscripcion(partida, decisiones, tipo, valor);
  return { costo: { valor: Math.round(costo), texto: pesosEnPantalla(costo) }, alcanza, puedeAnotarse: !motivo, motivo, advertencia };
}

/**
 * Los torneos de la semana, con lo que sale cada uno, si el jugador se puede anotar (y si no, por qué), las opciones que tiene y lo que ya decidió. Están todos, también
 * los que no puede jugar (v0.94.0).
 * La clave del evento es el tipo (`superSerieTC`, `regionalAbierto`...), con la sede si esa semana hay dos del mismo (`regionalAbierto:astm`), y `tmt:<id>` para los torneos
 * TMT del fin de semana.
 */
export function vistaDeInscripciones(partida, decisiones = {}) {
  const { usuario, mundo } = partida;
  const puestas = decisiones.inscripciones ?? {};
  const torneos = [];
  const eventos = eventosDeLaSemana(mundo).filter((e) => TORNEOS_CON_INSCRIPCION.has(e.tipo));
  for (const e of eventos) {
    const repetido = eventos.filter((x) => x.tipo === e.tipo).length > 1;
    const suya = puestas[e.tipo] && (!puestas[e.tipo].sede || puestas[e.tipo].sede === e.sede) ? puestas[e.tipo] : null;
    const opciones = opcionesDelTorneo(partida, e.tipo, suya);
    torneos.push({
      clave: repetido ? `${e.tipo}:${e.sede}` : e.tipo, tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo].nombre, dia: diaDelEvento(e), detalle: e.detalle, sede: e.sede ? { clave: e.sede, texto: e.detalle } : null,
      inscripto: Boolean(suya), eleccion: suya, ...opciones, ...condicionesDeInscripcion(partida, decisiones, e.tipo, suya ?? { categorias: opciones.categorias.slice(0, 1).map((c) => c.clave) }),
    });
  }
  if (usuario.tmt?.perfil) {
    const categorias = divisionesPosiblesTmt(usuario).posibles.map((c) => ({ clave: c, texto: NOMBRES_DIVISION_TMT[c] ?? c }));
    for (const t of mundo.tmt.proximos) {
      const suya = puestas.tmt?.torneoId === t.id ? puestas.tmt : null;
      torneos.push({
        clave: `tmt:${t.id}`, tipo: 'tmt', nombre: t.nombre, dia: 'Fin de semana', detalle: t.divisionAltaAlMejorDe5 ? 'La división alta se juega al mejor de 5' : '', sede: null,
        inscripto: Boolean(suya), eleccion: suya, categorias, ...condicionesDeInscripcion(partida, decisiones, 'tmt', suya ?? true), torneoId: t.id,
      });
    }
  }
  return { semana: mundo.semana, federado: juegaFederacion(usuario), torneos, anotados: torneos.filter((t) => t.inscripto).length, doblesDeEquipo: doblesDeEquipo(partida, decisiones) };
}

/** Las categorías del Ranking Nacional (FATM) en las que figura el jugador (la de Todo Competidor y las que le sumaron resultados), con su puesto. */
function rankingNacionalDelJugador(partida) {
  const { usuario, mundo } = partida;
  const estado = mundo.rankingNacional;
  const claves = new Set([`tc-${usuario.sexo}`]);
  for (const r of estado.resultados) if (r.participante === usuario.id) claves.add(r.categoria);
  const op = { edadDe: (id) => (id === usuario.id ? usuario.edad : undefined), semana: mundo.semana };
  return [...claves].map((categoria) => {
    const lugar = puestoEnElRanking(estado, categoria, usuario.id, op);
    return lugar ? { categoria, texto: textoDeCategoriaNacional(categoria), puesto: lugar.puesto, total: lugar.total, deCuantos: (estado.tablas[categoria] ?? []).length } : null;
  }).filter(Boolean).sort((a, b) => a.puesto - b.puesto);
}

/**
 * La Carrera de Campeones de la temporada (FeTeMBA): las tablas en las que ya sumó puntos, con su puesto y los primeros (los de las categorías
 * por edad y los de Honor clasifican al Campeonato Argentino). `cerrada` es la de la temporada anterior, con su puesto final.
 */
function carreraDeCampeonesDelJugador(partida) {
  const { usuario, mundo } = partida;
  const nombres = new Map(mundo.jugadores.map((j) => [j.id, j.nombre]));
  nombres.set(usuario.id, usuario.nombre);
  const textoDeLaTabla = (clave) => (clave === 'honor' ? 'División de Honor' : textoDeCategoriaNacional(clave));
  const tablas = Object.keys(mundo.carreraCampeones.tablas).map((clave) => {
    const orden = tablaOrdenada(mundo.carreraCampeones, clave);
    const puesto = orden.findIndex((f) => f.id === usuario.id) + 1;
    if (!puesto) return null;
    const fila = (f, i) => ({ puesto: i + 1, nombre: nombres.get(f.id) ?? '—', puntos: f.puntos, esVos: f.id === usuario.id });
    return { clave, texto: textoDeLaTabla(clave), torneos: mundo.carreraCampeones.tablas[clave].torneos, puesto, deCuantos: orden.length, puntos: orden[puesto - 1].puntos, primeros: orden.slice(0, 5).map(fila) };
  }).filter(Boolean).sort((a, b) => a.puesto - b.puesto);
  const anterior = mundo.carrerasCerradas.at(-1);
  const cerrada = anterior ? Object.entries(anterior.categorias).map(([clave, ids]) => {
    const puesto = ids.indexOf(usuario.id) + 1;
    return puesto ? { clave, texto: textoDeLaTabla(clave), puesto } : null;
  }).filter(Boolean) : [];
  return { temporada: mundo.carreraCampeones.temporada, tablas, anterior: anterior ? { temporada: anterior.temporada, puestos: cerrada } : null };
}

/** Los torneos que ganó el usuario entre los últimos que guarda el mundo (los 600 más recientes de todo el mundo, no su lista completa). */
function titulosRecientesDelJugador(partida) {
  const { usuario, mundo } = partida;
  return mundo.torneosJugados.filter((t) => t.campeonId === usuario.id).map((t) => ({ nombre: t.nombre, anio: t.anio, semana: t.semana })).reverse();
}

/** Los rivales fijos del jugador (los que más veces se cruzó y con los que está parejo). */
function rivalesDelJugador(usuario) {
  return rivalesFijos(usuario).map((r) => ({ id: r.id, nombre: r.nombre, partidos: r.partidos, ganados: r.ganados, perdidos: r.partidos - r.ganados, ajustados: r.ajustados }));
}

/** El ranking de la federación en la división del jugador (los de arriba, los de alrededor y su lugar) y el rating del TMT. */
export function vistaDeRanking(partida) {
  const { usuario, mundo } = partida;
  const division = usuario.federacion.division;
  const lista = [...mundo.jugadores.filter((j) => !j.retirado && j.sexo === usuario.sexo && j.federacion.division === division && !j.federacion.inactivo), usuario]
    .sort((a, b) => b.federacion.puntosPublicados - a.federacion.puntosPublicados);
  const posicion = lista.findIndex((j) => j.id === usuario.id) + 1;
  const fila = (j, i) => ({ posicion: i + 1, nombre: j.nombre, puntos: redondear(j.federacion.puntosPublicados), esVos: j.id === usuario.id });
  const desde = Math.max(0, Math.min(posicion - 4, lista.length - 7));
  return {
    division, federado: juegaFederacion(usuario), puntos: redondear(usuario.federacion.puntosPublicados), posicionEnLaDivision: posicion, deCuantos: lista.length,
    primeros: lista.slice(0, 5).map(fila), alrededor: lista.slice(desde, desde + 7).map((j, i) => fila(j, desde + i)),
    tmt: usuario.tmt?.rating != null ? { rating: redondear(usuario.tmt.rating), division: divisionTmt(usuario.tmt.rating), divisionTexto: NOMBRES_DIVISION_TMT[divisionTmt(usuario.tmt.rating)] ?? null, torneos: usuario.tmt.torneos } : null,
    nacional: rankingNacionalDelJugador(partida),
    rivales: rivalesDelJugador(usuario),
    carreraDeCampeones: carreraDeCampeonesDelJugador(partida),
    titulosRecientes: titulosRecientesDelJugador(partida),
  };
}

export const lineas = (objeto) => Object.entries(objeto ?? {}).map(([clave, monto]) => ({ clave, texto: textoDeConcepto(clave), monto: pesosEnPantalla(monto), valor: Math.round(monto) }));
const CONCEPTOS = {
  aporteFamiliar: 'Aporte de la familia', premios: 'Premios', sueldo: 'Sueldo', clases: 'Clases', reventa: 'Reventa de material', sponsors: 'Marcas', changas: 'Changas',
  cuotaDelClub: 'Cuota del club', material: 'Material', viajes: 'Viajes', clasesParticulares: 'Clases particulares', inscripciones: 'Inscripciones', salidas: 'Salidas con amigos',
  vida: 'Vida diaria', cuotasDePrestamo: 'Cuotas de préstamos', kinesiologia: 'Kinesiología', preparador: 'Preparador físico',
  campamento: 'Campamento', nutricionista: 'Nutricionista', psicologo: 'Psicólogo',
};
const textoDeConcepto = (clave) => CONCEPTOS[clave] ?? clave.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** La plata del usuario: saldo, lo de la semana y del año, deudas y lo que puede pedir prestado. */
export function vistaDeEconomia(partida) {
  const { economia, usuario } = partida;
  return {
    saldo: pesosEnPantalla(economia.saldo), saldoNumero: Math.round(economia.saldo), enAjuste: Boolean(economia.enAjuste),
    deuda: pesosEnPantalla(deudaTotal(economia)), margenDeDeuda: pesosEnPantalla(margenDeDeuda(economia)),
    familia: { tipo: economia.familia?.tipo ?? null, ayudaDisponible: pesosEnPantalla(economia.familia?.ayudaDisponible ?? 0) },
    semana: { ingresos: lineas(economia.semana?.ingresos), gastos: lineas(economia.semana?.gastos) },
    anio: { ingresos: lineas(economia.anual?.ingresos), gastos: lineas(economia.anual?.gastos) },
    prestamos: (economia.prestamos ?? []).map((p) => ({ origen: p.origen, restante: pesosEnPantalla(p.restante ?? p.saldo ?? 0) })),
    puedePedir: ['familia', 'banco'].map((origen) => ({ origen, maximo: Math.round(maximoDePrestamo(economia, origen, usuario.edad)), texto: pesosEnPantalla(maximoDePrestamo(economia, origen, usuario.edad)) })),
  };
}

/**
 * La evolución de la plata (v0.65.0): el saldo y lo que entró y salió en cada una de las últimas semanas (hasta 104, de la más vieja a la más nueva)
 * y, por año ya cerrado, el total por concepto. `semanas` pide cuántas de las últimas (todas por defecto). Los montos van como `{ valor, texto }`;
 * `real` es el saldo en pesos de 2026 (para comparar entre años con inflación). Las partidas de antes de la v0.65.0 arrancan sin historia semanal.
 */
export function vistaDeHistorialDeEconomia(partida, { semanas = null } = {}) {
  const { economia } = partida;
  const todas = economia.historial ?? [];
  const cuantas = semanas == null ? todas.length : Math.max(0, Math.min(todas.length, Math.round(Number(semanas) || 0)));
  const monto = (valor) => ({ valor, texto: pesosEnPantalla(valor) });
  const ultimas = todas.slice(todas.length - cuantas);
  const vista = (s) => ({
    anio: s.anio, semana: s.semana, saldo: monto(s.saldo), ingresos: monto(s.ingresos), gastos: monto(s.gastos), neto: monto(s.ingresos - s.gastos),
    real: monto(Math.round(s.saldo / s.indice)),
  });
  const neto = (s) => s.ingresos - s.gastos;
  const mejor = ultimas.reduce((m, s) => (!m || neto(s) > neto(m) ? s : m), null);
  const peor = ultimas.reduce((m, s) => (!m || neto(s) < neto(m) ? s : m), null);
  return {
    semanas: ultimas.map(vista),
    mejorSemana: mejor ? vista(mejor) : null,
    peorSemana: peor ? vista(peor) : null,
    anios: (economia.anios ?? []).map((a) => ({
      anio: a.anio, saldo: monto(a.saldo), ingresos: lineas(a.ingresos), gastos: lineas(a.gastos),
      totalIngresos: monto(Math.round(Object.values(a.ingresos).reduce((s, m) => s + m, 0))), totalGastos: monto(Math.round(Object.values(a.gastos).reduce((s, m) => s + m, 0))),
    })),
  };
}

/** Las redes sociales y las marcas. */
export function vistaDeRedesJugador(partida) {
  const { redes } = partida;
  return {
    ...resumenDeRedes(partida),
    contratosVigentes: redes.contratos.map((c) => ({ id: c.id, marca: c.marca, escalon: c.escalon, pagoSemanal: pesosEnPantalla(c.pagoSemanal), publicacionesPedidas: c.publicaciones })),
    ofertas: redes.ofertas.map((o) => ({ id: o.id, marca: o.marca, pagoSemanal: pesosEnPantalla(o.pagoSemanal), semanas: o.semanas, publicaciones: o.publicaciones })),
  };
}

const NOMBRES_DE_TIPO_DE_TORNEO = {
  superSerie: 'Super Serie', grandSlam: 'Grand Slam', tmt: 'TMT', interescuelas: 'Interescuelas', abierto: 'Abierto', nacional: 'Campeonato Argentino',
  wtt: 'WTT', continental: 'Continental', selectivo: 'Selectivo de la Selección', ligaEuropa: 'Liga de Europa', ligaSerie: 'Serie de la Liga', copaSerie: 'Serie de la Copa', liga: 'Liga de equipos', copa: 'Copa de clubes',
};
const TEXTO_DEL_ESTADO_DEL_DIA = { malo: 'Día malo', normal: 'Día normal', inspirado: 'Día inspirado' };
const TEXTO_DEL_MOTIVO_OMITIDO = { lesion: 'Lesionado: la franja pasó a descanso', sinProfe: 'El profe ya no puede darle la clase', edad: 'Todavía no tiene la edad mínima' };

/**
 * Lo que pasó en el entrenamiento de la última semana jugada (v0.67.0): cada sesión realizada (una por franja, aunque haya dos el mismo día)
 * con su estado del día (`malo`, `normal` o `inspirado`), sus ejercicios y lo que ganó en cada atributo; las franjas de entrenamiento que
 * no se hicieron (`omitidas`, con su motivo: lesión, sin profe o sin la edad) y lo ajustado de su plantilla; y el pedido al profe. Es lo que
 * calculó el motor, sin recalcular ni agregar nada oculto: las ganancias son las de los atributos que ya muestra la ficha. `null` si todavía no jugó
 * ninguna semana o la partida es anterior a la v0.67.0. Cada sesión trae un `id` estable (año, semana, día y franja) para no repetir escenas.
 */
export function vistaDelEntrenamientoDeLaSemana(partida) {
  return vistaDeUnEntrenamiento(partida.ultimaSemana?.entrenamiento);
}

/**
 * El estado de un atributo frente a su límite (v0.76), sin el techo: `estado` (`conMargen`, `gananciaMinima`, `limiteTemporal` o `limiteDefinitivo`) y su texto.
 * Con `ganancia` (la de una sesión ya hecha) dice además si no subió por el límite: `sinGananciaPorLimite`.
 */
function vistaDeUnLimite(clave, estado, ganancia = null) {
  return {
    atributo: clave, nombre: ATRIBUTOS[clave]?.nombre ?? clave, estado, estadoTexto: LIMITES.textos[estado],
    ...(ganancia == null ? {} : { sinGananciaPorLimite: Math.round(ganancia * 1000) === 0 && estado !== 'conMargen' }),
  };
}

/** Las opciones de ejercicio con el estado de cada atributo que entrenan y si alguno todavía tiene margen (`conMargen`: alguno sube con una sesión normal). */
function conLimites(pide, jugador) {
  return {
    ...pide,
    opciones: pide.opciones.map((o) => {
      const atributos = Object.entries(EJERCICIOS[o.clave].atributos).map(([clave, peso]) => vistaDeUnLimite(clave, estadoDeLimite(jugador, clave, peso)));
      return { ...o, atributos, conMargen: atributos.some((a) => a.estado === 'conMargen') };
    }),
  };
}

/** Lo que subió en cada atributo, con su nombre y redondeado a milésimas recién acá. */
const vistaDeGanancias = (ganancias) => Object.entries(ganancias).filter(([, g]) => g > 0)
  .map(([clave, g]) => ({ atributo: clave, nombre: ATRIBUTOS[clave]?.nombre ?? clave, valor: Math.round(g * 1000) / 1000 }));

/**
 * Lo que ganó en toda la semana (v0.80.1): por atributo y, aparte, por tipo de sesión en el orden en que aparecen. Suma las ganancias
 * exactas de cada sesión y redondea al final, así que puede diferir en milésimas de sumar las sesiones ya redondeadas.
 */
function vistaDelAcumulado(sesiones) {
  const sumar = (lista) => {
    const total = {};
    for (const s of lista) for (const [clave, g] of Object.entries(s.ganancias)) total[clave] = (total[clave] ?? 0) + g;
    return vistaDeGanancias(total);
  };
  const tipos = [...new Set(sesiones.map((s) => s.tipo))];
  return {
    ganancias: sumar(sesiones),
    porTipo: tipos.map((tipo) => {
      const suyas = sesiones.filter((s) => s.tipo === tipo);
      return { tipo, tipoTexto: ACTIVIDADES[tipo]?.nombre ?? tipo, sesiones: suyas.length, ganancias: sumar(suyas) };
    }),
  };
}

/** La misma vista a partir del resumen de una semana (`resumenDelEntrenamiento`): la usa también el freno del partido en vivo (v0.67.1). */
export function vistaDeUnEntrenamiento(e) {
  if (!e) return { semana: null, sesiones: [], acumulado: vistaDelAcumulado([]), omitidas: [], ajustes: [], pedido: null };
  const texto = (tipo) => ACTIVIDADES[tipo]?.nombre ?? tipo;
  const idDe = (x) => `${e.anio}-${e.semana}-${x.dia}-${x.franja}`;
  return {
    semana: { anio: e.anio, semana: e.semana },
    sesiones: e.sesiones.map((s) => ({
      id: idDe(s), dia: s.dia, franja: s.franja, tipo: s.tipo, tipoTexto: texto(s.tipo),
      ejercicios: s.ejercicios.map((x) => ({ id: x, nombre: nombreDelEjercicio(x) })),
      estadoDia: s.estadoDia, estadoDiaTexto: TEXTO_DEL_ESTADO_DEL_DIA[s.estadoDia] ?? s.estadoDia,
      ganancias: vistaDeGanancias(s.ganancias),
      limites: Object.entries(s.limites ?? {}).map(([clave, estado]) => vistaDeUnLimite(clave, estado, s.ganancias[clave] ?? 0)),
    })),
    acumulado: vistaDelAcumulado(e.sesiones),
    omitidas: e.omitidas.map((o) => ({ id: idDe(o), dia: o.dia, franja: o.franja, tipo: o.tipo, tipoTexto: texto(o.tipo), motivo: o.motivo, motivoTexto: TEXTO_DEL_MOTIVO_OMITIDO[o.motivo] ?? o.motivo })),
    ajustes: e.ajustes.map((a) => ({ dia: a.dia, franja: a.franja, motivo: a.motivo })),
    pedido: e.pedido ? { ejercicio: { id: e.pedido.ejercicio, nombre: nombreDelEjercicio(e.pedido.ejercicio) }, aceptado: e.pedido.aceptado } : null,
  };
}

const TEXTO_DE_NIVEL = { 1: 'Campeón', 2: 'Finalista', 3: 'Semifinal', 4: 'Cuartos de final', 5: 'Octavos de final' };
const textoDeNivel = (fila) => (fila.serie ? (fila.serie.ganada ? 'Serie ganada' : 'Serie perdida') : fila.wo ? 'W.O.' : fila.nivel == null ? 'Sin dato' : TEXTO_DE_NIVEL[fila.nivel] ?? `Ronda de ${2 ** (fila.nivel - 1)}`);

/** El podio de la Liga y de la Copa se guardaba con la división de nombre ('octava') antes de la v0.94.0. */
const nombreDelTorneoJugado = (f) => (['liga', 'copa'].includes(f.tipo) ? NOMBRES_DE_TIPO_DE_TORNEO[f.tipo] : f.nombre);

/**
 * Quién es cada uno en los partidos del historial: sus rivales de singles salen de `usuario.cruces`; los demás, de lo que guardó la fila (`anotarNombres`) y, en las filas
 * de antes de la v0.94.0, del mundo de hoy. null si esa persona ya no está.
 */
function nombresDelHistorial({ usuario, mundo }) {
  let delMundo = null;
  const enElMundo = (id) => (delMundo ??= new Map(todosLosJugadores(mundo).map((j) => [j.id, j.nombre]))).get(id) ?? null;
  return (id, fila) => usuario?.cruces?.[id]?.nombre ?? fila.nombres?.[id] ?? enElMundo(id);
}

/**
 * Todos los torneos que jugó el usuario en su vida de jugador (v0.57), del más nuevo al más viejo, con filtro por año y tipo y paginado
 * (`anio`, `tipoDeTorneo` (porque `tipo` ya es el del mensaje), `rivalId` (solo los torneos donde jugó contra ese rival), `pagina` desde 1, `porPagina`, 30 por defecto). El resumen es de toda la carrera (con el filtro de año, tipo y rival).
 * Cada torneo trae sus `partidos` (v0.64.2; sin ellos si pasaron más de 10 años o si el torneo es de antes de esa versión): con `rivalId` quedan solo los de ese rival.
 * Los partidos de dobles y mixto (v0.66.0) traen `modalidad` ('dobles' o 'mixto'), `companero` y `rivales` (los dos) en vez de `rival`.
 * `plan` (v0.90.0) es el plan táctico con que lo jugó: el de base o el que eligió en vivo; null si no tenía ninguno.
 * Desde la v0.66.1 incluye los selectivos de la Selección y cada serie de las ligas de Europa (con `serie`). De la Liga y la Copa solo figura el podio.
 */
export function vistaDeTorneosJugados(partida, { anio = null, tipoDeTorneo = null, rivalId = null, pagina = 1, porPagina = 30 } = {}) {
  const todos = partida.carrera.torneos ?? [];
  const nombreDe = nombresDelHistorial(partida);
  const esContra = (x) => (x.rivalIds ? x.rivalIds.includes(rivalId) : x.rivalId === rivalId);
  const filtrados = todos.filter((f) => (anio == null || f.anio === Number(anio)) && (!tipoDeTorneo || f.tipo === tipoDeTorneo) && (rivalId == null || f.partidos?.some(esContra)));
  const partidoVisto = (x, jugadorVisto) => ({ ronda: x.ronda, modalidad: x.modalidad ?? 'individual', rival: x.rivalIds ? null : jugadorVisto(x.rivalId), companero: x.rivalIds ? jugadorVisto(x.companeroId) : null, rivales: x.rivalIds ? x.rivalIds.map(jugadorVisto) : null, gano: x.gano, sets: x.sets, marcador: x.sets.map(([a, b]) => `${a}-${b}`).join(' '), setsGanados: x.sets.filter(([a, b]) => a > b).length, setsPerdidos: x.sets.filter(([a, b]) => a < b).length, wo: x.wo ?? null, abandono: x.abandono ?? null, plan: planVisto(x.plan) });
  const total = filtrados.length;
  const tam = Math.max(1, Math.min(200, Math.round(Number(porPagina) || 30)));
  const paginas = Math.max(1, Math.ceil(total / tam));
  const actual = Math.max(1, Math.min(paginas, Math.round(Number(pagina) || 1)));
  const ordenados = [...filtrados].reverse();
  const fila = (f) => ({ anio: f.anio, semana: f.semana, tipo: f.tipo, tipoTexto: NOMBRES_DE_TIPO_DE_TORNEO[f.tipo] ?? f.tipo, nombre: nombreDelTorneoJugado(f), categoria: categoriaDelTorneoJugado(f), nivel: f.nivel, resultado: textoDeNivel(f), serie: f.serie ? { ...f.serie } : null, wo: f.wo, ganados: f.ganados, perdidos: f.perdidos, partidos: f.partidos ? f.partidos.filter((x) => rivalId == null || esContra(x)).map((x) => partidoVisto(x, (id) => ({ id, nombre: nombreDe(id, f) }))) : null });
  const porTipo = {};
  for (const f of filtrados) {
    const t = (porTipo[f.tipo] ??= { tipo: f.tipo, texto: NOMBRES_DE_TIPO_DE_TORNEO[f.tipo] ?? f.tipo, jugados: 0, titulos: 0, finales: 0 });
    t.jugados += 1;
    if (f.nivel === 1) t.titulos += 1;
    if (f.nivel != null && f.nivel <= 2) t.finales += 1;
  }
  return {
    filtro: { anio: anio == null ? null : Number(anio), tipo: tipoDeTorneo ?? null, rivalId: rivalId ?? null },
    resumen: { jugados: total, titulos: filtrados.filter((f) => f.nivel === 1).length, finales: filtrados.filter((f) => f.nivel != null && f.nivel <= 2).length, porTipo: Object.values(porTipo) },
    anios: [...new Set(todos.map((f) => f.anio))].sort((a, b) => b - a),
    tipos: Object.entries(NOMBRES_DE_TIPO_DE_TORNEO).map(([clave, texto]) => ({ clave, texto })),
    pagina: actual, paginas, porPagina: tam,
    torneos: ordenados.slice((actual - 1) * tam, actual * tam).map(fila),
  };
}
