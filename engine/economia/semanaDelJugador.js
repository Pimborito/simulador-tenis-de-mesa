// La plata de la semana del jugador (v0.27), en dos tiempos:
//   prepararSemana: antes de jugar, qué puede pagar (clases, psicólogo, salidas con amigos, torneos, el curso de
//     entrenador): lo que no le alcanza se bloquea; y si está en una semana de ajuste, las franjas libres pasan a changas.
//   liquidarSemana: después de jugar, lo que pasó se asienta en la cuenta (aporte de la familia, cuota, material, vida,
//     consumos, inscripciones, viajes de afuera, premios, contrato de Europa, sponsors y community manager), se cobran los préstamos y se mira la deuda.
// Los frenos que devuelve: sinPlata { bloqueos }, ayudaDeLaFamilia { monto }, semanaDeAjuste, deuda { saldo, margen },
// quiebra (la plata lo obliga a dejar de jugar) y, desde la v0.41, los de las redes (ver engine/redes/redes.js).

import { DIAS, FRANJAS } from '../../data/actividades.js';
import { PRECIOS, DEUDA, GASTOS_FIJOS } from '../../data/economia.js';
import { nivelGeneral } from '../jugador.js';
import { clubDe } from '../mundo.js';
import { torneosParaAnotarse } from '../internacional/mundoExterior.js';
import { crearPresupuesto, precio, asentar } from './cuenta.js';
import { cuotaDelClub, materialDeLaSemana, costoDeInscripcionDelUsuario, cobranElDobleDeLaInscripcion, costoDeIrAfuera, seguidoEnLaMismaCiudad, costoDelViaje, costoDelModulo, pasajeDeVuelta, ingresoDeLaFranja, premiosDeLosTitulos, premiosDelCircuito, sueldoEuropeoSemanal } from './costos.js';
import { usarLaBeca } from '../carrera/becaDeProyeccion.js';
import { aporteSemanal, parteDelAportePorEstudio } from './familia.js';
import { gastosDeSuVida, venderParaPagar } from './bienes.js';
import { nivelDeSuEquipo, pagarAlEquipoPersonal, sueldoDelEquipo } from '../carrera/equipoPersonal.js';
import { calidadDeMaterial } from './material.js';
import { cerrarLaCuenta } from './cierre.js';
import { costoDelCampamento } from '../carrera/campamento.js';
import { sinTorneosPropios } from '../carrera/inscripciones.js';
import { cerrarSemanaDeRedes, sueldoDelCommunityManager } from '../redes/redes.js';
import { ocupacionDeLaSemana } from '../carrera/escuela.js';
import { cuotaDeLaSemana } from './prestamos.js';

const NO_SE_ANOTA = new Set(['ligaEquipos', 'copaClubes', 'continental', 'selectivo', 'europa', 'internacional']);

/**
 * Lo que puede pagar esta semana. Cambia la plantilla (que ya viene ajustada a su ocupación) y las inscripciones, y
 * devuelve el módulo del curso si lo puede pagar.
 * @returns {{ plantilla, inscripciones, modulo, bloqueos: Array<{ concepto: string, detalle?: string, monto: number }>, reemplazos }}
 *   `reemplazos` (v0.69.0): las franjas que cambió por plata, `{ dia, franja, motivo: 'sinPlata' | 'changa', concepto? }`, para la cronología
 */
export function prepararSemana(partida, { plantilla, inscripciones, modulo, campamento = null }) {
  const { economia: cuenta, usuario, mundo } = partida;
  const presupuesto = crearPresupuesto(cuenta);
  const bloqueos = [];
  const reemplazos = [];
  const bloquear = (concepto, monto, detalle) => bloqueos.push({ concepto, monto, ...(detalle ? { detalle } : {}) });

  if (cuenta.enAjuste) reemplazos.push(...ponerChangas(plantilla, usuario));

  // El pasaje para volver de Europa va antes que todo: si no le alcanza, se queda.
  if (inscripciones.europa?.mercado?.vuelve) {
    const pasaje = pasajeDeVuelta(partida);
    if (!presupuesto.pedir(pasaje)) {
      bloquear('pasajeDeVuelta', pasaje);
      inscripciones = { ...inscripciones, europa: { ...inscripciones.europa, mercado: undefined } };
    }
  }

  // Un campamento se paga primero: si se hace, no hay torneos individuales esa semana.
  let campamentoPermitido = campamento;
  if (campamento) {
    const costo = costoDelCampamento(cuenta, campamento);
    if (presupuesto.pedir(costo)) inscripciones = sinTorneosPropios(inscripciones);
    else { bloquear('campamento', costo, campamento); campamentoPermitido = null; }
  }

  // Prioridad de lo que se paga: primero los torneos y el curso, después el psicólogo, las clases y las salidas.
  const permitidas = {};
  for (const [tipo, valor] of Object.entries(inscripciones)) {
    if (!valor) continue;
    if (tipo === 'internacional') {
      const aceptados = [];
      const lista = torneosParaAnotarse(mundo.anio);
      for (const id of valor.torneos ?? []) {
        const torneo = lista.find((t) => t.id === id);
        const costo = torneo ? costoDeIrAfuera(partida, torneo).monto : 0;
        if (presupuesto.pedir(costo)) aceptados.push(id);
        else bloquear('torneoInternacional', costo, torneo?.nombre);
      }
      permitidas.internacional = { ...valor, torneos: aceptados };
      continue;
    }
    const costo = NO_SE_ANOTA.has(tipo) ? 0 : costoDeInscripcionDelUsuario(partida, tipo, valor);
    if (presupuesto.pedir(costo)) permitidas[tipo] = valor;
    else bloquear('inscripcion', costo, tipo);
  }

  let moduloPermitido = modulo;
  if (modulo) {
    const costo = costoDelModulo(cuenta, Number(/Nivel (\d)/.exec(modulo.detalle)?.[1] ?? 1), usuario.formacion);
    if (!presupuesto.pedir(costo)) { bloquear('curso', costo, modulo.detalle); moduloPermitido = null; }
  }
  const costoDeFranja = (actividad) => {
    if (actividad.tipo === 'psicologo') return precio(cuenta, PRECIOS.psicologo);
    if (actividad.tipo === 'kinesiologia') return precio(cuenta, PRECIOS.kinesiologia);
    if (actividad.tipo === 'preparador') return precio(cuenta, PRECIOS.preparadorFisico);
    if (actividad.tipo === 'nutricionista') return precio(cuenta, PRECIOS.nutricionista);
    if (actividad.tipo === 'clase') return precio(cuenta, PRECIOS.clasePrivada);
    return actividad.tipo === 'hobby' ? precio(cuenta, PRECIOS.hobby[actividad.hobby] ?? 0) : 0;
  };
  // Con campamento la plantilla de la semana se reemplaza entera (no tiene nada pago): lo que la rutina tenía no se cobra ni se avisa.
  for (const tipo of campamentoPermitido ? [] : ['psicologo', 'kinesiologia', 'preparador', 'nutricionista', 'clase', 'hobby']) {
    for (const dia of DIAS) {
      for (const franja of FRANJAS) {
        const actividad = plantilla[dia][franja];
        const costo = actividad.tipo === tipo ? costoDeFranja(actividad) : 0;
        if (costo && !presupuesto.pedir(costo)) {
          bloquear(tipo === 'hobby' ? actividad.hobby : tipo, costo);
          reemplazos.push({ dia, franja, motivo: 'sinPlata', concepto: tipo === 'hobby' ? actividad.hobby : tipo });
          plantilla[dia][franja] = { tipo: 'libre' };
        }
      }
    }
  }
  return { plantilla, inscripciones: permitidas, modulo: moduloPermitido, campamento: campamentoPermitido, bloqueos, reemplazos };
}

/** En una semana de ajuste, las franjas libres o de hobby pasan a dar una mano en el club (si tiene edad). Devuelve las franjas que cambió. */
function ponerChangas(plantilla, usuario) {
  const cambiadas = [];
  if (usuario.edad < 15) return cambiadas;
  let faltan = DEUDA.ajuste.franjasDeChanga;
  for (const franja of ['tarde', 'noche']) {
    for (const dia of DIAS) {
      if (faltan <= 0) return cambiadas;
      if (['libre', 'hobby'].includes(plantilla[dia][franja].tipo)) {
        plantilla[dia][franja] = { tipo: 'manoEnElClub' };
        cambiadas.push({ dia, franja, motivo: 'changa' });
        faltan -= 1;
      }
    }
  }
  return cambiadas;
}

/**
 * Lo que cuesta una franja de una actividad paga, a precios de hoy (v0.74.0): la clase particular, el psicólogo, el preparador, el nutricionista,
 * la kinesiología y los hobbies con plata. Es el único lugar donde sale ese precio: lo usan `costoDeLaFranja` y el catálogo de `ver plantilla`.
 * El viaje no entra: depende de la distancia y no de la actividad.
 * @param {string} clave la actividad (`clase`, `psicologo`, `preparador`, `nutricionista`, `kinesiologia` o `hobby`)
 * @param {string} [hobby] cuál, si es un hobby
 * @returns {number|null} pesos de hoy, o `null` si la actividad no cuesta nada
 */
export function precioDeLaActividad(cuenta, clave, hobby = null) {
  const pesos = {
    clase: PRECIOS.clasePrivada, psicologo: PRECIOS.psicologo, preparador: PRECIOS.preparadorFisico,
    nutricionista: PRECIOS.nutricionista, kinesiologia: PRECIOS.kinesiologia,
  }[clave] ?? (clave === 'hobby' ? PRECIOS.hobby[hobby] : 0);
  return pesos ? precio(cuenta, pesos) : null;
}

/** Lo que cuestan las franjas pagas de una semana, a precios de hoy. `sinSalud`: sin contar la kinesiología ni el psicólogo, que no son un gusto. */
export function gastoEnFranjas(cuenta, plantilla, { sinSalud = false } = {}) {
  const loQueSale = ({ tipo, hobby }) => (sinSalud && ['kinesiologia', 'psicologo'].includes(tipo) ? 0 : precioDeLaActividad(cuenta, tipo, hobby) ?? 0);
  return DIAS.reduce((suma, dia) => suma + FRANJAS.reduce((s, franja) => s + (plantilla?.[dia]?.[franja] ? loQueSale(plantilla[dia][franja]) : 0), 0), 0);
}

const TRABAJOS = ['trabajo', 'darClases', 'manoEnElClub'];
const loQueGasto = (cuenta) => Object.values(cuenta.semana.gastos).reduce((suma, monto) => suma + monto, 0);
const suCuota = ({ economia, mundo, usuario }) => cuotaDelClub(economia, clubDe(mundo, usuario), usuario);
const suMaterial = ({ economia, usuario }) => materialDeLaSemana(economia, nivelGeneral(usuario), Boolean(usuario.beca), calidadDeMaterial(usuario));

/** El aporte de la familia sigue lo que gasta: lo de la semana pasada, con un piso de cuota y material (ver aporteSemanal). */
function aporteDeEstaSemana(partida, gastoDeLaSemanaPasada) {
  const { economia, usuario } = partida;
  return aporteSemanal(economia, usuario.edad, Math.max(gastoDeLaSemanaPasada, suCuota(partida) + suMaterial(partida)), parteDelAportePorEstudio(usuario));
}

/**
 * Lo que le queda por semana viviendo en el país, antes de pagar torneos y las franjas pagas de su semana: el aporte, el trabajo y las marcas, menos la cuota, el material,
 * la vida con su casa y su auto, los viajes al club, su equipo personal, el community manager y las cuotas de los préstamos. Es una cuenta con lo de hoy: no sortea nada ni toca la cuenta.
 * @param {object} plantilla la semana: de ahí sale lo que trabaja
 */
export function loQueLeQueda(partida, plantilla) {
  const { economia: cuenta, usuario, redes } = partida;
  const trabaja = DIAS.reduce((suma, dia) => suma + FRANJAS.reduce((s, franja) => {
    const tipo = ocupacionDeLaSemana(partida, dia, franja) ?? plantilla?.[dia]?.[franja]?.tipo;
    return s + (TRABAJOS.includes(tipo) ? ingresoDeLaFranja(cuenta, tipo, usuario.formacion) : 0);
  }, 0), 0);
  const marcas = (redes?.contratos ?? []).reduce((suma, c) => suma + precio(cuenta, c.pagoSemanal), 0);
  const cuotas = cuenta.prestamos.reduce((suma, p) => { const { capital, interes } = cuotaDeLaSemana(p); return suma + capital + interes; }, 0);
  const { vida, vivienda, auto, hijos } = gastosDeSuVida(partida);
  return aporteDeEstaSemana(partida, loQueGasto(cuenta)) + trabaja + marcas - suCuota(partida) - suMaterial(partida) - vida - vivienda - auto - hijos
    - (cuenta.semana.gastos.viajes ?? 0) - sueldoDelEquipo(cuenta, nivelDeSuEquipo(usuario)) - (redes?.communityManager ? sueldoDelCommunityManager(partida) : 0) - cuotas;
}

/**
 * Lo que cuesta y lo que paga una franja ya jugada (v0.69.0), con los mismos precios con que `liquidarSemana` asienta la semana: el viaje, la clase,
 * el psicólogo, el preparador, el nutricionista, la kinesiología, la salida y lo que se cobra por trabajar, dar clases o dar una mano en el club.
 * El campamento, el curso, las inscripciones y los torneos se cobran enteros y no se reparten por franja. No asienta nada.
 * @param {object} cuenta la cuenta de la partida
 * @param {{ viajeUnidades?: number, clases?: number, franjas?: object, hobby?: string }} consumo lo que consumió esa franja (`resumen.cronologia[].consumo`)
 * @param {object} [formacion] la suya: con un título, algunas franjas pagan más
 * @returns {{ gasto: number, ingreso: number }} pesos de hoy
 */
export function costoDeLaFranja(cuenta, consumo, formacion) {
  const franjas = consumo.franjas ?? {};
  const veces = (clave) => franjas[clave] ?? 0;
  const gasto = (consumo.viajeUnidades ?? 0) * precio(cuenta, PRECIOS.viajeUnidad)
    + (consumo.clases ?? 0) * precioDeLaActividad(cuenta, 'clase')
    + veces('psicologo') * precioDeLaActividad(cuenta, 'psicologo')
    + veces('preparador') * precioDeLaActividad(cuenta, 'preparador')
    + veces('nutricionista') * precioDeLaActividad(cuenta, 'nutricionista')
    + veces('kinesiologia') * precioDeLaActividad(cuenta, 'kinesiologia')
    + (consumo.hobby ? precioDeLaActividad(cuenta, 'hobby', consumo.hobby) ?? 0 : 0);
  const ingreso = ['trabajo', 'darClases', 'manoEnElClub'].reduce((suma, clave) => suma + veces(clave) * ingresoDeLaFranja(cuenta, clave, formacion), 0);
  return { gasto, ingreso };
}

/**
 * Asienta la semana que pasó y cierra la cuenta.
 * @param {object} semana { entrenamiento (de simularSemana), inscripciones (las que se cobran: ver cerrarInscripciones de engine/carrera/inscripciones.js), modulo, campamento (su tipo si fue), titulos,
 *   internacional (lo jugado del circuito, para los premios), viajesAntes (cantidad de viajes anotados antes de jugar), anioAntes, bloqueos }
 * @returns {Array} frenos de la economía
 */
export function liquidarSemana(partida, { entrenamiento, inscripciones, modulo, campamento = null, titulos, internacional = [], viajesAntes, anioAntes, bloqueos }) {
  const { economia: cuenta, usuario, mundo } = partida;
  const gastoDeLaSemanaPasada = loQueGasto(cuenta);
  cuenta.semana = { ingresos: {}, gastos: {} };
  const afuera = usuario.residencia;
  const { consumos } = entrenamiento;

  asentar(cuenta, 'ingreso', 'aporteFamiliar', aporteDeEstaSemana(partida, gastoDeLaSemanaPasada));
  const deSuVida = gastosDeSuVida(partida); // la casa y el auto se pagan aunque viva afuera
  asentar(cuenta, 'gasto', 'gastosDeLaCasa', deSuVida.vivienda);
  asentar(cuenta, 'gasto', 'gastosDelAuto', deSuVida.auto);
  asentar(cuenta, 'gasto', 'gastosDeLosHijos', deSuVida.hijos);
  if (afuera) {
    asentar(cuenta, 'ingreso', 'contratoEuropeo', sueldoEuropeoSemanal(cuenta, afuera.sueldo ?? 0));
    asentar(cuenta, 'gasto', 'vidaAfuera', precio(cuenta, GASTOS_FIJOS.vidaAfuera));
  } else {
    asentar(cuenta, 'gasto', 'cuotaDelClub', suCuota(partida));
    asentar(cuenta, 'gasto', 'vida', deSuVida.vida);
  }
  asentar(cuenta, 'gasto', 'material', suMaterial(partida));

  asentar(cuenta, 'gasto', 'viajes', consumos.viajeUnidades * precio(cuenta, PRECIOS.viajeUnidad));
  asentar(cuenta, 'gasto', 'clasesParticulares', entrenamiento.clases * precio(cuenta, PRECIOS.clasePrivada));
  if (campamento) asentar(cuenta, 'gasto', 'campamento', costoDelCampamento(cuenta, campamento));
  asentar(cuenta, 'gasto', 'psicologo', (consumos.franjas.psicologo ?? 0) * precio(cuenta, PRECIOS.psicologo));
  asentar(cuenta, 'gasto', 'preparador', (consumos.franjas.preparador ?? 0) * precio(cuenta, PRECIOS.preparadorFisico));
  asentar(cuenta, 'gasto', 'nutricionista', (consumos.franjas.nutricionista ?? 0) * precio(cuenta, PRECIOS.nutricionista));
  asentar(cuenta, 'gasto', 'kinesiologia', (consumos.franjas.kinesiologia ?? 0) * precio(cuenta, PRECIOS.kinesiologia));
  for (const [hobby, veces] of Object.entries(entrenamiento.hobbies)) asentar(cuenta, 'gasto', 'salidas', veces * precio(cuenta, PRECIOS.hobby[hobby] ?? 0));
  for (const actividad of TRABAJOS) {
    asentar(cuenta, 'ingreso', actividad, (consumos.franjas[actividad] ?? 0) * ingresoDeLaFranja(cuenta, actividad, usuario.formacion));
  }

  for (const [tipo, valor] of Object.entries(inscripciones)) {
    const costo = costoDeInscripcionDelUsuario(partida, tipo, valor);
    // Dar W.O. no devuelve la inscripción y, sin aviso, a veces se cobra el doble.
    asentar(cuenta, 'gasto', 'inscripciones', cobranElDobleDeLaInscripcion(partida.azar, valor) ? costo * 2 : costo);
  }
  if (modulo) asentar(cuenta, 'gasto', 'curso', costoDelModulo(cuenta, Number(/Nivel (\d)/.exec(modulo.detalle)?.[1] ?? 1), usuario.formacion));
  const viajes = usuario.historial.viajes;
  for (let i = viajesAntes; i < viajes.length; i++) {
    // Dos torneos en la misma ciudad en semanas seguidas son un solo viaje.
    if (viajes[i].pagaLaFederacion || seguidoEnLaMismaCiudad(viajes[i - 1], viajes[i])) continue;
    if (usarLaBeca(usuario, viajes[i].destino)) continue;
    asentar(cuenta, 'gasto', 'torneosDeAfuera', costoDelViaje(cuenta, viajes[i]));
  }
  asentar(cuenta, 'ingreso', 'premios', premiosDeLosTitulos(cuenta, titulos) + premiosDelCircuito(cuenta, internacional, usuario.id));
  // Redes y sponsors (v0.41): lo que publicó en sus franjas, el community manager y lo que pagan las marcas.
  const deRedes = cerrarSemanaDeRedes(partida, { publicadas: consumos.franjas.publicar ?? 0, titulos });
  const { sueldo, frenos: delEquipo } = pagarAlEquipoPersonal(partida); // después de lo de la semana: en rojo se van
  asentar(cuenta, 'gasto', 'equipoPersonal', sueldo);
  const vendidos = venderParaPagar(partida);

  return [...delEquipo, ...vendidos, ...cerrarLaCuenta(partida, anioAntes, { puedeQuebrar: true }), ...deRedes, ...(bloqueos.length ? [{ tipo: 'sinPlata', bloqueos }] : [])];
}
