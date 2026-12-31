// La pareja y los hijos del usuario (v0.177.0): la relación con cada uno sube o baja según el tiempo que les dé (la franja "En familia" de jugador, la acción
// de entrenador), tener un hijo se decide y la jugadora embarazada para un tiempo sin perder el ranking. Los números están en data/hogar.js y lo que se le
// pregunta o se le cuenta sale como evento de vida (`EVENTOS.delHogar` de data/eventosDeVida.js, ver engine/eventos.js).
//
//   partida.hogar = { pareja: { nombre, sexo, relacion, conviven } | null, hijos: [{ nombre, sexo, nacio, relacion }], embarazo: { llega } | null,
//                     ultimoParto: n | null, proximaPregunta: n | null, noQuiere: boolean, hijoQuePide: índice | null, avisoDeLugar?: n }
//
// Lo que los hijos le cambian a la casa (el lugar y el gasto) está en engine/economia/bienes.js.
//
// `nacio`, `llega`, `ultimoParto` y `proximaPregunta` son semanas absolutas (año × 52 + semana).

import { HOGAR as H } from '../../data/hogar.js';
import { NOMBRES } from '../../data/nombres.js';
import { SEMANAS_POR_ANIO } from '../../data/calendario.js';
import { crearAzar } from '../azar.js';
import { asentar } from '../economia/cuenta.js';
import { LISTAS_RANKING } from '../internacional/rankingMundial.js';

export const crearHogar = () => ({ pareja: null, hijos: [], embarazo: null, ultimoParto: null, proximaPregunta: null, noQuiere: false, hijoQuePide: null });

const sexoDeSuPareja = (usuario) => (usuario.sexo === 'f' ? 'm' : 'f');

/** El hogar de una partida guardada antes de la v0.177.0, con lo que dicen sus marcas. No gasta el azar de la partida: los nombres salen de su semilla. */
export function hogarDeLasMarcas({ usuario, eventos, mundo, semilla }) {
  const hogar = crearHogar();
  const marcas = eventos?.marcas ?? {};
  if (!usuario) return hogar;
  const azar = crearAzar((semilla ?? 0) + 7919);
  const hoy = mundo.anio * SEMANAS_POR_ANIO + mundo.semana;
  if (marcas.pareja) {
    const sexo = sexoDeSuPareja(usuario);
    hogar.pareja = { nombre: azar.elegir(NOMBRES[sexo]), sexo, relacion: H.relacionInicial, conviven: Boolean(marcas.convivencia) };
    if (marcas.convivencia) hogar.proximaPregunta = hoy + H.hijos.preguntaTras.convivir;
  }
  if (marcas.hijo) {
    const sexo = azar.chance(0.5) ? 'm' : 'f';
    hogar.hijos.push({ nombre: azar.elegir(NOMBRES[sexo]), sexo, nacio: marcas.hijo.anio * SEMANAS_POR_ANIO + 1, relacion: H.relacionInicial });
  }
  return hogar;
}

const semanaDeHoy = ({ mundo }) => mundo.anio * SEMANAS_POR_ANIO + mundo.semana;

export const tieneFamilia = ({ hogar }) => Boolean(hogar.pareja || hogar.hijos.length);
export const edadDelHijo = (partida, hijo) => Math.floor((semanaDeHoy(partida) - hijo.nacio) / SEMANAS_POR_ANIO);
/** Los hijos que todavía viven con él: los que gastan y ocupan lugar. */
export const hijosEnCasa = (partida) => partida.hogar.hijos.filter((h) => edadDelHijo(partida, h) < H.hijos.enCasaHasta).length;
export const estadoDeLaRelacion = (relacion) => H.estados.find((e) => relacion >= e.desde).texto;

const mover = (quien, cambio) => { quien.relacion = Math.min(100, Math.max(0, quien.relacion + cambio)); };

/** Lo que dice una opción de un evento (`efectos.hogar`) sobre su pareja y sus hijos. */
export function aplicarAlHogar(partida, que) {
  const { hogar, azar, usuario } = partida;
  const P = H.hijos.preguntaTras;
  const preguntarEn = (semanas) => { hogar.proximaPregunta = semanaDeHoy(partida) + semanas; };
  const hacer = {
    conocer: () => {
      const sexo = sexoDeSuPareja(usuario);
      hogar.pareja = { nombre: azar.elegir(NOMBRES[sexo]), sexo, relacion: H.relacionInicial, conviven: false };
    },
    convivir: () => { if (hogar.pareja) { hogar.pareja.conviven = true; preguntarEn(P.convivir); } },
    separarse: () => {
      hogar.pareja = null;
      hogar.proximaPregunta = null;
      delete partida.eventos.marcas.pareja;
      delete partida.eventos.marcas.convivencia;
      partida.eventos.marcas.ruptura = { anio: partida.mundo.anio };
    },
    buscarHijo: () => { hogar.embarazo = { llega: semanaDeHoy(partida) + azar.entero(...H.hijos.llegaEn) }; hogar.proximaPregunta = null; },
    todaviaNo: () => preguntarEn(P.todaviaNo),
    noQuiero: () => { hogar.noQuiere = true; hogar.proximaPregunta = null; },
    tiempoParaLaPareja: () => { if (hogar.pareja) mover(hogar.pareja, H.mejoraPorHacerTiempo); },
    tiempoParaElHijo: () => { const hijo = hogar.hijos[hogar.hijoQuePide]; if (hijo) mover(hijo, H.mejoraPorHacerTiempo); },
  };
  hacer[que]();
}

/** Las variables de los textos de sus eventos: {pareja} y {hijo} (el que nació último o el que lo pide). */
export function nombresDelHogar({ hogar }) {
  return { pareja: hogar.pareja?.nombre ?? 'Tu pareja', hijo: (hogar.hijos[hogar.hijoQuePide] ?? hogar.hijos.at(-1))?.nombre ?? 'Tu hijo' };
}

export function nacer(partida) {
  const { hogar, azar, eventos, economia, usuario, mundo } = partida;
  const sexo = azar.chance(0.5) ? 'm' : 'f';
  const llevados = new Set(hogar.hijos.map((h) => h.nombre));
  hogar.hijos.push({ nombre: azar.elegir(NOMBRES[sexo].filter((n) => !llevados.has(n))), sexo, nacio: semanaDeHoy(partida), relacion: H.relacionInicial });
  hogar.embarazo = null;
  hogar.hijoQuePide = null;
  hogar.ultimoParto = semanaDeHoy(partida);
  hogar.proximaPregunta = semanaDeHoy(partida) + H.hijos.preguntaTras.nacimiento;
  eventos.marcas.hijo ??= { anio: mundo.anio };
  asentar(economia, 'gasto', 'eventoDeVida', H.hijos.costoDelNacimiento * economia.indice);
  usuario.estado.estres = Math.min(100, usuario.estado.estres + H.hijos.estresDelNacimiento);
}

/** Si hoy toca hablar de tener un hijo. */
function tocaPreguntar(partida) {
  const { hogar, usuario } = partida;
  const { edadMinima, edadMaxima, maximo } = H.hijos;
  return Boolean(hogar.pareja?.conviven) && !hogar.embarazo && !hogar.noQuiere && hogar.hijos.length < maximo
    && usuario.edad >= edadMinima && usuario.edad <= edadMaxima && hogar.proximaPregunta !== null && semanaDeHoy(partida) >= hogar.proximaPregunta;
}

/**
 * La semana en su casa: mueve las relaciones con los momentos que les dio y dice si hay algo que contarle o preguntarle.
 * @param {number} momentos los momentos en familia de la semana
 * @param {(id: string) => boolean} sePuedePlantear si ese evento no se le planteó hace poco
 * @returns {string|null} el id del evento del hogar que toca (uno por semana, del más urgente al menos)
 */
export function semanaDelHogar(partida, momentos, sePuedePlantear) {
  const { hogar } = partida;
  const S = H.semana;
  const cambio = momentos >= 2 ? S.conDos : momentos >= 1 ? S.conUno : null;
  if (hogar.pareja) mover(hogar.pareja, cambio ?? (hogar.pareja.conviven ? S.sinTiempo : S.sinTiempoDeNovios));
  for (const hijo of hogar.hijos) mover(hijo, cambio ?? S.sinTiempo);

  if (hogar.embarazo && semanaDeHoy(partida) >= hogar.embarazo.llega) { nacer(partida); return 'nacimiento'; }
  if (hogar.pareja?.relacion === 0) { aplicarAlHogar(partida, 'separarse'); return 'separacion'; }
  if (hogar.pareja && hogar.pareja.relacion < H.crisisDesde && sePuedePlantear('crisisDeLaPareja')) return 'crisisDeLaPareja';
  const lejos = hogar.hijos.findIndex((h) => h.relacion < H.crisisDesde);
  if (lejos >= 0 && sePuedePlantear('unHijoQueExtrania')) { hogar.hijoQuePide = lejos; return 'unHijoQueExtrania'; }
  if (tocaPreguntar(partida) && sePuedePlantear('tenerUnHijo')) return 'tenerUnHijo';
  return null;
}

/**
 * Cómo está la jugadora embarazada esta semana: 'parada' no compite ni entrena fuerte, 'volviendo' compite y todavía no entrena fuerte. null en cualquier otro caso
 * (también si el embarazo es el de su pareja).
 */
export function licenciaDeLaJugadora(partida) {
  const { hogar, usuario } = partida;
  if (usuario.sexo !== 'f') return null;
  const E = H.embarazo;
  const hoy = semanaDeHoy(partida);
  if (hogar.embarazo && hoy >= hogar.embarazo.llega - E.paraAntes) return 'parada';
  if (hogar.ultimoParto === null) return null;
  if (hoy < hogar.ultimoParto + E.paraDespues) return 'parada';
  return hoy < hogar.ultimoParto + E.paraDespues + E.vuelta ? 'volviendo' : null;
}

/** La semana como la entrena con el embarazo: parada, todo suave; volviendo, nada fuerte. */
export function semanaConElEmbarazo(partida, semana) {
  const licencia = licenciaDeLaJugadora(partida);
  if (!licencia) return semana;
  const tope = (intensidad) => (licencia === 'parada' ? 'suave' : intensidad === 'fuerte' ? 'normal' : intensidad);
  return Object.fromEntries(Object.entries(semana).map(([dia, franjas]) => [dia,
    Object.fromEntries(Object.entries(franjas).map(([f, a]) => [f, ['club', 'fisico', 'porCuenta', 'clase'].includes(a?.tipo) ? { ...a, intensidad: tope(a.intensidad ?? 'normal') } : a]))]));
}

const FALTA = { motivo: 'embarazo', certificado: true, avisado: true };

/** Las inscripciones de una jugadora parada: no se anota en nada, falta con su equipo y no viaja. */
export function conElEmbarazo(partida, inscripciones) {
  if (licenciaDeLaJugadora(partida) !== 'parada') return inscripciones;
  const { europa = {} } = inscripciones;
  return {
    ligaEquipos: { ausencia: FALTA }, copaClubes: { ausencia: FALTA }, europa: { ...europa, jornada: { ausencia: FALTA } },
    selectivo: { noVa: true }, continental: { noViaja: true }, internacional: { noViaja: true }, campeonatoArgentino: { noViaja: true },
  };
}

/** Mientras está parada, sus resultados del ranking mundial no envejecen (el Nacional le da los puntos promedio: ver engine/mundo.js). */
export function guardarElRankingMundial(partida) {
  const { resultados } = partida.mundo.internacional.ranking;
  for (const lista of LISTAS_RANKING) for (const r of resultados[lista][partida.usuario.id] ?? []) r.semana += 1;
}
