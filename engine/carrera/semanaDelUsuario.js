// La semana del usuario (v0.25): primero su entrenamiento (su plantilla, ajustada a su ocupación; las sesiones del club
// las arma su profe, que esta semana escucha o no su pedido), después el mundo avanza con él adentro, y al final el
// resumen de la semana y lo que frena la simulación (eventos o decisiones importantes). Así su carga, su cansancio y
// sus lesiones se cierran siempre.
//
// Frenos (tipo y datos):
//   lesion { lesion }                 se lesionó esta semana
//   carreraTerminada { lesion }       una lesión grave le terminó la carrera (la etapa de jugador ya se cerró)
//   ofertaClub { ofertas }            clubes que lo quieren (libro de pases o Interescuelas): aceptarOfertaClub
//   ofertaEuropa { ofertas }          contratos en las ligas de Europa (se contestan en inscripciones.europa.mercado)
//   renovarEnEuropa { oferta }        su equipo de allá le ofrece seguir (se contesta igual)
//   ofertaEntrenador { ofertas }      clubes que lo quieren de entrenador: aceptarOfertaEntrenador
//   elegirOcupacion { opciones }      terminó la escuela: cada opción trae su cambio para estudiarYTrabajar (engine/carrera/estudioYTrabajo.js)
//   seRecibio { carrera, opciones }   terminó una carrera: el título ya cuenta, y puede ponerse a trabajar (v0.117.0)
//   salirDeLaDeuda { opciones }       la deuda está por fundirlo y puede trabajar más (v0.117.0)
//   libroDePases { hasta }            abrió el libro de pases (puede pedir el pase hasta esa semana)
//   cursoDisponible { evento }        hay un módulo del curso de entrenador que puede hacer (decisiones.curso: true)
//   cursoCompleto { nivel }           completó un nivel del curso de entrenador
//   sinPlata { bloqueos }             no le alcanzó para algo que pidió (clases, torneos, curso...): ver engine/economia/
//   ayudaDeLaFamilia { monto }, semanaDeAjuste, deuda { saldo, margen }, quiebra   la deuda (ver engine/economia/cierre.js)
//   eventoDeVida { evento }           pasó algo fuera de la cancha (v0.32): responderEvento (engine/eventos.js); si no, vale la opción por defecto
//   metaCumplida { metas }            cumplió metas (v0.32; ver engine/metas.js)
//   pedidoDeDobles { respuestas }     lo que le contestó el capitán en cada serie, si le pidió el dobles (v0.87.0)
//   parejaDeDobles { avisos }         su pareja de dobles no pudo ir a un torneo o se terminó (v0.88.0; ver engine/carrera/parejaDeDobles.js)
//   torneosDeAfuera { avisos }        se anotó a un torneo de afuera y no lo jugó, con el motivo (v0.89.0; ver engine/carrera/torneosDeAfuera.js)
//   inscripcionesSinJugar { avisos }  se anotó a un torneo de la semana y no lo jugó, con el motivo: no se cobra (v0.94.0; ver engine/carrera/inscripciones.js)
//   faltaAlEquipo { avisos }          faltó a la fecha de su equipo para ir a un torneo: cómo le fue al equipo (v0.95.0; ver engine/carrera/faltaAlEquipo.js)
//   equipoSinEl { avisos }            su equipo jugó sin él porque estaba lesionado: cómo le fue (v0.148.0; ver engine/carrera/lesionYEquipo.js)
//   seleccion { avisos }              la lista de un selectivo que se cerró, cómo le fue en uno o un torneo que se acerca (v0.109.0; ver engine/carrera/seleccionDelJugador.js)
//   grupoDeCompetencia { entra, clubId } se ganó o perdió el lugar entre los mejores de su club (v0.120.0; ver engine/carrera/grupoDeCompetencia.js)
//   finDeTemporada, finDeAnio { anio } cierres (el de año trae la foto del año en carrera.anios)

import { revisarLaBeca } from './becaDeProyeccion.js';
import { PASE_A_ENTRENADOR, ARRANQUES, INTERESCUELAS, LIBRO_DE_PASES, RELACION_PROFE, VIDA } from '../../data/carrera.js';
import { CURSOS } from '../../data/entrenador.js';
import { SEMANA_INICIO_TEMPORADA } from '../../data/calendario.js';
import { distanciaKm } from '../../data/geografia.js';
import { avanzarSemanaMundo, clubDe, eventosDeLaSemana, todosLosJugadores } from '../mundo.js';
import { quitarOfertasDeClubesCerrados } from '../vidaDeClubes.js';
import { simularSemana } from '../semana.js';
import { contextoDeEntrenamientoDelUsuario } from '../internacional/mirandela.js';
import { reputacionEn } from '../reputacion.js';
import { profeDelJugador, resolverPedido, pedirAlProfe, cambiarRelacion } from './profe.js';
import { puestoDelUsuario } from './pedidoAlProfe.js';
import { ofertasAlUsuario } from './pases.js';
import { ajustarPlantilla } from './vida.js';
import { avanzarEnLaCarrera, formasDeTrabajarMas, terminarLaEscuela } from './estudioYTrabajo.js';
import { conElEstudioElegido, guardarSuSemana, ponerElEstudio, suSemana } from './escuela.js';
import { entrenarConElGrupo } from './grupoDeCompetencia.js';
import { turnosDelUsuario } from '../club/turnos.js';
import { registrarSemana, registrarAnio, torneosDeLaSemana, anotarNombres } from './legado.js';
import { buscarProfe, cerrarEtapaJugador } from './partida.js';
import { puedeAnotarseAlModulo, registrarModulo } from '../entrenador/cursos.js';
import { prepararSemana, liquidarSemana } from '../economia/semanaDelJugador.js';
import { descansarEnSuCasa, semanaDeLaCasa } from '../economia/bienes.js';
import { pedirPrestamo } from '../economia/prestamos.js';
import { avanzarEventos } from '../eventos.js';
import { revisarMetas } from '../metas.js';
import { puedeIrDeCampamento, plantillaDeCampamento, registrarCampamento } from './campamento.js';
import { jugarSemanaEntrenador } from '../entrenador/semanaDelEntrenador.js';
import { consejosDeLaSemana, registrarSeguimiento } from './consejos.js';
import { planDelProfe, plantillaPropia, esLaMismaSemana } from './planDelProfe.js';
import { conEjerciciosDelProfe } from './ejerciciosDeLaSemana.js';
import { conEjerciciosDelCentro, franjasPropias } from './semanaDelCentro.js';
import { armarCronologia } from './cronologia.js';
import { cambiosDeAtributos } from './cambiosDeAtributos.js';
import { anotarHastaDonde } from './hastaDonde.js';
import { conSuEquipo, semanaConSuEquipo } from './equipoPersonal.js';
import { companeroDelUsuario, cerrarSemanaDeLaPareja } from './parejaDeDobles.js';
import { jugarLosDelUsuario } from './partidosDelUsuario.js';
import { anotadosAfuera, loQueLoOcupa, torneosQueNoJugo } from './torneosDeAfuera.js';
import { conLaFalta, cerrarFalta } from './faltaAlEquipo.js';
import { avisosDelEquipoSinEl, conLaLesion } from './lesionYEquipo.js';
import { semanaAbsoluta } from '../internacional/mundoExterior.js';
import { cerrarInscripciones, sinTorneosPropios } from './inscripciones.js';
import { avisosDeLaSeleccion } from './seleccionDelJugador.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { conElEmbarazo, guardarElRankingMundial, licenciaDeLaJugadora, semanaConElEmbarazo } from './hogar.js';

/**
 * Juega una semana del usuario.
 * @param {object} partida ver engine/carrera/partida.js
 * @param {object} [decisiones]
 * @param {object} [decisiones.plantilla] la de la semana (si falta, la última que usó o, con `usuario.semanaDelProfe`, la que arma el profe)
 * @param {string|null} [decisiones.modoDelPlan] si la plantilla salió del plan del profe, su tipo de semana (null si ya no; si falta, sigue igual): con eso avisa cuando queda vieja
 * @param {string|null} [decisiones.pedido] ejercicio que le pide al profe (null deja de pedir; si falta, sigue igual)
 * @param {string} [decisiones.campamento] 'tecnico' | 'fisico' | 'competitivo': la semana es un campamento (ver engine/carrera/campamento.js)
 * @param {boolean} [decisiones.curso] hacer el módulo del curso de entrenador de esta semana (ocupa el fin de semana)
 * @param {{ origen: 'familia'|'banco', monto: number }} [decisiones.prestamo] pedir un préstamo antes de jugar la semana
 * @param {Array<{ dia, franja }>} [decisiones.estudio] cuándo estudia, en exámenes o al ponerse al día (ver engine/carrera/escuela.js)
 * @param {object} [decisiones.inscripciones] inscripcionesUsuario de avanzarSemanaMundo (más interescuelas: true)
 * @param {boolean} [decisiones.faltaAlEquipo] no juega la fecha de su equipo (Liga o play-off de la Copa) para ir al torneo abierto en que está anotado
 * @param {boolean} [decisiones.juegaLesionado] juega con su equipo aunque esté lesionado (ver engine/carrera/lesionYEquipo.js)
 * @param {boolean} [decisiones.pideElDobles] le pide a su capitán jugar el dobles en las series de equipos de la semana (decide él: ver engine/equipos/capitan.js)
 * @param {function} [decisiones.jugarPartidoDe] ver avanzarSemanaMundo
 * @param {function} [decisiones.decidirAbandono] ver avanzarSemanaMundo
 * @param {function} [decisiones.alEntrenar] (resumen) => void, justo después de simular su entrenamiento y antes de los partidos (ver `resumenDelEntrenamiento`)
 * @param {function} [decisiones.alAbrirEvento] ver avanzarSemanaMundo (la API de los partidos en vivo sabe así de qué evento es cada partido)
 * @returns {{ entrenamiento, ajustes, pedido, mundo, titulos, frenos }}
 */
export function jugarSemana(partida, decisiones = {}) {
  // En la etapa entrenador la semana es otra (ver engine/entrenador/semanaDelEntrenador.js).
  if (partida.etapa === 'entrenador') return jugarSemanaEntrenador(partida, decisiones);
  if (partida.etapa === 'retirado') throw new Error('La vida terminó: hay que renacer (engine/carrera/renacer.js)');
  let { plantilla, pedido, inscripciones = {}, jugarPartidoDe, decidirAbandono } = decisiones;
  const { mundo, usuario, azar, carrera } = partida;
  const frenos = [];
  const anio = mundo.anio;

  // Lo que el profe le aconseja esta semana (con el estado de antes de jugarla; ver engine/carrera/consejos.js).
  const consejosDelProfe = consejosDeLaSemana(partida).consejos;

  // 1. Entrenamiento: en Mirandela, los turnos del centro y sus franjas propias; si no, su plantilla con su profe.
  if (pedido !== undefined) pedirAlProfe(usuario, pedido);
  // Con `semanaDelProfe` la arma el profe todas las semanas y la plantilla propia no se toca (v0.81, ver engine/carrera/planDelProfe.js).
  // En Mirandela los turnos los pone el centro y sus franjas propias se guardan aparte (v0.82, ver engine/carrera/semanaDelCentro.js).
  const enMirandela = contextoDeEntrenamientoDelUsuario(mundo, usuario);
  const plan = planDelProfe(partida, plantilla ?? plantillaPropia(partida));
  const armaElProfe = Boolean(usuario.semanaDelProfe && plan && !enMirandela);
  const elegida = plantilla ?? (armaElProfe || enMirandela ? plan.plantilla : suSemana(partida));
  const conElPlan = Boolean(plan) && esLaMismaSemana(elegida, plan.plantilla);
  const pedida = enMirandela ? structuredClone(elegida ?? {}) : conElEstudioElegido(partida, elegida, decisiones); // el estudio que eligió vale solo esta semana: no va a lo que se guarda
  const ajustar = (propuesta) => ajustarPlantilla(partida, propuesta, new Set(partida.profesDeClases), turnosDelUsuario(mundo, usuario));
  const { plantilla: semana, ajustes } = enMirandela ? { plantilla: structuredClone(plan.plantilla), ajustes: [] } : ajustar(pedida);
  if (!enMirandela) ajustes.push(...ponerElEstudio(partida, semana));
  const ajustada = structuredClone(semana);
  if (enMirandela) usuario.plantillaEnElCentro = franjasPropias(plan);
  else if (!armaElProfe || !usuario.plantilla) {
    guardarSuSemana(partida, elegida ?? ajustar(null).plantilla);
    if (decisiones.modoDelPlan) usuario.modoDelPlan = decisiones.modoDelPlan;
    else if (decisiones.modoDelPlan === null) delete usuario.modoDelPlan;
  }
  // Un módulo del curso de entrenador ocupa el fin de semana: no entrena ni juega torneos de esa fecha.
  // Antes de jugar, lo que puede pagar: la plata decide qué clases, torneos y curso se hacen.
  if (decisiones.prestamo) partida.ultimoPrestamo = pedirPrestamo(partida.economia, decisiones.prestamo.origen, decisiones.prestamo.monto, usuario.edad);
  // Un campamento tiene el lugar de la semana (el curso va primero) y no deja jugar torneos individuales.
  const moduloPedido = decisiones.curso ? moduloDeEstaSemana(partida) : null;
  const campamentoPedido = decisiones.campamento && !moduloPedido && puedeIrDeCampamento(partida, decisiones.campamento).ok ? decisiones.campamento : null;
  const plata = prepararSemana(partida, { plantilla: semana, inscripciones, modulo: moduloPedido, campamento: campamentoPedido });
  const campamento = plata.campamento;
  const modulo = plata.modulo;
  inscripciones = plata.inscripciones;
  const pagada = structuredClone(semana);
  if (campamento) {
    Object.assign(semana, plantillaDeCampamento(campamento));
    registrarCampamento(partida, campamento);
  }
  const conCampamento = structuredClone(semana);
  const viajesAntes = usuario.historial.viajes.length;
  if (modulo) {
    for (const [dia, franja] of CURSOS.franjasDelModulo) semana[dia][franja] = { tipo: 'curso' };
    inscripciones = sinTorneosPropios(inscripciones);
  }
  const conCurso = structuredClone(semana);
  // Con el embarazo (v0.177.0) entrena más suave: ver engine/carrera/hogar.js.
  const licencia = licenciaDeLaJugadora(partida);
  const comoEntrena = semanaConElEmbarazo(partida, semana);
  const lesionAntes = usuario.estado.lesion;
  const atributosAntes = { ...usuario.atributos };
  let entrenamiento;
  let resultadoPedido = null;
  if (enMirandela) {
    const { profe, nivelSparring } = enMirandela;
    resultadoPedido = resolverPedido(usuario, profe, puestoDelUsuario(partida), azar);
    entrenamiento = simularSemana(usuario, conEjerciciosDelCentro(comoEntrena, usuario, azar), { azar, ...conSuEquipo(usuario, { profe, nivelSparring }) });
  } else {
    const club = clubDe(mundo, usuario);
    const profe = profeDelJugador(club, usuario);
    resultadoPedido = resolverPedido(usuario, profe, puestoDelUsuario(partida), azar);
    const { nivelSparring, freno } = entrenarConElGrupo(partida);
    if (freno) frenos.push(freno);
    const suyos = conSuEquipo(usuario, { profe, nivelSparring });
    entrenamiento = simularSemana(usuario, conEjerciciosDelProfe(partida, comoEntrena, suyos.profe), { azar, club, ...suyos, buscarProfe: (id) => buscarProfe(mundo, id) });
  }
  semanaConSuEquipo(usuario, entrenamiento);
  descansarEnSuCasa(partida);

  Object.assign(entrenamiento, { semanaJugada: { anio, semana: mundo.semana }, enElCentro: Boolean(enMirandela), atributosAntes, atributosTrasEntrenar: { ...usuario.atributos } });
  // Lo previsto, lo realizado y lo que costó cada franja (con los precios de antes de cerrar la cuenta): ver engine/carrera/cronologia.js.
  const cronologia = armarCronologia({
    cuenta: partida.economia, formacion: usuario.formacion, ajustes, reemplazos: plata.reemplazos, filas: entrenamiento.cronologia, semanaJugada: entrenamiento.semanaJugada, campamento, modulo,
    etapas: { pedida: completa(pedida), ajustada, pagada, conCampamento, conCurso }, delCentro: Boolean(enMirandela),
  });
  // Quien juega la semana en vivo (api/enVivo.js) lo recibe acá, antes de cualquier partido: es lo ya calculado y no depende de ellos.
  decisiones.alEntrenar?.(resumenDelEntrenamiento({ entrenamiento, ajustes, pedido: resultadoPedido }));

  // Qué consejos siguió: según lo que armó, el pico de carga que tuvo y cuánto fue al club; mueve la relación con el profe.
  registrarSeguimiento(partida, consejosDelProfe, {
    plantilla: semana, pico: usuario.carga?.pico ?? 1, pedido: usuario.pedidoAlProfe?.ejercicio ?? null, campamento, sesionesDeClub: entrenamiento.sesionesDeClub, conElPlan,
    sinPlata: plata.bloqueos.map((b) => b.concepto),
  });

  // 2. El mundo avanza con el usuario adentro.
  const semanaDeJuego = mundo.semana;
  inscripciones = conLaFalta(partida, decisiones, inscripciones);
  const companero = companeroDelUsuario(partida);
  const pedidoDeDobles = decisiones.pideElDobles ? { jugador: usuario, respuestas: [] } : null;
  const enLasQueJuega = conElEmbarazo(partida, conLaLesion(partida, decisiones, inscripciones));
  if (licencia === 'parada') guardarElRankingMundial(partida);
  const r = avanzarSemanaMundo(mundo, azar, { jugadorUsuario: usuario, inscripcionesUsuario: enLasQueJuega, jugarPartidoDe: jugarLosDelUsuario(partida, jugarPartidoDe), decidirAbandono, alAbrirEvento: decisiones.alAbrirEvento, pedidoDeDobles, conPuntosPromedio: licencia === 'parada' ? [usuario.id] : [] });
  const ocupado = loQueLoOcupa({ curso: modulo, campamento });
  const viajo = usuario.historial.viajes.length > viajesAntes || r.continentales.some((t) => t.viajaron.includes(usuario.id));
  const { seCobran, avisos: sinJugar } = cerrarInscripciones({ usuario, pedidas: decisiones.inscripciones ?? {}, pagadas: inscripciones, r, semana: semanaDeJuego, ocupado, viajo, concentrado: Boolean(enMirandela?.concentracion) });
  const faltas = cerrarFalta(partida, { r, inscripciones, hoy: semanaAbsoluta(anio, semanaDeJuego) });
  if (faltas.length) frenos.push({ tipo: 'faltaAlEquipo', avisos: faltas });
  const sinEl = avisosDelEquipoSinEl(partida, r, enLasQueJuega);
  if (sinEl.length) frenos.push({ tipo: 'equipoSinEl', avisos: sinEl });
  if (sinJugar.length) frenos.push({ tipo: 'inscripcionesSinJugar', avisos: sinJugar });
  const noJugados = torneosQueNoJugo({
    pedidos: anotadosAfuera(decisiones), pagados: inscripciones.internacional?.torneos ?? [], internacional: r.internacional, anio, semana: semanaDeJuego,
    ocupado, viajo,
  });
  if (noJugados.length) frenos.push({ tipo: 'torneosDeAfuera', avisos: noJugados });
  const avisosDeLaPareja = cerrarSemanaDeLaPareja(partida, { torneosAbiertos: r.torneosAbiertos ?? [], companero });
  if (avisosDeLaPareja.length) frenos.push({ tipo: 'parejaDeDobles', avisos: avisosDeLaPareja });
  if (pedidoDeDobles) frenos.push({ tipo: 'pedidoDeDobles', respuestas: pedidoDeDobles.respuestas });
  if (r.vidaDeClubes) quitarOfertasDeClubesCerrados(partida.ofertasPendientes, r.vidaDeClubes.cerraron);

  // 3. Lo que ganó, el curso, la relación con el profe y lo que frena.
  if (modulo) {
    const { nivel, completoNivel } = registrarModulo(usuario.formacion, modulo);
    if (completoNivel) frenos.push({ tipo: 'cursoCompleto', nivel });
  }
  const recibido = avanzarEnLaCarrera(usuario, entrenamiento.consumos.franjas.facultad ?? 0);
  if (recibido) frenos.push({ tipo: 'seRecibio', carrera: recibido, opciones: formasDeTrabajarMas(partida) });
  const { titulos, podio } = registrarSemana(carrera, usuario, r);
  carrera.torneos.push(...anotarNombres(torneosDeLaSemana(r, usuario.id, { anio, semana: semanaDeJuego }), usuario, () => todosLosJugadores(mundo)));
  if (podio) cambiarRelacion(usuario, RELACION_PROFE.porPodio);
  frenos.push(...liquidarSemana(partida, { entrenamiento, inscripciones: seCobran, modulo, campamento, titulos, internacional: r.internacional, viajesAntes, anioAntes: anio, bloqueos: plata.bloqueos }));
  frenos.push(...revisarLaBeca(partida, r, anio, semanaDeJuego)); // después de pagar: el viaje de esta semana sale de la beca que tenía
  if (frenos.some((f) => f.tipo === 'quiebra')) {
    cerrarEtapaJugador(partida, 'economia');
    return cerrar(partida, { entrenamiento, ajustes, pedido: resultadoPedido, cronologia, mundo: r, titulos, frenos });
  }

  const lesion = usuario.estado.lesion;
  if (lesion && lesion !== lesionAntes) {
    if (lesion.terminaCarrera) {
      cerrarEtapaJugador(partida, 'lesion');
      frenos.push({ tipo: 'carreraTerminada', lesion });
      return cerrar(partida, { entrenamiento, ajustes, pedido: resultadoPedido, cronologia, mundo: r, titulos, frenos });
    }
    frenos.push({ tipo: 'lesion', lesion });
  }

  const ofertasClub = [...(r.libroDePases?.ofertas ?? []), ...ofertasPorInterescuelas(mundo, usuario, r, azar)];
  if (ofertasClub.length) {
    partida.ofertasPendientes.clubes = ofertasClub;
    frenos.push({ tipo: 'ofertaClub', ofertas: ofertasClub });
  }
  if (r.libroDePases) frenos.push({ tipo: 'libroDePases', hasta: mundo.semana - 1 + LIBRO_DE_PASES.ventanaSemanas - 1 });
  const volvio = r.europa?.mercado?.volvieron.find((v) => v.id === usuario.id);
  if (volvio) frenos.push({ tipo: 'volvioDeEuropa', equipo: volvio.equipo, division: volvio.division, porSuCuenta: Boolean(volvio.porSuCuenta) });
  const nuevasDeEuropa = (r.europa?.mercado?.ofertasUsuario ?? []).filter((o) => !partida.ofertasEuropaVistas?.includes(o.id));
  if (nuevasDeEuropa.length) {
    const { ofertasUsuario } = r.europa.mercado;
    partida.ofertasEuropaVistas = ofertasUsuario.map((o) => o.id);
    const deRenovar = ofertasUsuario.find((o) => o.renovacion);
    frenos.push(deRenovar ? { tipo: 'renovarEnEuropa', oferta: deRenovar } : { tipo: 'ofertaEuropa', ofertas: ofertasUsuario });
  }
  const deLaSeleccion = avisosDeLaSeleccion(partida, r, decisiones);
  if (deLaSeleccion.length) frenos.push({ tipo: 'seleccion', avisos: deLaSeleccion });
  if (mundo.semana === SEMANA_INICIO_TEMPORADA) frenos.push({ tipo: 'finDeTemporada' });
  if (!modulo) {
    const disponible = eventosDeLaSemana(mundo).find((e) => puedeAnotarseAlModulo(usuario.formacion, e, { edad: usuario.edad, practica: usuario.experienciaEntrenador ?? 0 }).ok);
    if (disponible) frenos.push({ tipo: 'cursoDisponible', evento: disponible.detalle });
  }

  // 4. Fin de año: foto del año, ocupación por elegir y ofertas para entrenar.
  if (mundo.anio !== anio) {
    registrarAnio(carrera, mundo, usuario, anio);
    frenos.push({ tipo: 'finDeAnio', anio });
    frenos.push(...revisarMetas(partida));
    if (usuario.edad === VIDA.finEscuela) frenos.push({ tipo: 'elegirOcupacion', opciones: terminarLaEscuela(usuario) });
    const ofertas = ofertasParaEntrenar(partida);
    if (ofertas.length) {
      partida.ofertasPendientes.entrenador = ofertas;
      frenos.push({ tipo: 'ofertaEntrenador', ofertas });
    }
  }
  frenos.push(...avanzarEventos(partida, entrenamiento.consumos.franjas.familia ?? 0), ...semanaDeLaCasa(partida)); // después de los eventos: hoy puede haber nacido un hijo
  return cerrar(partida, { entrenamiento, ajustes, pedido: resultadoPedido, cronologia, mundo: r, titulos, frenos });
}

/** El módulo del curso de entrenador de esta semana si lo puede hacer (null si no). */
function moduloDeEstaSemana(partida) {
  const { mundo, usuario } = partida;
  return eventosDeLaSemana(mundo).find((e) => puedeAnotarseAlModulo(usuario.formacion, e, { edad: usuario.edad, practica: usuario.experienciaEntrenador ?? 0 }).ok) ?? null;
}

/** La plantilla con las 21 franjas (las que faltan, libres): lo previsto puede venir incompleto de una partida nueva. */
function completa(plantilla) {
  return Object.fromEntries(DIAS.map((dia) => [dia, Object.fromEntries(FRANJAS.map((franja) => [franja, plantilla?.[dia]?.[franja] ?? { tipo: 'libre' }]))]));
}

function cerrar(partida, resumen) {
  anotarHastaDonde(partida);
  const { atributosAntes: antes, atributosTrasEntrenar: trasEntrenar } = resumen.entrenamiento;
  const atributos = cambiosDeAtributos({ antes, trasEntrenar, despues: partida.usuario.atributos }, resumen.entrenamiento);
  partida.ultimaSemana = { anio: partida.mundo.anio, semana: partida.mundo.semana, frenos: resumen.frenos.map((f) => f.tipo), entrenamiento: resumenDelEntrenamiento(resumen), cronologia: resumen.cronologia, atributos };
  return resumen;
}

/**
 * Lo que pasó en el entrenamiento de la semana (v0.67.0): la semana en que se jugó, cada sesión con su estado del día y lo que ganó, las
 * franjas que no se hicieron, lo que se le ajustó de la plantilla y el pedido al profe (sin la chance). Es lo ya calculado: no se recalcula ni
 * gasta azar. Queda en `partida.ultimaSemana.entrenamiento` y, desde la v0.67.1, llega antes de los partidos por `decisiones.alEntrenar`.
 * @param {{ entrenamiento: object, ajustes?: Array, pedido?: object|null }} semana lo que devolvió `simularSemana` más los ajustes y el pedido
 * @returns {{ anio, semana, enElCentro, sesiones, omitidas, ajustes, pedido }} JSON puro; enElCentro: si entrenó en Mirandela
 */
export function resumenDelEntrenamiento({ entrenamiento, ajustes, pedido }) {
  const { sesiones, omitidas, semanaJugada, enElCentro } = entrenamiento;
  return { ...semanaJugada, enElCentro, sesiones, omitidas, ajustes: ajustes ?? [], pedido: pedido ? { ejercicio: pedido.ejercicio, aceptado: pedido.aceptado } : null };
}

/** Un podio en el Interescuelas puede traer una oferta de club (los profes miran). */
function ofertasPorInterescuelas(mundo, usuario, r, azar) {
  const chances = INTERESCUELAS.ofertaPorPodio;
  let mejor = 0;
  for (const t of r.interescuelas ?? []) {
    const p = t.posiciones.find((x) => x.id === usuario.id);
    if (!p) continue;
    mejor = Math.max(mejor, p.nivel === 1 ? chances.campeon : p.nivel === 2 ? chances.final : p.nivel === 3 ? chances.semifinal : 0);
  }
  return mejor ? ofertasAlUsuario(mundo, usuario, azar, { extra: mejor }) : [];
}

/**
 * Ofertas para entrenar en un club, al cerrar el año: desde cierta edad (antes en el arranque de grande), con la
 * experiencia de dar clases y la reputación local. El club que ofrece es uno cercano.
 */
function ofertasParaEntrenar(partida) {
  const { usuario, mundo, azar, carrera } = partida;
  const p = PASE_A_ENTRENADOR;
  const desde = ARRANQUES[carrera.arranque].ofertaEntrenadorDesde ?? p.ofertaDesdeEdad;
  const experiencia = usuario.experienciaEntrenador ?? 0;
  if (usuario.edad < desde || experiencia < p.experienciaMinima) return [];
  const c = p.chance;
  const chance = Math.min(c.maximo, c.base + experiencia * c.porExperiencia + reputacionEn(usuario, 'local') * c.porReputacionLocal);
  if (!azar.chance(chance)) return [];
  const cercanos = [...mundo.clubes].filter((c) => !c.cerrado).sort((a, b) => distanciaKm(usuario.zona, a.zona) - distanciaKm(usuario.zona, b.zona)).slice(0, 5);
  return [{ clubId: azar.elegir(cercanos).id, rol: 'ayudante' }];
}
