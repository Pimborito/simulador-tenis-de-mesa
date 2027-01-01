// Decisor automático del usuario (v0.25; en la etapa entrenador usa el de engine/entrenador/decisorAutomatico.js): toma por el usuario las decisiones de la semana y contesta los frenos como lo
// haría un jugador dedicado. Lo usa la prueba de vidas (pruebas/vidas.js) y sirve de sugerencia por defecto para las
// pantallas. No es parte de las reglas: cualquier decisión se puede tomar a mano con las funciones de partida.js.

import { estaConcentrado } from '../internacional/mirandela.js';
import { puedeIrDeCampamento, costoDelCampamento, semanasDesdeElCampamento } from './campamento.js';
import { margenDeDeuda, precio } from '../economia/cuenta.js';
import { maximoDePrestamo } from '../economia/prestamos.js';
import { nivelGeneral } from '../jugador.js';
import { plantillaTipica } from '../semana.js';
import { turnosDelUsuario } from '../club/turnos.js';
import { juegaFederacion } from '../tmt.js';
import { inscripcionHabitual } from '../circuito.js';
import { inscripcionHabitualTmt } from '../tmt.js';
import { opcionesDeInscripcion } from '../nacional/torneoAbierto.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { PREPARACION } from '../../data/preparacion.js';
import { PRECIOS } from '../../data/economia.js';
import { KINESIOLOGIA } from '../../data/lesiones.js';
import { PEDIDOS } from '../../data/carrera.js';
import { eventosDeLaSemana, clubDe } from '../mundo.js';
import { categoriaInterescuelas } from './interescuelas.js';
import { claseDelMundo } from './profe.js';
import { hobbyDeSiempre } from './vida.js';
import { puedeRecategorizarse } from './recategorizacion.js';
import { renacer } from './renacer.js';
import { opcionAutomatica, responderEvento } from '../eventos.js';
import { decisionesDelEntrenador, responderFrenosDelEntrenador } from '../entrenador/decisorAutomatico.js';
import { publicacionesDeLaSemana, responderSponsors } from '../redes/decisor.js';
import { estaDeVacaciones, tieneClases } from './escuela.js';
import { torneosQueVienen } from './torneosQueVienen.js';
import { elegirEquipoPersonal, motivoDeNoTenerEquipo, nivelDeSuEquipo, NIVELES_DEL_EQUIPO, sueldoDelEquipo } from './equipoPersonal.js';
import { arreglarCasa, comprarBien, costoDeHacerLugar, costoDelArreglo, faltaLugar, gastosDeSuVida, hacerLugar, loPrimeroQuePuedeComprar } from '../economia/bienes.js';
import { gastoEnFranjas, precioDeLaActividad } from '../economia/semanaDelJugador.js';
import { estudiarYTrabajar, formasDeTrabajarMas, vaALaEscuela } from './estudioYTrabajo.js';
import {
  profeDelUsuario, pedirClases, pasarAFetemba, pedirRecategorizacion, aceptarOfertaClub,
  rechazarOfertasDeClub, aceptarOfertaEntrenador, rechazarOfertasDeEntrenador, retirarse,
} from './partida.js';
import { HOGAR } from '../../data/hogar.js';

// Cómo juega el decisor: dedicación (sesiones de club por semana), desde qué rating del TMT pasa a FeTeMBA, desde qué
// edad da clases y cuándo se retira o acepta entrenar.
const PERFIL = {
  dedicacion: 5, frecuenciaTorneos: 0.9, ratingParaPasar: 1100, edadParaPasarIgual: 13,
  darClasesDesde: 20, aceptaEntrenarDesde: 33, retiroDesde: 40, nivelParaDedicarse: 62,
  cursoDesde: 19, // hace el nivel 1 del curso de entrenador (lo normal de un jugador que piensa en pasar a entrenador)
  prestamoDeLaFamilia: 0.5, // pide un préstamo a la familia cuando debe más de esta parte del margen
  semanasDeEquipo: { guardar: 8, mirar: 26, aguantar: 52, dejar: 4 }, // equipo personal: lo que guarda, lo que mira para atrás para saber cuánto junta, lo que tiene que poder sostenerlo y con cuánto lo deja
  semanasDeGastosAlComprar: 26, // lo que deja guardado al comprarse una casa o un auto
  trabajaDesdeLaDeuda: 0.5, // se pone a trabajar si debe más de esta parte del margen
};

/**
 * Las decisiones de la semana: plantilla (la típica con clase particular y, de grande, una franja dando clases), pedido
 * al profe (el ejercicio de su estilo si el profe forma otro) e inscripciones (las habituales de un jugador del mundo).
 */
export function decisionesDeLaSemana(partida) {
  if (partida.etapa === 'entrenador') return decisionesDelEntrenador(partida);
  if (partida.etapa === 'retirado') return {};
  const { usuario, mundo, azar } = partida;
  usuario.dedicacion = PERFIL.dedicacion;
  usuario.frecuenciaTorneos = PERFIL.frecuenciaTorneos;
  ajustarSuEquipo(partida);
  comprarseAlgo(partida);
  const conClase = usuario.edad >= 12 && pedirClases(partida, null);
  const plantilla = plantillaTipica({ edad: usuario.edad, dedicacion: PERFIL.dedicacion, estilo: usuario.estilo, hobby: hobbyDeSiempre(usuario), clase: conClase, turnos: turnosDelUsuario(mundo, usuario), azar });
  for (const dia of DIAS) if (plantilla[dia].tarde.tipo === 'clase') plantilla[dia].tarde = { tipo: 'clase', profeId: null, ejercicios: claseDelMundo(usuario, azar) };
  if (usuario.edad >= PERFIL.darClasesDesde) {
    const dia = DIAS.find((d) => plantilla[d].noche.tipo === 'hobby' && d !== 'sabado');
    if (dia) plantilla[dia].noche = { tipo: 'darClases' };
  }
  if (estaDeVacaciones(partida)) for (const dia of DIAS) if (plantilla[dia].manana.tipo === 'escuela') plantilla[dia].manana = { ...(MANANAS_DE_VACACIONES[dia] ?? { tipo: 'libre' }) };
  kinesiologiaDeLaSemana(partida, plantilla);
  preparacionDeLaSemana(partida, plantilla);
  publicarEnLaSemana(partida, plantilla);
  enFamiliaEnLaSemana(partida, plantilla);
  const profe = profeDelUsuario(partida);
  const pedido = profe && profe.estiloQueForma !== usuario.estilo ? PEDIDOS.ejercicioPorEstilo[usuario.estilo] : null;
  const curso = usuario.edad >= PERFIL.cursoDesde && usuario.formacion.nivel < 1;
  const inscripciones = inscripcionesDeLaSemana(partida);
  guardarParaLosTorneos(partida, plantilla, inscripciones);
  return { plantilla, pedido, inscripciones, curso, prestamo: prestamoDeLaSemana(partida), campamento: campamentoDeLaSemana(partida, curso) };
}

/** El mejor equipo personal (v0.132.0) que puede sostener un año con lo que viene juntando por semana y lo que tiene; lo deja antes de quedarse sin plata. */
function ajustarSuEquipo(partida) {
  const { economia: cuenta, usuario } = partida;
  const { guardar, mirar, aguantar, dejar } = PERFIL.semanasDeEquipo;
  const actual = nivelDeSuEquipo(usuario);
  const ultimas = cuenta.historial.slice(-mirar);
  if (actual && cuenta.saldo < sueldoDelEquipo(cuenta, actual) * dejar) elegirEquipoPersonal(partida, null);
  if (ultimas.length < mirar) return;
  const junta = ultimas.reduce((s, x) => s + x.ingresos - x.gastos, 0) / mirar + sueldoDelEquipo(cuenta, actual);
  const puede = (nivel) => cuenta.saldo - sueldoDelEquipo(cuenta, nivel) * guardar >= Math.max(0, sueldoDelEquipo(cuenta, nivel) - junta) * aguantar;
  const mejores = NIVELES_DEL_EQUIPO.slice(NIVELES_DEL_EQUIPO.indexOf(nivelDeSuEquipo(usuario)) + 1).filter((nivel) => !motivoDeNoTenerEquipo(partida, nivel) && puede(nivel));
  if (mejores.length) elegirEquipoPersonal(partida, mejores.at(-1));
}

/** Se compra lo primero que pueda pagar dejando guardado medio año de lo que gasta. */
function comprarseAlgo(partida) {
  const { economia: cuenta, usuario } = partida;
  const { vida, vivienda, auto, hijos } = gastosDeSuVida(partida);
  const que = loPrimeroQuePuedeComprar(partida, { guardar: (vida + vivienda + auto + hijos + sueldoDelEquipo(cuenta, nivelDeSuEquipo(usuario))) * PERFIL.semanasDeGastosAlComprar });
  if (que) comprarBien(partida, que);
}

/** Guarda para los torneos que vienen (v0.125.0): saca las clases y las salidas que pasen de lo que puede gastar por semana para ir a todos los que pueda. */
function guardarParaLosTorneos(partida, plantilla, inscripciones) {
  const { tope } = torneosQueVienen(partida, { decisiones: { inscripciones }, plantilla }).paraIrATodos;
  if (tope === null) return;
  const { economia: cuenta } = partida;
  const recortables = ['clase', 'hobby'].flatMap((tipo) => DIAS.flatMap((dia) => FRANJAS.filter((f) => plantilla[dia][f].tipo === tipo).map((franja) => {
    const { hobby } = plantilla[dia][franja];
    return { dia, franja, costo: precioDeLaActividad(cuenta, tipo, hobby) ?? 0, gratis: tipo === 'hobby' ? { tipo, hobby: 'series' } : { tipo: 'libre' } };
  }))).filter((x) => x.costo);
  let quedan = tope - gastoEnFranjas(cuenta, plantilla) + recortables.reduce((s, x) => s + x.costo, 0);
  for (const { dia, franja, costo, gratis } of recortables) {
    if (costo <= quedan) quedan -= costo;
    else plantilla[dia][franja] = gratis;
  }
}

// Cuánta plata de sobra pide el decisor automático para ir de campamento (semanas de lo que cuesta) y cada cuántas semanas va como máximo.
export const CAMPAMENTO_AUTOMATICO = { semanasDeReserva: 8, cada: 16 };

// Lo que hace en las mañanas de las vacaciones de la escuela, dos de las cinco.
const MANANAS_DE_VACACIONES = { martes: { tipo: 'fisico', ejercicios: ['fisicoFondo'], intensidad: 'normal' }, jueves: { tipo: 'porCuenta', ejercicios: ['canastoSaques'], intensidad: 'normal' } };

/** Con mucha plata de sobra y tiempo desde el último, va a un campamento técnico y, la vez siguiente, a uno físico (null si no va). */
function campamentoDeLaSemana(partida, curso) {
  const { usuario, economia: cuenta } = partida;
  if (curso || cuenta.enAjuste || tieneClases(partida) || semanasDesdeElCampamento(partida) < CAMPAMENTO_AUTOMATICO.cada) return null;
  const tipo = usuario.ultimoCampamento?.tipo === 'tecnico' ? 'fisico' : 'tecnico';
  if (cuenta.saldo < CAMPAMENTO_AUTOMATICO.semanasDeReserva * costoDelCampamento(cuenta, tipo) || !puedeIrDeCampamento(partida, tipo).ok) return null;
  return tipo;
}

/**
 * Con una lesión media o grave, o volviendo de una, y plata, dos franjas de la noche (o las que tenga libres) pasan a kinesiología.
 * Las lesiones leves se curan solas rápido y no se gasta en ellas.
 */
function kinesiologiaDeLaSemana(partida, plantilla) {
  const { usuario, economia: cuenta } = partida;
  const { lesion, volviendo } = usuario.estado;
  const hace = lesion ? lesion.gravedad !== 'leve' : (volviendo?.semanasRestantes ?? 0) >= 2;
  if (!hace || usuario.edad < KINESIOLOGIA.edadMinima || cuenta.saldo < 0) return;
  let faltan = 2;
  for (const dia of DIAS) {
    const franja = ['noche', 'tarde'].find((f) => ['hobby', 'libre', 'descanso'].includes(plantilla[dia][f].tipo));
    if (!franja || faltan === 0 || dia === 'sabado' || dia === 'domingo') continue;
    plantilla[dia][franja] = { tipo: 'kinesiologia' };
    faltan -= 1;
  }
}

// Cuánta plata de sobra pide el decisor automático para gastar en preparación (semanas de lo que cuesta).
export const PREPARACION_AUTOMATICA = { semanasDeReserva: 8 };

/**
 * Con plata de sobra (`semanasDeReserva` de PREPARACION_AUTOMATICA semanas de lo que cuesta), las franjas de físico pasan a preparador (hasta
 * 2) y una noche libre, de descanso o de hobby, a nutricionista. Sin esa reserva no se gasta en esto: son gastos opcionales.
 */
function preparacionDeLaSemana(partida, plantilla) {
  const { usuario, economia: cuenta } = partida;
  if (usuario.edad < PREPARACION.edadMinima || cuenta.saldo < 0) return;
  const porSemana = 2 * precio(cuenta, PRECIOS.preparadorFisico) + precio(cuenta, PRECIOS.nutricionista);
  if (cuenta.saldo < PREPARACION_AUTOMATICA.semanasDeReserva * porSemana) return;
  let preparadores = 2;
  let nutricionista = 1;
  for (const dia of DIAS) {
    for (const franja of FRANJAS) {
      const actual = plantilla[dia][franja];
      if (actual.tipo === 'fisico' && preparadores > 0) { plantilla[dia][franja] = { ...actual, tipo: 'preparador' }; preparadores -= 1; }
      else if (nutricionista > 0 && franja === 'noche' && ['libre', 'descanso', 'hobby'].includes(actual.tipo)) { plantilla[dia][franja] = { tipo: 'nutricionista' }; nutricionista -= 1; }
    }
  }
}

/** Las franjas de publicar en redes (v0.41): las que piden sus sponsors y una por semana para crecer; salen de las noches de hobby o libres. */
function enFamiliaEnLaSemana({ hogar }, plantilla) {
  const relaciones = [hogar.pareja, ...hogar.hijos].filter(Boolean).map((q) => q.relacion);
  if (!relaciones.length) return;
  let faltan = Math.min(...relaciones) < HOGAR.relacionInicial ? 2 : 1;
  for (const dia of ['domingo', 'sabado', 'viernes', 'miercoles']) {
    const franja = ['noche', 'tarde'].find((f) => ['hobby', 'libre'].includes(plantilla[dia][f].tipo));
    if (franja && faltan) { plantilla[dia][franja] = { tipo: 'familia' }; faltan -= 1; }
  }
}

function publicarEnLaSemana(partida, plantilla) {
  let faltan = publicacionesDeLaSemana(partida);
  for (const dia of DIAS) {
    const franja = ['noche', 'tarde'].find((f) => ['hobby', 'libre'].includes(plantilla[dia][f].tipo));
    if (faltan === 0 || !franja || dia === 'sabado' || dia === 'domingo') continue;
    plantilla[dia][franja] = { tipo: 'publicar' };
    faltan -= 1;
  }
}

/** Pide plata prestada a la familia si ya debe bastante del margen (el decisor no usa el banco). */
function prestamoDeLaSemana(partida) {
  const { economia: cuenta, usuario } = partida;
  if (cuenta.saldo >= -margenDeDeuda(cuenta) * PERFIL.prestamoDeLaFamilia) return null;
  const monto = Math.min(maximoDePrestamo(cuenta, 'familia', usuario.edad), Math.round(-cuenta.saldo * 2));
  return monto > 0 ? { origen: 'familia', monto } : null;
}

/** Inscripciones de la semana: las de un jugador del mundo dedicado. */
export function inscripcionesDeLaSemana(partida) {
  const { usuario, mundo, azar } = partida;
  const ins = {};
  const federado = juegaFederacion(usuario);
  if (estaConcentrado(mundo, usuario)) return ins; // allá no juega lo de acá
  for (const evento of eventosDeLaSemana(mundo)) {
    const tipo = evento.tipo;
    if (['superSerieTC', 'superSerieMenores', 'superSerieMaxi'].includes(tipo) && federado) {
      const i = inscripcionHabitual(usuario, tipo, mundo.semana, azar);
      if (i) ins[tipo] = i;
    } else if (tipo === 'grandSlam' && federado) ins.grandSlam = true;
    else if (TORNEOS_ABIERTOS[tipo] && federado && !ins[tipo]) {
      const op = opcionesDeInscripcion(usuario, mundo.semana);
      const categorias = [op.propia, nivelGeneral(usuario) >= 60 ? 'tc' : null].filter(Boolean);
      if (categorias.length) ins[tipo] = { categorias, ...(evento.sede ? { sede: evento.sede } : {}) };
    } else if (tipo === 'interescuelas' && !federado && categoriaInterescuelas(usuario.edad)) ins.interescuelas = true;
  }
  if (usuario.tmt?.perfil && mundo.tmt.proximos.length) {
    const i = inscripcionHabitualTmt(usuario, mundo.tmt.proximos, azar);
    if (i) ins.tmt = i;
  }
  return ins;
}

/** Arregla la casa y suma lugar para los hijos cuando le sobra para pagarlo. */
function cuidarLaCasa(partida) {
  const { economia } = partida;
  const hechos = [];
  if (partida.usuario.bienes?.arreglo?.pendiente && economia.saldo >= costoDelArreglo(partida) * 2 && arreglarCasa(partida).ok) hechos.push('arregloDeLaCasa');
  if (faltaLugar(partida) && economia.saldo >= costoDeHacerLugar(partida).precio * 1.5 && hacerLugar(partida).ok) hechos.push('lugarEnLaCasa');
  return hechos;
}

/**
 * Contesta los frenos de la semana y toma las decisiones de la carrera que no esperan un freno (pasar a FeTeMBA,
 * recategorizarse, retirarse).
 * @returns {Array<string>} lo que decidió, para el resumen de la prueba
 */
export function responderFrenos(partida, frenos) {
  const { usuario, mundo } = partida;
  const hechos = [];
  for (const f of frenos) {
    if (f.tipo !== 'eventoDeVida') continue;
    const opcion = opcionAutomatica(partida, f.evento);
    responderEvento(partida, opcion);
    hechos.push(`evento:${f.evento.id}:${opcion}`);
  }
  hechos.push(...responderSponsors(partida), ...cuidarLaCasa(partida));
  if (partida.etapa === 'entrenador') return responderFrenosDelEntrenador(partida, frenos);
  if (partida.etapa !== 'jugador') return hechos;
  for (const f of frenos) {
    if (f.tipo === 'ofertaClub') {
      const actual = clubDe(mundo, usuario);
      const mejor = f.ofertas.map((o) => mundo.clubes.find((c) => c.id === o.clubId)).sort((a, b) => b.nivel - a.nivel)[0];
      if (mejor && mejor.nivel >= actual.nivel + 5) { aceptarOfertaClub(partida, mejor.id); hechos.push(`club:${mejor.id}`); } else rechazarOfertasDeClub(partida);
    } else if (f.tipo === 'elegirOcupacion') {
      const carreras = f.opciones.filter((o) => o.cambio.carrera);
      const elegida = nivelGeneral(usuario) >= PERFIL.nivelParaDedicarse ? f.opciones.find((o) => o.clave === 'dedicacion') : carreras[mundo.anio % carreras.length];
      estudiarYTrabajar(partida, elegida.cambio);
      hechos.push(`ocupacion:${elegida.clave}`);
    } else if (f.tipo === 'ofertaEntrenador') {
      if (usuario.edad >= PERFIL.aceptaEntrenarDesde) {
        aceptarOfertaEntrenador(partida, f.ofertas[0].clubId);
        hechos.push('entrenador');
        return hechos;
      }
      rechazarOfertasDeEntrenador(partida);
    }
  }
  if (!juegaFederacion(usuario) && usuario.tmt.rating != null && (usuario.tmt.rating >= PERFIL.ratingParaPasar || usuario.edad >= PERFIL.edadParaPasarIgual)) {
    pasarAFetemba(partida);
    hechos.push('fetemba');
  }
  // Si la plata aprieta y es adulto, se pone a trabajar: primero medio día y, si no alcanza, completo; la carrera no la deja: sigue a medio ritmo.
  const cuenta = partida.economia;
  if (!vaALaEscuela(usuario) && !usuario.residencia && cuenta.saldo < -margenDeDeuda(cuenta) * PERFIL.trabajaDesdeLaDeuda) {
    const formas = formasDeTrabajarMas(partida);
    const forma = formas.find((o) => o.clave === 'mitadYMitad') ?? formas.find((o) => o.clave === 'deNoche') ?? formas[0];
    if (forma) { estudiarYTrabajar(partida, forma.cambio); hechos.push(`trabaja:${forma.clave}`); }
  }
  if (puedeRecategorizarse(usuario)) { pedirRecategorizacion(partida); hechos.push('recategorizacion'); }
  if (usuario.edad >= PERFIL.retiroDesde && mundo.semana === 1) { retirarse(partida); hechos.push('retiro'); }
  return hechos;
}

/**
 * Después del retiro renace: alterna entre heredero y persona nueva y recorre los arranques según cuántas vidas lleva.
 * @returns {object} lo que devuelve `renacer`
 */
export function decidirRenacer(partida) {
  const n = partida.vidas.length;
  const arranques = ['deChico', 'deAdolescente', 'deGrande'];
  return renacer(partida, { modo: n % 2 === 1 ? 'heredero' : 'nuevo', arranque: arranques[(n - 1) % arranques.length] });
}
