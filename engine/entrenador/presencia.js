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
import { eventosDeLaSemana } from '../mundo.js';
import { jugarPartidoPorPasos } from '../partido/partido.js';
import { PLANES_TACTICOS } from '../../data/golpes.js';
import { precio } from '../economia/cuenta.js';

export const claveDeEvento = (evento) => `${evento.tipo}:${evento.fecha}`;

/** Los eventos de la semana a los que puede ir, con si son de los importantes (se puede seguir en vivo) y cuántos viajes cuesta. */
export function opcionesDePresencia(mundo) {
  return eventosDeLaSemana(mundo)
    .filter((e) => PRESENCIA.conPartidos.includes(e.tipo) && TIPOS_EVENTO[e.tipo]?.implementado)
    .map((e) => ({
      clave: claveDeEvento(e), tipo: e.tipo, nombre: TIPOS_EVENTO[e.tipo].nombre, detalle: e.detalle ?? '',
      importante: PRESENCIA.importantes.includes(e.tipo), viajes: PRESENCIA.viajes[e.tipo] ?? PRESENCIA.viajes.porDefecto,
    }));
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
      marcar(presentes !== null && PRESENCIA.conPartidos.includes(e.tipo) && !presentes.has(claveDeEvento(e)));
    },
    /** Los partidos de los alumnos en los eventos importantes se siguen desde el banco; el resto (null) se juega de corrido. */
    jugarPartidoDe(a, b, { ronda, nombre, mejorDe = 5, ajusteNervios, decidirAbandono }) {
      if (!decidirEnVivo || !evento || !PRESENCIA.importantes.includes(evento.tipo) || siguiendo >= PRESENCIA.enVivoPorEvento) return null;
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
