// Presencia del entrenador en las competencias de sus alumnos (v0.45). Cada semana elige a qué eventos del calendario va (cuesta una
// acción y el viaje, que paga él). En los que va, sus alumnos cumplen el plan como siempre y, si el evento es de los importantes
// (PRESENCIA.importantes), puede seguir partidos desde el banco: time-out y coucheo (ver partido.js: jugarPartidoPorPasos). En los que
// no va, el alumno juega igual pero cumple menos el plan y no tiene time-out ni coucheo (la marca `planDelEntrenador.ausente`).
// Sin elegir (`presentes` null) está en todos y no cuesta nada: así se comporta el motor cuando no hay decisión.
//
//   evento -> clave: `${tipo}:${fecha}`   (la misma que ve la pantalla en opcionesDePresencia)

import { PRESENCIA } from '../../data/entrenador.js';
import { ENTRENADOR } from '../../data/economia.js';
import { TIPOS_EVENTO } from '../../data/calendario.js';
import { AFILIADAS, AFILIADA_DEL_MUNDO } from '../../data/nacional.js';
import { TORNEOS_ABIERTOS } from '../../data/torneosAbiertos.js';
import { eventosDeLaSemana } from '../mundo.js';
import { jugarPartidoPorPasos } from '../partido/partido.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { precio } from '../economia/cuenta.js';
import { listaDeLaLiga, clubesDeLaCopa } from '../equipos/convocados.js';
import { juegaFederacion } from '../tmt.js';
import { juegaTorneo } from '../cuidado.js';
import { enCondicionesDeJugar, opcionesDeInscripcion } from '../nacional/torneoAbierto.js';

export const claveDeEvento = (evento) => `${evento.tipo}:${evento.fecha}`;

/** La afiliada donde se juega un evento (de ahí sale la provincia), o null si todavía no se sabe (ver PRESENCIA.lugares). */
function afiliadaDelEvento(evento) {
  const lugar = PRESENCIA.lugares[evento.tipo] ?? PRESENCIA.lugares.porDefecto;
  if (lugar === 'zona') return AFILIADA_DEL_MUNDO;
  if (lugar === 'delEvento') return evento.sede ?? null;
  return null;
}

/**
 * Los eventos de la semana a los que puede ir, con si son de los importantes (se puede seguir en vivo), cuántos viajes cuesta y dónde
 * se juega (`afiliada` y `provincia`, null si la sede todavía no se sabe).
 */
export function opcionesDePresencia(mundo) {
  return eventosDeLaSemana(mundo)
    .filter((e) => PRESENCIA.conPartidos.includes(e.tipo) && TIPOS_EVENTO[e.tipo]?.implementado)
    .map((e) => {
      const afiliada = afiliadaDelEvento(e);
      return {
        clave: claveDeEvento(e), tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo].nombre, detalle: e.detalle ?? '',
        importante: PRESENCIA.importantes.includes(e.tipo), viajes: PRESENCIA.viajes[e.tipo] ?? PRESENCIA.viajes.porDefecto,
        afiliada, provincia: afiliada ? AFILIADAS[afiliada].provincia : null,
      };
    });
}

/** Las competencias de la semana que nombra una decisión de presencia: 'todas', 'importantes' o una lista de claves. */
export function competenciasElegidas(mundo, decision) {
  const opciones = opcionesDePresencia(mundo);
  if (decision === 'todas') return opciones;
  return opciones.filter((o) => (decision === 'importantes' ? o.importante : decision.includes(o.clave)));
}

/** Se puede ir a las dos en la misma semana: salvo que se sepa que quedan en provincias distintas (una sede sin definir no bloquea). */
export const seCombinan = (a, b) => !a.afiliada || !b.afiliada || a.afiliada === b.afiliada;

/**
 * Cuántos de los alumnos pueden jugar un evento, con la regla real de cada competencia, o null si no hay una regla confiable
 * (la Súper Serie, el Campeonato Argentino, la primera fecha de la Liga o de la Copa, cuando todavía no armaron sus listas).
 * - Liga: están en la lista de buena fe de algún equipo del semestre (y sanos).
 * - Copa: su club está inscripto en la Copa del año (y sanos).
 * - Torneos abiertos (Abierto, Grand Prix, Challenger, Regionales): sanos, que el torneo los deje salir de la semana
 *   (`juegaTorneo`) y que tengan categoría propia en ese torneo (`opcionesDeInscripcion`).
 * @returns {number|null}
 */
export function alumnosQuePuedenJugar(mundo, alumnos, opcion) {
  const sanos = alumnos.filter((a) => enCondicionesDeJugar(a) && juegaFederacion(a));
  const { tipo } = opcion;
  if (tipo === 'ligaEquipos') {
    const enLista = listaDeLaLiga(mundo);
    return enLista && sanos.filter((a) => enLista.has(a.id)).length;
  }
  if (tipo === 'copaClubes') {
    const clubes = clubesDeLaCopa(mundo);
    return clubes && sanos.filter((a) => clubes.has(a.clubId)).length;
  }
  const ficha = TORNEOS_ABIERTOS[tipo];
  if (ficha) return sanos.filter((a) => juegaTorneo(a, tipo) && opcionesDeInscripcion(a, mundo.semana, ficha).propia).length;
  return null;
}

/** Lo que cuesta ir a un evento: la acción y el viaje (en pesos de hoy). */
export const costoDeViaje = (economia, opcion) => Math.round(precio(economia, ENTRENADOR.viajeDeScouting) * opcion.viajes);

/**
 * Prepara la semana: a cada evento le marca a los alumnos como presentes o ausentes y arma el banco para los partidos en vivo.
 * @param {Array} alumnos los alumnos del entrenador (jugadores del mundo con planDelEntrenador)
 * @param {Set<string>|null} presentes claves de los eventos a los que va; null = en todos (sin costo)
 * @param {{ azar: object, decidirEnVivo?: function }} op decidirEnVivo(paso, { alumno, rival, lado }) => respuesta del banco
 *   ({ timeOut: planId } en un punto, { coucheo } entre sets, o nada); sin él no se sigue ningún partido en vivo
 * @returns {{ alAbrirEvento, jugarPartidoDe, cerrar, enVivo }} enVivo: los partidos que siguió, con lo que hizo
 */
export function prepararPresencia(alumnos, presentes, { azar, decidirEnVivo = null }) {
  let evento = null;
  let siguiendo = 0;
  const duenos = new Map(); // ronda del evento -> de quién es el partido que sigue (un solo banco)
  const contados = new Set(); // partidos o series que ya cuentan para el tope del evento
  const enVivo = [];
  const marcar = (ausente) => { for (const a of alumnos) if (a.planDelEntrenador) a.planDelEntrenador.ausente = ausente; };
  const delBanco = (j) => alumnos.includes(j) && j.planDelEntrenador && !j.planDelEntrenador.ausente;

  return {
    enVivo,
    alAbrirEvento(e) {
      evento = e;
      siguiendo = 0;
      duenos.clear();
      contados.clear();
      if (!e) return; // terminó el calendario: los TMT que siguen no se siguen en vivo
      marcar(presentes !== null && PRESENCIA.conPartidos.includes(e.tipo) && !presentes.has(claveDeEvento(e)));
    },
    /** Los partidos de los alumnos en los eventos importantes se siguen desde el banco (solo los singles); el resto (null) se juega de corrido. */
    jugarPartidoDe(a, b, { modalidad, ronda, nombre, mejorDe = 5, ajusteNervios, decidirAbandono }) {
      if (modalidad || !decidirEnVivo || !evento || !PRESENCIA.importantes.includes(evento.tipo) || siguiendo >= PRESENCIA.enVivoPorEvento) return null;
      const lado = delBanco(a) ? 0 : delBanco(b) ? 1 : null;
      if (lado === null) return null;
      const dueno = ronda === 'Serie' ? nombre : `${a.id}|${b.id}`;
      if (duenos.has(ronda) && duenos.get(ronda) !== dueno) return null;
      duenos.set(ronda, dueno);
      if (!contados.has(dueno)) { contados.add(dueno); siguiendo += 1; }
      const [alumno, rival] = lado === 0 ? [a, b] : [b, a];
      const partido = jugarPartidoPorPasos({ jugadorA: a, jugadorB: b, azar, mejorDe, ajusteNervios, decidirAbandono, entrenadoEnVivo: lado });
      let paso = partido.next();
      while (!paso.done) paso = partido.next(decidirEnVivo(paso.value, { alumno, rival, lado }));
      const r = paso.value;
      enVivo.push({ evento: claveDeEvento(evento), ronda, alumnoId: alumno.id, rivalId: rival.id, ganoElAlumno: r.ganador === lado, timeOuts: r.timeOuts.length, coucheos: r.coucheos.length });
      return r;
    },
    /** Al terminar la semana: saca la marca (no queda en la partida guardada). */
    cerrar() { for (const a of alumnos) if (a.planDelEntrenador) delete a.planDelEntrenador.ausente; },
  };
}

/**
 * El banco automático (lo usa el decisor automático): pide time-out al ir muy abajo en el set y entre sets calma al estresado
 * o motiva al desanimado (el plan del time-out cambia según el estilo del rival, como el de la pausa entre sets).
 */
export function decidirDesdeElBanco(paso, { alumno, rival, lado }) {
  const A = PRESENCIA.automatico;
  if (paso.tipo === 'punto') {
    const [propio, ajeno] = [paso.marcador[lado], paso.marcador[1 - lado]];
    if (paso.timeOutsQuedan > 0 && ajeno - propio >= A.puntosParaTimeOut) {
      const plan = rival.estilo === 'atacante' ? 'seguro' : 'agresivo';
      return PLANES_TACTICOS[plan] ? { timeOut: plan } : undefined;
    }
  } else if (paso.tipo === 'entreSets') {
    if (alumno.estado.estres >= A.estresParaCalmar) return { coucheo: { tipo: 'calmar' } };
    if (alumno.estado.animo < A.animoParaMotivar) return { coucheo: { tipo: 'motivar' } };
  }
  return undefined;
}
