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
import { cuotaDelClub, materialDeLaSemana, costoDeInscripcionDelUsuario, cobranElDobleDeLaInscripcion, costoDeTorneoInternacional, costoDelViaje, destinoDelTorneo, costoDelModulo, ingresoDeLaFranja, premiosDeLosTitulos, sueldoEuropeoSemanal } from './costos.js';
import { aporteSemanal, gastoDeVida } from './familia.js';
import { calidadDeMaterial } from './material.js';
import { cerrarLaCuenta } from './cierre.js';
import { costoDelCampamento } from '../carrera/campamento.js';
import { cerrarSemanaDeRedes } from '../redes/redes.js';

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

  // Un campamento se paga primero: si se hace, no hay torneos individuales esa semana.
  let campamentoPermitido = campamento;
  if (campamento) {
    const costo = costoDelCampamento(cuenta, campamento);
    if (presupuesto.pedir(costo)) inscripciones = Object.fromEntries(Object.entries(inscripciones).filter(([clave]) => ['ligaEquipos', 'copaClubes'].includes(clave)));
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
        const costo = torneo ? costoDeTorneoInternacional(cuenta, destinoDelTorneo(torneo)) : 0;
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
    const costo = costoDelModulo(cuenta, Number(/Nivel (\d)/.exec(modulo.detalle)?.[1] ?? 1));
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

/** Si el viaje es el mismo que el anterior: otro torneo de la misma ciudad la semana siguiente. */
function seguidoEnLaMismaCiudad(anterior, viaje) {
  return Boolean(anterior && viaje.ciudad && anterior.ciudad === viaje.ciudad && anterior.anio === viaje.anio && viaje.semana === anterior.semana + 1);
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

/**
 * Lo que cuesta y lo que paga una franja ya jugada (v0.69.0), con los mismos precios con que `liquidarSemana` asienta la semana: el viaje, la clase,
 * el psicólogo, el preparador, el nutricionista, la kinesiología, la salida y lo que se cobra por trabajar, dar clases o dar una mano en el club.
 * El campamento, el curso, las inscripciones y los torneos se cobran enteros y no se reparten por franja. No asienta nada.
 * @param {object} cuenta la cuenta de la partida
 * @param {{ viajeUnidades?: number, clases?: number, franjas?: object, hobby?: string }} consumo lo que consumió esa franja (`resumen.cronologia[].consumo`)
 * @returns {{ gasto: number, ingreso: number }} pesos de hoy
 */
export function costoDeLaFranja(cuenta, consumo) {
  const franjas = consumo.franjas ?? {};
  const veces = (clave) => franjas[clave] ?? 0;
  const gasto = (consumo.viajeUnidades ?? 0) * precio(cuenta, PRECIOS.viajeUnidad)
    + (consumo.clases ?? 0) * precioDeLaActividad(cuenta, 'clase')
    + veces('psicologo') * precioDeLaActividad(cuenta, 'psicologo')
    + veces('preparador') * precioDeLaActividad(cuenta, 'preparador')
    + veces('nutricionista') * precioDeLaActividad(cuenta, 'nutricionista')
    + veces('kinesiologia') * precioDeLaActividad(cuenta, 'kinesiologia')
    + (consumo.hobby ? precioDeLaActividad(cuenta, 'hobby', consumo.hobby) ?? 0 : 0);
  const ingreso = ['trabajo', 'darClases', 'manoEnElClub'].reduce((suma, clave) => suma + veces(clave) * ingresoDeLaFranja(cuenta, clave), 0);
  return { gasto, ingreso };
}

/**
 * Asienta la semana que pasó y cierra la cuenta.
 * @param {object} semana { entrenamiento (de simularSemana), inscripciones (las que se pagaron), modulo, campamento (su tipo si fue), titulos,
 *   viajesAntes (cantidad de viajes anotados antes de jugar), anioAntes, bloqueos }
 * @returns {Array} frenos de la economía
 */
export function liquidarSemana(partida, { entrenamiento, inscripciones, modulo, campamento = null, titulos, viajesAntes, anioAntes, bloqueos }) {
  const { economia: cuenta, usuario, mundo } = partida;
  const gastoDeLaSemanaPasada = Object.values(cuenta.semana.gastos).reduce((suma, monto) => suma + monto, 0);
  cuenta.semana = { ingresos: {}, gastos: {} };
  const edad = usuario.edad;
  const club = clubDe(mundo, usuario);
  const afuera = usuario.residencia;
  const { consumos } = entrenamiento;

  // El aporte sigue lo que gasta: lo de la semana pasada, con un piso de cuota y material (ver aporteSemanal).
  const gastoFijo = cuotaDelClub(cuenta, club, usuario) + materialDeLaSemana(cuenta, nivelGeneral(usuario), Boolean(usuario.beca), calidadDeMaterial(usuario));
  asentar(cuenta, 'ingreso', 'aporteFamiliar', aporteSemanal(cuenta, edad, Math.max(gastoDeLaSemanaPasada, gastoFijo)));
  if (afuera) {
    asentar(cuenta, 'ingreso', 'contratoEuropeo', sueldoEuropeoSemanal(cuenta, afuera.sueldo ?? 0));
    asentar(cuenta, 'gasto', 'vidaAfuera', precio(cuenta, GASTOS_FIJOS.vidaAfuera));
  } else {
    asentar(cuenta, 'gasto', 'cuotaDelClub', cuotaDelClub(cuenta, club, usuario));
    asentar(cuenta, 'gasto', 'vida', gastoDeVida(cuenta, edad));
  }
  asentar(cuenta, 'gasto', 'material', materialDeLaSemana(cuenta, nivelGeneral(usuario), Boolean(usuario.beca), calidadDeMaterial(usuario)));

  asentar(cuenta, 'gasto', 'viajes', consumos.viajeUnidades * precio(cuenta, PRECIOS.viajeUnidad));
  asentar(cuenta, 'gasto', 'clasesParticulares', entrenamiento.clases * precio(cuenta, PRECIOS.clasePrivada));
  if (campamento) asentar(cuenta, 'gasto', 'campamento', costoDelCampamento(cuenta, campamento));
  asentar(cuenta, 'gasto', 'psicologo', (consumos.franjas.psicologo ?? 0) * precio(cuenta, PRECIOS.psicologo));
  asentar(cuenta, 'gasto', 'preparador', (consumos.franjas.preparador ?? 0) * precio(cuenta, PRECIOS.preparadorFisico));
  asentar(cuenta, 'gasto', 'nutricionista', (consumos.franjas.nutricionista ?? 0) * precio(cuenta, PRECIOS.nutricionista));
  asentar(cuenta, 'gasto', 'kinesiologia', (consumos.franjas.kinesiologia ?? 0) * precio(cuenta, PRECIOS.kinesiologia));
  for (const [hobby, veces] of Object.entries(entrenamiento.hobbies)) asentar(cuenta, 'gasto', 'salidas', veces * precio(cuenta, PRECIOS.hobby[hobby] ?? 0));
  for (const actividad of ['trabajo', 'darClases', 'manoEnElClub']) {
    asentar(cuenta, 'ingreso', actividad, (consumos.franjas[actividad] ?? 0) * ingresoDeLaFranja(cuenta, actividad));
  }

  for (const [tipo, valor] of Object.entries(inscripciones)) {
    if (!valor || tipo === 'internacional' || NO_SE_ANOTA.has(tipo)) continue;
    const costo = costoDeInscripcionDelUsuario(partida, tipo, valor);
    // Dar W.O. no devuelve la inscripción y, sin aviso, a veces se cobra el doble.
    asentar(cuenta, 'gasto', 'inscripciones', cobranElDobleDeLaInscripcion(partida.azar, valor) ? costo * 2 : costo);
  }
  if (modulo) asentar(cuenta, 'gasto', 'curso', costoDelModulo(cuenta, Number(/Nivel (\d)/.exec(modulo.detalle)?.[1] ?? 1)));
  const viajes = usuario.historial.viajes;
  for (let i = viajesAntes; i < viajes.length; i++) {
    // Dos torneos en la misma ciudad en semanas seguidas son un solo viaje.
    if (!viajes[i].pagaLaFederacion && !seguidoEnLaMismaCiudad(viajes[i - 1], viajes[i])) asentar(cuenta, 'gasto', 'torneosDeAfuera', costoDelViaje(cuenta, viajes[i]));
  }
  asentar(cuenta, 'ingreso', 'premios', premiosDeLosTitulos(cuenta, titulos));
  // Redes y sponsors (v0.41): lo que publicó en sus franjas, el community manager y lo que pagan las marcas.
  const deRedes = cerrarSemanaDeRedes(partida, { publicadas: consumos.franjas.publicar ?? 0, titulos });

  return [...cerrarLaCuenta(partida, anioAntes, { puedeQuebrar: true }), ...deRedes, ...(bloqueos.length ? [{ tipo: 'sinPlata', bloqueos }] : [])];
}
