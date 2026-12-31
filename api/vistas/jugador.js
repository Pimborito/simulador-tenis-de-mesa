// Los datos de las pantallas del jugador (v0.49): inicio, ficha, la semana con sus franjas, inscripciones, ranking, economía y
// redes. Cada vista lee la partida y devuelve datos simples (textos y montos ya escritos), sin cambiar nada.

import { planDelProfe, plantillaDeArranque, plantillaPropia } from '../../engine/carrera/planDelProfe.js';
import { motivoDeNoPoder } from '../../engine/carrera/semanaDelCentro.js';
import { ajustarPlantilla, motivoPorLaEdad } from '../../engine/carrera/vida.js';
import { manoDe } from '../../engine/partido/mesa.js';
import { estaEnMirandela } from '../../engine/internacional/mirandela.js';
import { ATRIBUTOS } from '../../data/atributos.js';
import { ACTIVIDADES, HOBBIES, DIAS, FRANJAS } from '../../data/actividades.js';
import { EXAMENES, FALTAR_A_LA_ESCUELA, TEXTOS_DE_ESTUDIO_DE_LA_SEMANA, TEXTOS_DE_VACACIONES } from '../../data/escuela.js';
import {
  conElEstudioElegido, estudioElegido, loQueTieneQueEstudiar, ocupacionDeLaSemana, ponerElEstudio, semanasDeVacaciones, semanasParaLosExamenes, sePoneAlDia, tieneClases,
} from '../../engine/carrera/escuela.js';
import { concordancia, llenar } from '../../engine/textos.js';
import { cantidad } from '../formato.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { GRUPOS_DE_ATRIBUTOS } from '../../data/interfaz.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { juegaFederacion, divisionesPosiblesTmt, divisionTmt } from '../../engine/tmt.js';
import { NOMBRES_DIVISION } from '../../data/ranking.js';
import { NOMBRES_DIVISION_TMT } from '../../data/tmt.js';
import { eventosDeLaSemana } from '../../engine/mundo.js';
import { categoriasPosibles } from '../../engine/circuito.js';
import { planVisto } from './planTactico.js';
import { companeroDelUsuario } from '../../engine/carrera/parejaDeDobles.js';
import { opcionesDeInscripcion, doblesDelTorneo } from '../../engine/nacional/torneoAbierto.js';
import { LESION_Y_EQUIPO } from '../../data/lesionYEquipo.js';
import { puedeJugarLesionado, seriesConDobles } from '../../engine/carrera/lesionYEquipo.js';
import { puedeFaltarAlEquipo, faltasRecordadas } from '../../engine/carrera/faltaAlEquipo.js';
import { llegaLesionado, mirarInscripcion } from '../../engine/carrera/inscripciones.js';
import { comoVieneEntrenando } from '../../engine/calidadDeEntrenamiento.js';
import { vistaDelGrupo } from './grupoDeCompetencia.js';
import { ocupacionEscrita, vaALaEscuela } from '../../engine/carrera/estudioYTrabajo.js';
import { rivalesFijos } from '../../engine/carrera/rivales.js';
import { puedeRecategorizarse } from '../../engine/carrera/recategorizacion.js';
import { precio } from '../../engine/economia/cuenta.js';
import { CAMPAMENTOS } from '../../data/campamentos.js';
import { puedeIrDeCampamento, costoDelCampamento } from '../../engine/carrera/campamento.js';
import { precioDeLaActividad } from '../../engine/economia/semanaDelJugador.js';
import { turnosDelUsuario, claveDeTurno } from '../../engine/club/turnos.js';
import { ejerciciosQuePide } from '../jugador.js';
import { ejerciciosDeLaSemana, claveDeFranja } from '../../engine/carrera/ejerciciosDeLaSemana.js';
import { conSuEquipo } from '../../engine/carrera/equipoPersonal.js';
import { estadoDeLimite } from '../../engine/progresion.js';
import { profeEnSuClub } from '../../engine/carrera/profe.js';
import { EJERCICIOS } from '../../data/ejercicios.js';
import { LIMITES } from '../../data/limites.js';
import { consejosDeLaSemana } from '../../engine/carrera/consejos.js';
import { carreraDeCampeonesDelJugador } from './carreraDeCampeones.js';
import { rankingNacionalDelJugador } from './rankingNacional.js';
import { consejoPublico } from './consejos.js';
import { nombreDeCategoria } from './categorias.js';
import { clubVisto, delClub } from './clubes.js';
import { vidaEnEuropa, vistaDeLaConcentracion } from './europa.js';
import { ZONAS_LESION } from '../../data/lesiones.js';
import { redondear, conProgreso, nombreDeLaActividad, pesosEnPantalla, fechaDeLaSemana, diaDelEvento, partirNombre, nombreDelEjercicio } from './comun.js';
import { tieneFamilia } from '../../engine/carrera/hogar.js';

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

/** Los exámenes, si su familia pone el estudio primero (v0.116.0): esta semana o dentro de pocas; si no, null. */
function vistaDeLosExamenes(partida) {
  const faltan = semanasParaLosExamenes(partida);
  if (faltan === null || faltan > EXAMENES.avisaAntes) return null;
  return { estaSemana: faltan === 0, faltan, franjas: EXAMENES.franjas, texto: llenar(EXAMENES.textos[faltan ? 'faltan' : 'esta'], { franjas: EXAMENES.franjas, semanas: cantidad(faltan, 'semana') }) };
}

/** La escuela esta semana (v0.121.0): si está de vacaciones y cuántas semanas le quedan, y si tiene que ponerse al día por haber faltado; null si no va o está en Mirandela. */
function vistaDeLaEscuela(partida) {
  if (!vaALaEscuela(partida.usuario) || estaEnMirandela(partida.mundo, partida.usuario)) return null;
  const quedan = semanasDeVacaciones(partida);
  const alDia = sePoneAlDia(partida);
  const { franjas, alVolver } = FALTAR_A_LA_ESCUELA;
  const texto = quedan ? llenar(TEXTOS_DE_VACACIONES[quedan > 1 ? 'quedan' : 'ultima'], { semanas: cantidad(quedan, 'semana') }) : alDia ? llenar(alVolver, { franjas }) : null;
  return { deVacaciones: quedan > 0, semanasDeVacaciones: quedan, sePoneAlDia: alDia ? { franjas } : null, texto };
}

const CUANDO = { manana: 'a la mañana', tarde: 'a la tarde', noche: 'a la noche' };
/** Un lugar de la semana, escrito: `martes a la tarde`. */
export const franjaEscrita = ({ dia, franja }) => ({ dia, franja, texto: `${DIA_ESCRITO[dia].toLowerCase()} ${CUANDO[franja]}` });

/** Lo que tiene que estudiar esta semana (v0.138.0), en exámenes o al ponerse al día: las franjas que eligió y las que le va a tomar el juego si no elige; null si no le toca. */
function vistaDelEstudio(partida, plantilla, turnos, decisiones) {
  const toca = loQueTieneQueEstudiar(partida);
  if (!toca) return null;
  const T = TEXTOS_DE_ESTUDIO_DE_LA_SEMANA;
  const elegidas = estudioElegido(partida, decisiones);
  // La misma cuenta que hace la semana al jugarse, sobre una copia.
  const { plantilla: semana } = ajustarPlantilla(partida, conElEstudioElegido(partida, plantilla, decisiones), new Set(partida.profesDeClases), turnos);
  const automaticas = ponerElEstudio(partida, semana).map(({ dia, franja }) => ({ dia, franja }));
  const cuando = (lista) => lista.map((x) => `el ${franjaEscrita(x).texto}`).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const faltan = toca.franjas - elegidas.length;
  const texto = !faltan ? llenar(T.elegidas, { cuando: cuando(elegidas) }) : llenar(automaticas.length ? T.faltan : T.sinLugar, {
    faltan: faltan === 1 ? 'falta' : 'faltan', franjas: cantidad(faltan, 'franja'), cuando: cuando(automaticas) });
  return { franjas: toca.franjas, motivo: toca.motivo, elegidas, automaticas, faltan, texto };
}

export function vistaDeInicioJugador(partida, decisiones = {}) {
  const { usuario, mundo, economia } = partida;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  const fecha = fechaDeLaSemana(mundo);
  return {
    fecha: fecha.texto, persona: { ...partirNombre(usuario.nombre), completo: usuario.nombre, edad: usuario.edad, sexo: usuario.sexo, estilo: usuario.estilo, mano: manoDe(usuario), aspecto: usuario.aspecto },
    ...delClub(partida, usuario.clubId, '—'), ocupacion: ocupacionEscrita(usuario), nivel: redondear(nivelGeneral(usuario)),
    grupoDeCompetencia: vistaDelGrupo(partida),
    estado: estadoDelUsuario(usuario),
    // Lo que el profe aconseja esta semana (el detalle está en la pantalla `consejos`).
    consejosDelProfe: consejosDeLaSemana(partida).consejos.map(consejoPublico),
    federacion: juegaFederacion(usuario) ? { division: usuario.federacion.division, divisionTexto: NOMBRES_DIVISION[usuario.federacion.division] ?? null, puntos: redondear(usuario.federacion.puntosPublicados) } : null,
    tmt: usuario.tmt?.rating != null ? { rating: redondear(usuario.tmt.rating), division: divisionTmt(usuario.tmt.rating), divisionTexto: NOMBRES_DIVISION_TMT[divisionTmt(usuario.tmt.rating)] ?? null, torneos: usuario.tmt.torneos } : null,
    saldo: pesosEnPantalla(economia.saldo), enAjuste: Boolean(economia.enAjuste),
    europa: vidaEnEuropa(partida, decisiones),
    concentracion: vistaDeLaConcentracion(partida),
    // Viviendo en Europa, de lo de acá solo vuelve al Campeonato Argentino (los selectivos no están en el calendario).
    competenciasDeLaSemana: eventosDeLaSemana(mundo).filter((e) => TIPOS_EVENTO[e.tipo]?.implementado && (!usuario.residencia || e.tipo === 'campeonatoArgentino')).map((e) => ({ tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo].nombre, dia: diaDelEvento(e), detalle: e.detalle })),
    escuela: vistaDeLaEscuela(partida), examenes: vistaDeLosExamenes(partida),
    avisos: [
      ...(usuario.estado.lesion ? [{ urgente: true, titulo: `Lesión en ${ZONAS_LESION[usuario.estado.lesion.zona].conArticulo}`, detalle: `Quedan ${cantidad(usuario.estado.lesion.semanasRestantes, 'semana')}` }] : []),
      ...(usuario.estado.estres >= 75 ? [{ urgente: true, titulo: 'Estrés al límite', detalle: 'Conviene descansar o ver al psicólogo' }] : []),
      ...(puedeRecategorizarse(usuario) ? [{ urgente: false, titulo: 'Podés pedir la recategorización', detalle: 'Por los años sin jugar' }] : []),
    ],
  };
}

export function vistaDeFichaJugador(partida) {
  const { usuario } = partida;
  return {
    nombre: usuario.nombre, edad: usuario.edad, sexo: usuario.sexo, estilo: usuario.estilo, mano: manoDe(usuario), aspecto: usuario.aspecto, nivel: redondear(nivelGeneral(usuario)),
    grupos: GRUPOS_DE_ATRIBUTOS.map(([categoria, nombre]) => ({
      nombre,
      atributos: Object.entries(ATRIBUTOS).filter(([, a]) => a.categoria === categoria).map(([clave, a]) => {
        const { estado, estadoTexto } = vistaDeUnLimite(clave, estadoDeLimite(usuario, clave));
        return { clave, nombre: a.nombre, ...conProgreso(usuario.atributos[clave]), estado, estadoTexto };
      }),
    })),
    entrenamiento: comoVieneEntrenando(usuario), grupoDeCompetencia: vistaDelGrupo(partida),
    estado: estadoDelUsuario(usuario),
    partidos: { jugados: usuario.historial.partidosJugados, ganados: usuario.historial.partidosGanados },
    lesiones: usuario.historial.lesiones, titulosNacionales: usuario.historial.titulosNacionales,
    seguidores: usuario.seguidores ?? 0,
    reputacion: { local: Math.round(usuario.reputacion.valores.local * 10) / 10, nacional: Math.round(usuario.reputacion.valores.nacional * 10) / 10, internacional: Math.round(usuario.reputacion.valores.internacional * 10) / 10 },
    carrera: { anios: partidaCarrera(partida) },
  };
}

const partidaCarrera = (partida) => partida.carrera.anios.slice(-10).map((a) => ({ anio: a.anio, edad: a.edad, ...a })).map(({ anio, edad }) => ({ anio, edad }));

/**
 * Los 7 días con sus franjas: qué actividad hay en cada una, su texto, si es fija y si es un turno del club. Con `estudio` (vistaDelEstudio), cada franja dice además si es
 * de estudio: `elegido` (la eligió él: la actividad ya es estudiar) o `automatico` (la que se va a llevar el estudio si no elige: la actividad es la que tenía).
 */
export function vistaDeLosDias(partida, plantilla, { turnos = turnosDelUsuario(partida.mundo, partida.usuario), delCentro = null, estudio = null } = {}) {
  const clavesDeTurnos = new Set((turnos ?? []).map((t) => claveDeTurno(t.dia, t.franja)));
  const delProfe = delCentro ? null : vistaDeLosEjercicios(partida);
  return DIAS.map((dia) => ({
    dia, nombre: DIA_ESCRITO[dia],
    franjas: FRANJAS.map((franja) => {
      const ocupacion = delCentro ? null : ocupacionDeLaSemana(partida, dia, franja);
      const fija = Boolean(ocupacion) || Boolean(delCentro?.includes(`${dia}:${franja}`));
      // Una franja de la ocupación es siempre de ella (el motor la pone así al jugar la semana, aunque la plantilla guardada diga otra cosa).
      const a = ocupacion ? { tipo: ocupacion } : plantilla?.[dia]?.[franja] ?? { tipo: 'libre' };
      const texto = nombreDeLaActividad(a, Boolean(delCentro));
      const esEsta = (x) => x.dia === dia && x.franja === franja;
      return { franja, nombre: FRANJA_ESCRITA[franja], ...(turnos ? { turnoDelClub: clavesDeTurnos.has(claveDeTurno(dia, franja)) } : {}), actividad: { tipo: a.tipo, ...(a.hobby ? { hobby: a.hobby } : {}), ...(a.intensidad ? { intensidad: a.intensidad } : {}), ...(a.ejercicios?.length ? { ejercicios: [...a.ejercicios] } : {}) }, texto, fija, ...(a.tipo === 'club' ? delProfe?.get(claveDeFranja(dia, franja)) : null), ...(estudio ? { estudio: estudio.elegidas.some(esEsta) ? 'elegido' : estudio.automaticas.some(esEsta) ? 'automatico' : null } : {}) };
    }),
  }));
}

/**
 * Lo que va a dar el profe en cada turno del club (v0.158.0): `delProfe`, los ejercicios que se entrenan si va; `siTeEscucha`, el pedido que
 * todavía puede entrar en lugar del último. `null` si el profe es el usuario o no hay profe.
 */
function vistaDeLosEjercicios(partida) {
  const { mundo, usuario } = partida;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  const profe = club && conSuEquipo(usuario, { profe: profeEnSuClub(club, usuario) }).profe;
  if (!profe || profe.usuario) return null;
  const escrito = (id) => ({ id, nombre: EJERCICIOS[id].nombre, trabaja: Object.keys(EJERCICIOS[id].atributos).map((clave) => ({ clave, nombre: ATRIBUTOS[clave].nombre })) });
  const pedido = usuario.pedidoAlProfe?.ejercicio;
  return new Map([...ejerciciosDeLaSemana(partida, profe)].map(([clave, ids]) => [clave, {
    delProfe: ids.map(escrito), ...(pedido && !ids.includes(pedido) ? { siTeEscucha: escrito(pedido) } : {}),
  }]));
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
  const profe = partida.profesDeClases.includes('propio');
  // Lo que cuesta cada franja de una actividad paga (v0.74.0), con los mismos precios y la misma inflación con que se asienta la semana; null si es gratis.
  const costoDe = (clave, hobby = null) => {
    const pesos = precioDeLaActividad(partida.economia, clave, hobby);
    return pesos === null ? null : { valor: Math.round(pesos), texto: pesosEnPantalla(pesos) };
  };
  // Los turnos del club del usuario (v0.75): solo en ellos se puede poner `club`. null si no hay restricción (sin club en el mundo o en Europa).
  const turnos = turnosDelUsuario(partida.mundo, usuario);
  const estudio = centro ? null : vistaDelEstudio(partida, plantilla, turnos, decisiones);
  const catalogo = [
    ...(estudio ? [{ tipo: 'estudiar', nombre: ACTIVIDADES.estudiar.nombre, categoria: 'obligacion', costo: null }] : []),
    ...Object.entries(ACTIVIDADES)
      .filter(([clave, a]) => !['obligacion'].includes(a.tipo) && !motivoPorLaEdad(usuario, { tipo: clave }) && (clave !== 'clase' || profe) && clave !== 'viaje' && clave !== 'manoEnElClub' && clave !== 'campamento' && (clave !== 'familia' || tieneFamilia(partida)) && !(centro && motivoDeNoPoder(usuario, { tipo: clave })))
      .map(([clave, a]) => ({ tipo: clave, nombre: a.nombre, categoria: a.tipo, costo: costoDe(clave), ...(ejerciciosQuePide(clave, usuario.edad) ? { pideEjercicios: conLimites(ejerciciosQuePide(clave, usuario.edad), usuario) } : {}), ...(['club', 'fisico', 'porCuenta', 'clase'].includes(clave) ? { intensidades: ['suave', 'normal', 'fuerte'] } : {}), ...(clave === 'club' && turnos ? { soloEnTurnos: true } : {}) })),
    ...Object.entries(HOBBIES).filter(([clave]) => !motivoPorLaEdad(usuario, { tipo: 'hobby', hobby: clave })).map(([clave, h]) => ({ tipo: 'hobby', hobby: clave, nombre: h.nombre, categoria: 'hobby', costo: costoDe('hobby', clave) })),
  ];
  return {
    ocupacion: ocupacionEscrita(usuario),
    cambiada: Boolean(decisiones.plantilla || estudio?.elegidas.length),
    club: turnos ? vistaDeLosTurnos(partida, turnos, plantilla) : null,
    dias: vistaDeLosDias(partida, estudio ? conElEstudioElegido(partida, plantilla, decisiones) : plantilla, { turnos, delCentro: centro?.delCentro, estudio }),
    enElCentro: Boolean(centro),
    armaElProfe: Boolean(usuario.semanaDelProfe && !centro),
    escuela: vistaDeLaEscuela(partida), examenes: vistaDeLosExamenes(partida), estudio: estudio && { ...estudio, elegidas: estudio.elegidas.map(franjaEscrita), automaticas: estudio.automaticas.map(franjaEscrita) },
    catalogo,
    campamento: vistaDeCampamento(partida, decisiones),
  };
}

/**
 * Los turnos del club del usuario (v0.75): cada uno con si lo ocupa la escuela, el trabajo o la facultad (`ocupado`), y si hoy hay una sesión del club puesta (`puesto`).
 * Los turnos de un club no se guardan: salen de su id, salvo que su dueño los haya elegido.
 */
function vistaDeLosTurnos(partida, turnos, plantilla) {
  const { usuario, mundo } = partida;
  const club = mundo.clubes.find((c) => c.id === usuario.clubId);
  return {
    ...clubVisto(partida, club.id), eligidosPorElDueno: Boolean(club.turnos),
    turnos: turnos.map(({ dia, franja }) => ({
      dia, nombre: DIA_ESCRITO[dia], franja, nombreFranja: FRANJA_ESCRITA[franja],
      ocupado: Boolean(ocupacionDeLaSemana(partida, dia, franja)), puesto: plantilla?.[dia]?.[franja]?.tipo === 'club',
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
    faltaALaEscuela: tieneClases(partida) ? llenar(FALTAR_A_LA_ESCUELA.siVa, FALTAR_A_LA_ESCUELA) : null,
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
function doblesDeEquipo(partida, decisiones) {
  const { series, motivo } = seriesConDobles(partida, decisiones);
  return { disponible: !motivo, motivo, series, pedido: Boolean(decisiones.pideElDobles) };
}

/** La fecha de su equipo este fin de semana (la Liga o el play-off de la Copa), si puede faltar para ir a un torneo y si ya lo decidió (v0.95.0). null si no tiene. */
function fechaDelEquipo(partida, decisiones) {
  const { ok, competencias, motivo = null } = puedeFaltarAlEquipo(partida, decisiones);
  return competencias.length ? { competencias, puedeFaltar: ok, motivo, falta: Boolean(ok && decisiones.faltaAlEquipo), faltasEnElAnio: faltasRecordadas(partida).length } : null;
}

/** Lesionado, las fechas de su equipo de esta semana y si eligió jugar igual (v0.148.0), o la competencia a la que no viaja (v0.153.0). null si va a llegar sano o su equipo no juega. */
function equipoConLesion(partida, decisiones) {
  const { usuario } = partida;
  const { ok, competencias, motivo = null } = puedeJugarLesionado(partida);
  if (!competencias.length || !llegaLesionado(usuario)) return null;
  const juega = Boolean(ok && decisiones.juegaLesionado);
  return { competencias, puedeJugar: ok, juega, texto: motivo ?? llenar(LESION_Y_EQUIPO.textos[juega ? 'juega' : 'puede'], concordancia(usuario)) };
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
        clave: `tmt:${t.id}`, tipo: 'tmt', nombre: t.nombre, dia: 'Fin de semana', detalle: t.divisionAltaAlMejorDe5 ? 'La división alta se juega al mejor de 5' : '', sede: null, clubId: t.clubId,
        inscripto: Boolean(suya), eleccion: suya, categorias, ...condicionesDeInscripcion(partida, decisiones, 'tmt', suya ?? true), torneoId: t.id,
      });
    }
  }
  return { semana: mundo.semana, federado: juegaFederacion(usuario), torneos, anotados: torneos.filter((t) => t.inscripto).length, doblesDeEquipo: doblesDeEquipo(partida, decisiones), fechaDelEquipo: fechaDelEquipo(partida, decisiones), equipoConLesion: equipoConLesion(partida, decisiones) };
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
  const lista = [...mundo.jugadores.filter((j) => !j.retirado && j.federacion.division === division && !j.federacion.inactivo), usuario]
    .sort((a, b) => b.federacion.puntosPublicados - a.federacion.puntosPublicados);
  const posicion = lista.findIndex((j) => j.id === usuario.id) + 1;
  const fila = (j, i) => ({ posicion: i + 1, nombre: j.nombre, puntos: redondear(j.federacion.puntosPublicados), esVos: j.id === usuario.id });
  const desde = Math.max(0, Math.min(posicion - 4, lista.length - 7));
  return {
    division, divisionTexto: NOMBRES_DIVISION[division] ?? null, federado: juegaFederacion(usuario), puntos: redondear(usuario.federacion.puntosPublicados), posicionEnLaDivision: posicion, deCuantos: lista.length,
    primeros: lista.slice(0, 5).map(fila), alrededor: lista.slice(desde, desde + 7).map((j, i) => fila(j, desde + i)),
    tmt: usuario.tmt?.rating != null ? { rating: redondear(usuario.tmt.rating), division: divisionTmt(usuario.tmt.rating), divisionTexto: NOMBRES_DIVISION_TMT[divisionTmt(usuario.tmt.rating)] ?? null, torneos: usuario.tmt.torneos } : null,
    nacional: rankingNacionalDelJugador(partida),
    rivales: rivalesDelJugador(usuario),
    carreraDeCampeones: carreraDeCampeonesDelJugador(partida),
    titulosRecientes: titulosRecientesDelJugador(partida),
  };
}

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
  return { ...vistaDeUnEntrenamiento(partida.ultimaSemana?.entrenamiento), atributos: vistaDeLosCambios(partida.ultimaSemana?.atributos) };
}

const TEXTO_DEL_CAMBIO = { entrenamiento: 'Entrenamiento', series: 'Series y videos', analisisVideo: 'Análisis de video', pocasSesiones: 'Entrenaste poco', edad: 'La edad', partidos: 'Partidos jugados' };
const enMilesimas = (n) => Math.round(n * 1000) / 1000;

/** Cada atributo que se movió en la semana entera (v0.104.0): cómo estaba, cómo quedó y qué lo movió, partidos incluidos. Lo que no llega a una milésima no se muestra. */
const vistaDeLosCambios = (cambios = []) => cambios.map(({ atributo, antes, despues, motivos }) => ({
  atributo, nombre: ATRIBUTOS[atributo].nombre, antes: conProgreso(antes), despues: conProgreso(despues), cambio: enMilesimas(despues - antes),
  motivos: Object.entries(motivos).map(([clave, n]) => ({ clave, texto: TEXTO_DEL_CAMBIO[clave], cambio: enMilesimas(n) })).filter((m) => m.cambio !== 0),
})).filter((c) => c.motivos.length);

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
export function conLimites(pide, jugador) {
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
function vistaDelAcumulado(sesiones, texto = (tipo) => tipo) {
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
      return { tipo, tipoTexto: texto(tipo), sesiones: suyas.length, ganancias: sumar(suyas) };
    }),
  };
}

/** La misma vista a partir del resumen de una semana (`resumenDelEntrenamiento`): la usa también el freno del partido en vivo (v0.67.1). */
export function vistaDeUnEntrenamiento(e) {
  if (!e) return { semana: null, sesiones: [], acumulado: vistaDelAcumulado([]), omitidas: [], ajustes: [], pedido: null };
  const texto = (tipo) => nombreDeLaActividad({ tipo }, e.enElCentro);
  const idDe = (x) => `${e.anio}-${e.semana}-${x.dia}-${x.franja}`;
  // Cómo estaba y cómo quedó cada atributo en la sesión, para llenar su barra (las de antes de la v0.104.0 no traen `desde`).
  const conSuBarra = ({ ganancias, desde }) => vistaDeGanancias(ganancias).map((g) => (desde
    ? { ...g, antes: conProgreso(desde[g.atributo]), despues: conProgreso(desde[g.atributo] + ganancias[g.atributo]) } : g));
  return {
    semana: { anio: e.anio, semana: e.semana },
    sesiones: e.sesiones.map((s) => ({
      id: idDe(s), dia: s.dia, franja: s.franja, tipo: s.tipo, tipoTexto: texto(s.tipo),
      ejercicios: s.ejercicios.map((x) => ({ id: x, nombre: nombreDelEjercicio(x) })),
      estadoDia: s.estadoDia, estadoDiaTexto: TEXTO_DEL_ESTADO_DEL_DIA[s.estadoDia] ?? s.estadoDia,
      ganancias: conSuBarra(s),
      limites: Object.entries(s.limites ?? {}).map(([clave, estado]) => vistaDeUnLimite(clave, estado, s.ganancias[clave] ?? 0)),
    })),
    acumulado: vistaDelAcumulado(e.sesiones, texto),
    omitidas: e.omitidas.map((o) => ({ id: idDe(o), dia: o.dia, franja: o.franja, tipo: o.tipo, tipoTexto: texto(o.tipo), motivo: o.motivo, motivoTexto: TEXTO_DEL_MOTIVO_OMITIDO[o.motivo] ?? o.motivo })),
    ajustes: e.ajustes.map((a) => ({ dia: a.dia, franja: a.franja, motivo: a.motivo })),
    pedido: e.pedido ? { ejercicio: { id: e.pedido.ejercicio, nombre: nombreDelEjercicio(e.pedido.ejercicio) }, aceptado: e.pedido.aceptado } : null,
  };
}
