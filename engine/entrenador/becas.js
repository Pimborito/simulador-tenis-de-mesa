// Las becas y las giras que el entrenador les paga a sus alumnos (v0.98.0; números y textos en data/becas.js).
// Gira: un torneo de afuera de esta semana. El alumno entra con las mismas reglas que cualquiera (ranking y cupo argentino) y se paga solo si juega.
// Beca: una temporada en Mirandela; vive allá como los chicos de medio año (engine/internacional/mercadoEuropa.js) y se paga entera al irse.
// Lo que mejora sale del entrenamiento y los partidos de siempre, así que nunca pasa su techo. El prestigio llega según cómo le va.
//
// En `entrenador.becas` (opcional) quedan la beca en curso (`enCurso`) y el historial (`hechas`). Sin usarlas, todo da igual.

import { BECAS as B } from '../../data/becas.js';
import { MONEDA } from '../../data/economia.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { RELACION_PROFE } from '../../data/carrera.js';
import { nivelGeneral, viveAfuera } from '../jugador.js';
import { llenar } from '../textos.js';
import { juegaFederacion } from '../tmt.js';
import { precio } from '../economia/cuenta.js';
import { costoDeTorneoInternacional } from '../economia/costos.js';
import { destinoDelTorneo } from '../internacional/destinos.js';
import { cambiarRelacion } from '../carrera/profe.js';
import { sumarPrestigio } from './prestigio.js';
import { torneosDeSuEdad } from '../carrera/torneosDeAfuera.js';
import { idsDeLaSeleccion } from '../internacional/seleccion.js';
import { torneosParaAnotarse } from '../internacional/mundoExterior.js';
import { becarEnMirandela } from '../internacional/mercadoEuropa.js';

const deLasBecas = (entrenador) => (entrenador.becas ??= { enCurso: null, hechas: [] });
const unDecimal = (n) => Math.round(n * 10) / 10;

export const becaEnCurso = (entrenador) => entrenador.becas?.enCurso ?? null;
export const becasHechas = (entrenador) => entrenador.becas?.hechas ?? [];

/** Cuántas giras le quedan por pagar este año. */
export const girasQueQuedan = ({ entrenador, mundo }) => Math.max(0, B.gira.porAnio - becasHechas(entrenador).filter((h) => h.tipo === 'gira' && h.anio === mundo.anio).length);

/** Los que juegan solo los primeros del mundo (WTT Champions, Copa del Mundo, Finals) no se le pueden pagar a un alumno. */
const esPorInvitacion = (torneo) => torneo.rankingMaximo !== null;

export const costoDeLaGira = ({ economia }, torneo) => costoDeTorneoInternacional(economia, destinoDelTorneo(torneo));

export const costoDeLaBeca = ({ economia }) => precio(economia, B.beca.pasajeEnDolares * MONEDA.dolar + B.beca.semanas * B.beca.estadiaPorSemanaEnEuros * MONEDA.euro);

/** Por qué no se le puede pagar una gira a un alumno hoy, sin mirar el torneo ni la plata (null si se puede). */
export function motivoDeNoIrDeGira(partida, alumno) {
  if (!juegaFederacion(alumno)) return 'A los torneos de afuera los anota la federación, y todavía no compite en ella';
  if (alumno.estado.lesion) return 'Tiene una lesión';
  if (!girasQueQuedan(partida)) return `Ya pagaste ${B.gira.porAnio} giras este año`;
  return null;
}

/** Por qué no hace falta pagarle ese torneo (null si hace falta): a los titulares, los de la Argentina los paga la federación. */
const yaLoLleva = ({ mundo }, alumno, torneo) => (torneo.pais === 'argentina' && idsDeLaSeleccion(mundo, mundo.anio).has(alumno.id) ? 'Está en la Selección: a los de la Argentina ya lo lleva la federación' : null);

/** Por qué no se le puede pagar la beca a un alumno hoy, sin mirar la plata (null si se puede). */
export function motivoDeNoBecar({ entrenador }, alumno) {
  const [desde, hasta] = B.beca.edad;
  if (becaEnCurso(entrenador)) return 'Ya tenés una beca en curso';
  if (alumno.edad < desde || alumno.edad > hasta) return `La beca es de los ${desde} a los ${hasta} años`;
  if (!juegaFederacion(alumno)) return 'Todavía no compite en la federación';
  if (viveAfuera(alumno)) return 'Ya vive en Europa';
  if (alumno.estado.lesion) return 'Tiene una lesión';
  if ((alumno.relacionProfe ?? RELACION_PROFE.inicial) < B.beca.relacionMinima) return 'Todavía no te tiene la confianza para irse tan lejos';
  return null;
}

/**
 * Los torneos de afuera de las próximas semanas para un alumno, con lo que cuesta mandarlo y por qué no se puede ahora.
 * @param {{ semanas?: number }} [op] cuántas semanas mirar (por defecto, las de data/torneosDeAfuera.js)
 * @returns {Array<{ torneo, anio, faltan, categorias, costo: number, motivo: string|null }>} ver torneosDeSuEdad (engine/carrera/torneosDeAfuera.js)
 */
export function girasPosibles(partida, alumno, { semanas } = {}) {
  const noVa = motivoDeNoIrDeGira(partida, alumno);
  return torneosDeSuEdad(partida.mundo, alumno, { semanas }).filter((t) => !esPorInvitacion(t.torneo)).map((t) => {
    const costo = costoDeLaGira(partida, t.torneo);
    const motivo = noVa ?? yaLoLleva(partida, alumno, t.torneo) ?? (t.faltan ? `Se decide la semana que se juega: ${t.faltan === 1 ? 'falta 1 semana' : `faltan ${t.faltan} semanas`}` : partida.economia.saldo < costo ? 'No te alcanza la plata para el viaje' : null);
    return { ...t, costo, motivo };
  });
}

/**
 * Antes de que avance el mundo: reserva la plata y el tiempo de lo que decidió, y el becado se muda a Mirandela.
 * @param {object} decisiones { giras: [{ alumnoId, torneoId }], beca: alumnoId }
 * @param {object} op hacer (gasta acciones), pagable (reserva la plata) y anotar (deja qué pasó con cada pedido), de la semana del entrenador
 * @returns {{ giras: Array<{ alumnoId, torneoId, torneo, costo }>, gastoDeLaBeca: number, avisos: Array }}
 */
export function prepararBecas(partida, decisiones, alumnos, { hacer, pagable, anotar }) {
  const { mundo, entrenador } = partida;
  const hecho = { giras: [], gastoDeLaBeca: 0, avisos: [] };
  const deEstaSemana = decisiones.giras?.length ? torneosParaAnotarse(mundo.anio).filter((t) => t.semana === mundo.semana && !esPorInvitacion(t)) : [];
  let quedan = girasQueQuedan(partida);
  for (const { alumnoId, torneoId } of decisiones.giras ?? []) {
    const alumno = alumnos.find((a) => a.id === alumnoId);
    const torneo = deEstaSemana.find((t) => t.id === torneoId);
    const motivo = alumno && torneo ? motivoDeNoIrDeGira(partida, alumno) ?? yaLoLleva(partida, alumno, torneo) : null;
    if (!alumno || !torneo || motivo || !quedan || hecho.giras.some((g) => g.alumnoId === alumnoId)) { anotar('gira', alumnoId, 'noDisponible', motivo); continue; }
    const costo = costoDeLaGira(partida, torneo);
    if (!pagable(costo, 'giras')) { anotar('gira', alumnoId, 'sinPlata'); continue; }
    if (!hacer(B.acciones.gira, 'organizar una gira')) { anotar('gira', alumnoId, 'sinTiempo'); continue; }
    anotar('gira', alumnoId, 'hecha');
    quedan -= 1;
    hecho.giras.push({ alumnoId, torneoId, torneo: torneo.nombre, costo });
  }
  if (decisiones.beca) {
    const alumno = alumnos.find((a) => a.id === decisiones.beca);
    const motivo = alumno ? motivoDeNoBecar(partida, alumno) : null;
    const costo = costoDeLaBeca(partida);
    if (!alumno || motivo) anotar('beca', decisiones.beca, 'noDisponible', motivo);
    else if (!pagable(costo, 'becas')) anotar('beca', alumno.id, 'sinPlata');
    else if (!hacer(B.acciones.beca, 'organizar una beca')) anotar('beca', alumno.id, 'sinTiempo');
    else {
      anotar('beca', alumno.id, 'hecha');
      deLasBecas(entrenador).enCurso = { alumnoId: alumno.id, alumno: alumno.nombre, anio: mundo.anio, semana: mundo.semana, hasta: becarEnMirandela(mundo, alumno, B.beca.semanas), nivelAlIr: unDecimal(nivelGeneral(alumno)), costo };
      cambiarRelacion(alumno, B.beca.relacion);
      hecho.gastoDeLaBeca = costo;
      hecho.avisos.push({ tipo: 'beca', alumnoId: alumno.id, texto: llenar(B.textos.seFue, { alumno: alumno.nombre, semanas: B.beca.semanas }) });
    }
  }
  return hecho;
}

/**
 * Después de la semana: cómo le fue a cada alumno que viajó y, si volvió el becado, cuánto mejoró. Suma el prestigio y la relación y lo deja en el historial.
 * @param {object} hecho lo que devolvió prepararBecas
 * @param {Array} internacional los cuadros de la semana (ver jugarSemanaInternacional)
 * @param {{ anio, semana }} cuando la semana que se jugó
 * @returns {{ gastoDeGiras: number, frenos: Array }}
 */
export function cerrarBecas(partida, hecho, internacional, cuando) {
  const { mundo, entrenador } = partida;
  const avisos = [...hecho.avisos];
  let gastoDeGiras = 0;
  const guardar = (fila, texto) => {
    fila.prestigio = unDecimal(sumarPrestigio(entrenador, fila.prestigio)); // lo que sumó de verdad
    const becas = deLasBecas(entrenador);
    becas.hechas.push(fila);
    if (becas.hechas.length > B.historial) becas.hechas.shift();
    avisos.push({ tipo: fila.tipo, alumnoId: fila.alumnoId, prestigio: fila.prestigio, texto });
  };

  for (const gira of hecho.giras) {
    const alumno = mundo.jugadores.find((j) => j.id === gira.alumnoId);
    const suyos = internacional.flatMap((r) => r.enviados ?? []).filter((e) => e.id === gira.alumnoId && e.torneoId === gira.torneoId);
    const jugados = suyos.filter((e) => e.entro);
    const datos = { alumno: alumno.nombre, torneo: gira.torneo };
    if (!jugados.length) {
      avisos.push({ tipo: 'gira', alumnoId: alumno.id, prestigio: 0, texto: llenar(B.textos[suyos[0]?.motivo ?? 'noFue'], datos) });
      continue;
    }
    gastoDeGiras += gira.costo;
    cambiarRelacion(alumno, B.gira.relacion);
    const ronda = Math.min(...jugados.map((e) => e.ronda ?? Infinity));
    const resultado = B.rondas[ronda - 1] ?? null;
    guardar({ tipo: 'gira', ...cuando, alumnoId: alumno.id, alumno: alumno.nombre, torneo: gira.torneo, resultado, costo: gira.costo, prestigio: B.gira.prestigioPorRonda[ronda - 1] ?? 0 },
      llenar(resultado ? B.textos.giraBuena : B.textos.giraFloja, { ...datos, resultado }));
  }

  const enCurso = becaEnCurso(entrenador);
  if (enCurso) {
    const alumno = mundo.jugadores.find((j) => j.id === enCurso.alumnoId);
    if (alumno?.residencia?.tipo !== 'beca') {
      entrenador.becas.enCurso = null;
      const siguio = Boolean(alumno && !alumno.retirado);
      const mejora = siguio ? unDecimal(nivelGeneral(alumno) - enCurso.nivelAlIr) : 0;
      const prestigio = B.beca.prestigioPorMejora.find(([desde]) => mejora >= desde)?.[1] ?? 0;
      guardar({ tipo: 'beca', anio: enCurso.anio, semana: enCurso.semana, alumnoId: enCurso.alumnoId, alumno: enCurso.alumno, mejora, costo: enCurso.costo, prestigio },
        llenar(!siguio ? B.textos.dejo : prestigio ? B.textos.becaBuena : B.textos.becaFloja, { alumno: enCurso.alumno, mejora: String(mejora).replace('.', ',') }));
    }
  }
  return { gastoDeGiras, frenos: avisos.length ? [{ tipo: 'becas', avisos }] : [] };
}

/** Cuántas semanas le faltan para volver al becado. */
export const semanasParaVolver = (mundo, { hasta }) => Math.max(0, (hasta.anio - mundo.anio) * SEMANAS_POR_ANIO + hasta.semana - mundo.semana);
