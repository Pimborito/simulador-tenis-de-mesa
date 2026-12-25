// Los torneos que vienen y la plata para ir (v0.125.0; valores en data/torneosQueVienen.js): qué torneos puede jugar en las próximas semanas, lo que sale cada uno y si llega
// con lo que le queda por semana y lo que gasta hoy en clases, salidas y demás. Funciones puras: las usan la pantalla, el consejo del profe y el decisor automático.
//
// La cuenta: de acá a un torneo pasan `semanas` semanas, y en cada una le queda `loQueLeQueda` menos lo que gasta en las franjas pagas de su semana.

import { TORNEOS_QUE_VIENEN as T } from '../../data/torneosQueVienen.js';
import { EVENTOS_CALENDARIO, SEMANAS_POR_ANIO, TIPOS_EVENTO } from '../../data/calendario.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { opcionesDeInscripcion } from '../nacional/torneoAbierto.js';
import { costoDeInscripcionDelUsuario } from '../economia/costos.js';
import { pesos } from '../economia/cuenta.js';
import { gastoEnFranjas, loQueLeQueda } from '../economia/semanaDelJugador.js';
import { llenar } from '../textos.js';
import { suSemana } from './escuela.js';
import { loQueTieneParaTorneos, motivoPorQuienEs, sePaga } from './inscripciones.js';

/** El torneo de un evento del calendario, con la edad que va a tener ese día y lo que le sale; null si no se paga o no lo puede jugar. */
function torneoDelEvento(partida, evento, semanas) {
  if (!sePaga(evento.tipo)) return null;
  const { usuario, mundo } = partida;
  const pasaElAnio = evento.semana < mundo.semana;
  const eseDia = { ...partida, usuario: { ...usuario, edad: usuario.edad + (pasaElAnio ? 1 : 0) }, mundo: { ...mundo, semana: evento.semana } };
  if (motivoPorQuienEs(eseDia, evento.tipo)) return null;
  const ficha = TORNEOS_ABIERTOS[evento.tipo];
  const categoria = ficha ? opcionesDeInscripcion(eseDia.usuario, evento.semana, ficha).propia : null;
  return {
    tipo: evento.tipo, nombre: TIPOS_EVENTO[evento.tipo].nombre, detalle: evento.detalle, sede: evento.sede ?? null, evento,
    semana: evento.semana, anio: mundo.anio + (pasaElAnio ? 1 : 0), semanas, costo: costoDeInscripcionDelUsuario(eseDia, evento.tipo, { categorias: categoria ? [categoria] : [] }),
  };
}

const redondeado = (monto) => Math.max(0, Math.floor(monto / T.redondeo) * T.redondeo);

/**
 * Cómo llega con la plata a un gasto que viene.
 * @param {{ tiene: number, queda: number, gasta: number }} plata lo que tiene hoy, lo que le queda por semana antes de las franjas pagas y lo que gasta en ellas
 * @returns {{ clave: 'alcanza'|'guardando'|'noLlega', tope: number, tendria: number }} `tope`: lo que puede gastar por semana para llegar; `tendria`: con cuánto llega
 *   si no gasta en nada
 */
export function comoLlega({ tiene, queda, gasta }, semanas, costo) {
  const tendria = tiene + queda * semanas;
  const clave = tendria < costo ? 'noLlega' : tendria - gasta * semanas < costo ? 'guardando' : 'alcanza';
  return { clave, tope: redondeado((tendria - costo) / semanas), tendria: Math.max(0, Math.round(tendria)) };
}

/** Lo que puede gastar por semana, dentro de una frase: "no gastes más de $ 20.000 por semana en clases y salidas". */
export const escribirElTope = (tope) => (tope ? llenar(T.tope.hasta, { monto: pesos(tope) }) : T.tope.nada);

/**
 * Lo que puede gastar por semana para ir a todos los que pueda, de a uno por semana (el más caro). A uno que no llega ni guardando todo no lo cuenta.
 * @returns {{ tope: number|null, cuantos: number }} tope null si no hay ninguno para el que guardar
 */
function paraIrATodos(plata, torneos) {
  const porSemana = new Map();
  for (const t of torneos) porSemana.set(t.semanas, Math.max(porSemana.get(t.semanas) ?? 0, t.costo));
  let suman = 0, tope = Infinity, cuantos = 0;
  for (const [semanas, costo] of porSemana) {
    const llega = comoLlega(plata, semanas, suman + costo);
    if (llega.clave === 'noLlega') continue;
    suman += costo;
    cuantos += 1;
    tope = Math.min(tope, llega.tope);
  }
  return { tope: cuantos ? tope : null, cuantos };
}

/**
 * @param {object} partida
 * @param {{ decisiones?: object, plantilla?: object }} [op] `decisiones`: las de esta semana (lo que ya decidió pagar se descuenta); `plantilla`: la semana con la que
 *   se calcula lo que gana y gasta (por defecto, la suya)
 * @returns {{ plata: { tiene, queda, gasta }, torneos: Array<{ tipo, nombre, detalle, sede, semana, anio, semanas, costo, llega }>, paraIrATodos: { tope, cuantos } }}
 *   del más cercano al más lejano; `semanas`: cuántas faltan; `llega`: ver comoLlega
 */
export function torneosQueVienen(partida, { decisiones = {}, plantilla = decisiones.plantilla ?? suSemana(partida) } = {}) {
  const { economia, mundo } = partida;
  const plata = { tiene: loQueTieneParaTorneos(partida, decisiones), queda: loQueLeQueda(partida, plantilla), gasta: gastoEnFranjas(economia, plantilla) };
  const torneos = [];
  for (let semanas = 1; semanas <= T.semanas; semanas++) {
    const semana = ((mundo.semana + semanas - 1) % SEMANAS_POR_ANIO) + 1;
    for (const evento of EVENTOS_CALENDARIO) {
      const torneo = evento.semana === semana ? torneoDelEvento(partida, evento, semanas) : null;
      if (torneo) torneos.push({ ...torneo, llega: comoLlega(plata, semanas, torneo.costo) });
    }
  }
  return { plata, torneos, paraIrATodos: paraIrATodos(plata, torneos) };
}
