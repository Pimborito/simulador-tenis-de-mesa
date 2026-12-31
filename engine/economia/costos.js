// Lo que cuesta y lo que da cada cosa (v0.27), en pesos de hoy (ya con el índice de inflación de la cuenta). Los precios
// de base están en data/economia.js. Acá no se toca la cuenta: solo se calculan montos.

import { efectoDelTitulo } from '../carrera/estudioYTrabajo.js';
import { GASTOS_FIJOS, PRECIOS, INGRESO_POR_FRANJA, PREMIOS, MONEDA, SEMANAS_POR_MES, BONIFICACION_DEL_ABIERTO, INSCRIPCION_CON_WO, MATERIAL } from '../../data/economia.js';
import { MOTIVOS_WO } from '../../data/wo.js';
import { puestoEnElRanking } from '../nacional/rankingNacional.js';
import { COSTO_DEL_TORNEO, PREMIOS_DEL_CIRCUITO } from '../../data/internacional/circuito.js';
import { VIAJES_EUROPA } from '../../data/internacional/europa.js';
import { destinoDelTorneo, viveAfueraEn } from '../internacional/destinos.js';
import { idsDeLaSeleccion } from '../internacional/seleccion.js';
import { laBecaCubre } from '../carrera/becaDeProyeccion.js';
import { precio } from './cuenta.js';
import { tratoDeLaFamilia } from './familia.js';

/** La cuota semanal del club (con beca en ese club, no se paga; a algunas familias el club les cobra una parte: ver `trato` en FAMILIAS). */
export function cuotaDelClub(cuenta, club, usuario) {
  if (!club || usuario.beca?.clubId === club.id) return 0;
  const { cuotaDelClub: ayuda } = tratoDeLaFamilia(usuario);
  const parte = ayuda && usuario.edad < ayuda.hastaEdad ? ayuda.parte : 1;
  const { base, porNivel, desdeNivel, potencia } = GASTOS_FIJOS.cuotaDelClub;
  return precio(cuenta, (base + porNivel * Math.max(0, club.nivel - desdeNivel) ** potencia) * parte);
}

/** El material de la semana (gomas, maderas, pelotas): crece con el nivel; con beca, la mitad. */
export function materialDeLaSemana(cuenta, nivelDelJugador, conBeca, calidad = 'basico') {
  const base = GASTOS_FIJOS.material.base + GASTOS_FIJOS.material.porNivelDelJugador * nivelDelJugador;
  return precio(cuenta, (conBeca ? base / 2 : base) * (MATERIAL.calidades[calidad]?.costo ?? 1));
}

/** Lo que cuesta anotarse a un tipo de evento (0 si no cuesta). */
export function costoDeInscripcion(cuenta, tipo) {
  return precio(cuenta, PRECIOS.inscripcion[tipo] ?? 0);
}

/**
 * Lo que paga el jugador del usuario por anotarse a un evento: la inscripción, con la bonificación del Abierto a los primeros
 * del Ranking Nacional de su categoría de menores. No sortea nada (sirve para saber si le alcanza).
 * @param {object} valor lo que el usuario pidió para ese evento ({ categorias, ausencia }, o true)
 */
export function costoDeInscripcionDelUsuario(partida, tipo, valor) {
  const costo = costoDeInscripcion(partida.economia, tipo);
  if (tipo !== 'abiertoRepublica' || !costo) return costo;
  const { usuario, mundo } = partida;
  const categorias = (valor?.categorias ?? []).filter((c) => c !== 'tc' && c !== 'sub23');
  const bonificado = categorias.some((c) => {
    const puesto = puestoEnElRanking(mundo.rankingNacional, `${c}-${usuario.sexo}`, usuario.id)?.puesto;
    return puesto != null && puesto <= BONIFICACION_DEL_ABIERTO.hastaPuesto;
  });
  return bonificado ? costo * (1 - BONIFICACION_DEL_ABIERTO.descuento) : costo;
}

/** Si, además de perder la inscripción, le cobran el doble por dar W.O. sin avisar (sortea solo con motivo sin justificar). */
export function cobranElDobleDeLaInscripcion(azar, valor) {
  const ausencia = valor?.ausencia;
  if (!ausencia || ausencia.avisado !== false || MOTIVOS_WO[ausencia.motivo]?.justificado) return false;
  return azar.chance(INSCRIPCION_CON_WO.chanceDeCobrarDoble);
}

/** Un torneo de afuera según adónde hay que ir (ver COSTO_DEL_TORNEO, en dólares). */
export function costoDeTorneoInternacional(cuenta, destino) {
  return precio(cuenta, (COSTO_DEL_TORNEO[destino] ?? 0) * MONEDA.dolar);
}

/** Lo que costó un viaje anotado en el historial (los torneos por destino; la vuelta de Europa trae su costo en dólares). */
export function costoDelViaje(cuenta, viaje) {
  return COSTO_DEL_TORNEO[viaje.destino] !== undefined ? costoDeTorneoInternacional(cuenta, viaje.destino) : precio(cuenta, viaje.costo * MONEDA.dolar);
}

/** Si un viaje es el mismo que el anterior: otro torneo de la misma ciudad la semana siguiente. */
export function seguidoEnLaMismaCiudad(anterior, viaje) {
  return Boolean(anterior && viaje.ciudad && anterior.ciudad === viaje.ciudad && anterior.anio === viaje.anio && viaje.semana === anterior.semana + 1);
}

/**
 * Lo que le cuesta al usuario ir a un torneo de afuera al que se anota: nada si es en la Argentina y está en la Selección del año (paga la federación),
 * si se lo cubre la beca de proyección o si sigue en la ciudad donde jugó la semana anterior; si no, el viaje entero desde donde viva en esa fecha.
 * @param {object} torneo de torneosParaAnotarse (engine/internacional/mundoExterior.js)
 * @returns {{ monto: number, pagaLaFederacion: boolean, pagaLaBeca: boolean }}
 */
export function costoDeIrAfuera({ economia, mundo, usuario }, torneo, anio = mundo.anio) {
  const pagaLaFederacion = torneo.pais === 'argentina' && idsDeLaSeleccion(mundo, anio).has(usuario.id);
  const destino = destinoDelTorneo(torneo, viveAfueraEn(usuario, { anio, semana: torneo.semana }));
  const seguido = seguidoEnLaMismaCiudad(usuario.historial.viajes.at(-1), { ...torneo, anio });
  const pagaLaBeca = !pagaLaFederacion && !seguido && laBecaCubre(usuario, destino);
  return { monto: pagaLaFederacion || pagaLaBeca || seguido ? 0 : costoDeTorneoInternacional(economia, destino), pagaLaFederacion, pagaLaBeca };
}

/** El pasaje de quien vive en Europa y se vuelve antes de que termine su contrato. Al que fue a formarse se lo paga el centro. */
export function pasajeDeVuelta({ economia, usuario }) {
  return usuario.residencia?.tipo === 'temporada' ? precio(economia, VIAJES_EUROPA.costoVuelta * MONEDA.dolar) : 0;
}

/** El módulo de un curso de entrenador, según el nivel y sus títulos (v0.117.0). */
export function costoDelModulo(cuenta, nivel, formacion) {
  return precio(cuenta, (PRECIOS.cursoPorModulo[nivel] ?? 0) * efectoDelTitulo(formacion, 'cursos'));
}

/** Lo que paga una franja de trabajo, clases o dar una mano en el club, según sus títulos (v0.117.0). */
export function ingresoDeLaFranja(cuenta, actividad, formacion) {
  return precio(cuenta, (INGRESO_POR_FRANJA[actividad] ?? 0) * efectoDelTitulo(formacion, actividad));
}

/** Los premios por los títulos de la semana (lista de claves de carrera.titulos). */
export function premiosDeLosTitulos(cuenta, titulos) {
  return precio(cuenta, titulos.reduce((s, t) => s + (PREMIOS[t] ?? 0), 0));
}

/**
 * Los premios del circuito de la semana: lo que cobra en cada cuadro de singles que jugó, por la ronda a la que llegó.
 * @param {Array} internacional lo que devolvió jugarSemanaInternacional @param {string} id el del usuario
 */
export function premiosDelCircuito(cuenta, internacional, id) {
  const dolares = internacional.reduce((s, cuadro) => {
    const ronda = cuadro.argentinos.find((a) => a.id === id)?.ronda;
    return s + (PREMIOS_DEL_CIRCUITO[cuadro.tipo]?.[ronda - 1] ?? 0);
  }, 0);
  return precio(cuenta, dolares * MONEDA.dolar);
}

/** El sueldo de una semana de un contrato de Europa (euros por mes). */
export function sueldoEuropeoSemanal(cuenta, sueldoPorMes) {
  return precio(cuenta, (sueldoPorMes * MONEDA.euro) / SEMANAS_POR_MES);
}
